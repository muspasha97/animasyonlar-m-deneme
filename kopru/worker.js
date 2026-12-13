// Telegram ↔ GitHub köprüsü (Cloudflare Workers, ücretsiz katman). Yapay zekâ YOK: yalnızca taşır.
//
//  POST /telegram  : Telegram webhook (gizli başlıkla korunur)
//  GET  /yapistir  : Telegram içinde açılan yapıştırma sayfası (Mini App)
//  POST /yukle     : yapıştırma sayfasının gönderimi (Telegram initData imzası doğrulanır)
//  POST /gorsel    : Actions için ücretsiz görsel üretimi (Workers AI, FLUX schnell; günlük ücretsiz kota).
//                    Anahtar: sha256('film-gorsel:' + TELEGRAM_TOKEN)[:48] (Actions aynısını hesaplar; yeni sır yok)
//
// Sırlar (kopru.yml aktarır): TELEGRAM_TOKEN, TELEGRAM_CHAT_ID, GH_TOKEN, WEBHOOK_SECRET
// Değişkenler (wrangler.toml / kopru.yml): GH_REPO ("sahip/repo")
//
// Teslim edilen metin gelen/<zaman>-<film>.film.md olarak repoya yazılır; film.yml bu push'la çalışır,
// dosyayı filmler/<film>/'ye dağıtır ve sonucu (video dahil) Telegram'a gönderir.

const ID_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const IZINLI = ['index.html', 'film.js', 'film2.js', 'senaryo.md'];
const AZAMI = 400 * 1024;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (req.method === 'POST' && url.pathname === '/telegram') return await webhook(req, env);
      if (req.method === 'GET' && url.pathname === '/yapistir')
        return new Response(SAYFA, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store, max-age=0' } });
      if (req.method === 'POST' && url.pathname === '/yukle') return await yukle(req, env);
      if (req.method === 'GET' && url.pathname === '/galeri')
        return new Response(GALERI.replace('__REPO__', env.GH_REPO || ''), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      if (req.method === 'POST' && url.pathname === '/sec') return await sec(req, env);
      if (req.method === 'POST' && url.pathname === '/gorsel') return await gorsel(req, env);
      if (url.pathname === '/') return new Response('film köprüsü çalışıyor');
      return new Response('yok', { status: 404 });
    } catch (e) {
      console.log('hata', e && e.message);
      return new Response('ok'); // Telegram'ın aynı güncellemeyi tekrar tekrar göndermesini önle
    }
  },
};

// ---------------- Telegram ----------------
async function tg(env, metot, govde) {
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${metot}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(govde),
  });
  return r.json().catch(() => ({}));
}

function yaz(env, chat, metin, ekstra = {}) {
  return tg(env, 'sendMessage', { chat_id: chat, text: metin.slice(0, 4096), parse_mode: 'HTML',
    disable_web_page_preview: true, ...ekstra });
}

function sahipKimligi(env) {
  const c = String(env.TELEGRAM_CHAT_ID || '').trim();
  return /^-?\d+$/.test(c) ? c : ''; // kurulumun ilk turunda 'yok'
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function yapistirDugmesi(req) {
  const u = new URL(req.url);
  return { inline_keyboard: [[{ text: '📋 Yapıştır ve gönder', web_app: { url: `${u.origin}/yapistir?v=${Date.now().toString(36)}` } }]] };
}

function galeriDugmesi(req, { fikir = '', foto = '' } = {}) {
  const u = new URL(req.url);
  const q = new URLSearchParams({ v: Date.now().toString(36) });
  if (fikir) q.set('fikir', fikir.slice(0, 1000));
  if (foto) q.set('foto', foto);
  return { text: '🎨 Konsept galerisi', web_app: { url: `${u.origin}/galeri?${q}` } };
}

// 2D kısa liste: insanlı hikâye anlatabilen stiller. Tamamı galeride.
const KISA = [
  ['crayon-book', '🖍️ Pastel boya kitap', 'masal, çocuk hikâyesi'],
  ['watercolor', '💧 Suluboya', 'doğa, seyahat, sakin anlatım'],
  ['paper-lantern', '🏮 Kâğıt kesik ışık', 'yolculuk, anı, veda'],
  ['rubber-hose', '🎩 1930 çizgi film', 'komik, neşeli, retro'],
  ['cel-anime-80s', '🌆 80 anime', 'müzik, nostalji, fragman'],
  ['midcentury-toon', '📻 50 düz çizgi film', 'nasıl yapılır, gündelik komedi'],
  ['shadow-puppet', '🎭 Gölge oyunu', 'efsane, halk masalı'],
  ['pixel-rpg', '👾 16-bit piksel oyun', 'macera, görev'],
  ['chalkboard', '🧑‍🏫 Kara tahta', 'bir şeyi anlatma, ders'],
  ['neon-tubes', '💡 Neon', 'gece, şehir, açılış'],
];

const tus = (text, callback_data) => ({ text, callback_data });

// fotoğraf → çizim (FLUX.2 klein, referans görselli)
const CIZIM = {
  eskiz: ['✒️ Kentsel eskiz', 'hand-drawn urban sketch, confident black ink lines and loose watercolor washes on warm paper'],
  suluboya: ['💧 Suluboya', 'delicate watercolor painting with soft pigment blooms on textured paper'],
  cizgifilm: ['🧸 Çizgi film', 'high quality 3D animated movie still, soft lighting, expressive, rich colors'],
  anime: ['🌆 Anime', 'hand painted anime film still, clean line art, cel shading, vivid sky'],
  roman: ['💥 Çizgi roman', 'comic book illustration, bold ink outlines, halftone shading, dynamic'],
  pastel: ['🖍️ Pastel kitap', 'warm children picture book illustration in crayon and pastel'],
};
function cizimKlavyesi() {
  const l = Object.entries(CIZIM).map(([k, [ad]]) => tus(ad, `ciz:${k}`));
  const satir = [];
  for (let i = 0; i < l.length; i += 2) satir.push(l.slice(i, i + 2));
  satir.push([tus('⬅️ Geri', 'boy:geri')]);
  return { inline_keyboard: satir };
}

function b64kodla(bayt) {
  let s = '';
  for (let i = 0; i < bayt.length; i += 0x8000) s += String.fromCharCode(...bayt.subarray(i, i + 0x8000));
  return btoa(s);
}

// FLUX.2 klein: metin + en fazla 4 referans görsel (512 pikselden küçük)
async function klein(env, { istem, resimler = [], gen = 1024, yuk = 576, tohum, model }) {
  const form = new FormData();
  form.append('prompt', istem);
  form.append('width', String(gen));
  form.append('height', String(yuk));
  if (Number.isInteger(tohum)) form.append('seed', String(tohum));
  resimler.forEach((bayt, i) => form.append(`input_image_${i}`, new Blob([bayt], { type: 'image/jpeg' }), `r${i}.jpg`));
  const govde = new Response(form);
  const c = await env.AI.run(`@cf/black-forest-labs/${model || 'flux-2-klein-4b'}`, {
    multipart: { body: govde.body, contentType: govde.headers.get('content-type') },
  });
  return c.image;
}

async function cizimeCevir(env, chat, resimler, ek, stil) {
  const uygun = resimler.filter((r) => Math.max(r.width, r.height) < 512);
  const sec = uygun.length ? uygun[uygun.length - 1] : resimler[0];
  const f = await tg(env, 'getFile', { file_id: sec.file_id });
  if (!f.ok) return yaz(env, chat, 'Fotoğraf Telegram\'dan alınamadı, tekrar at.');
  const bayt = new Uint8Array(await (await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_TOKEN}/${f.result.file_path}`)).arrayBuffer());
  const en = sec.width >= sec.height;
  const kisa = Math.round((1024 * Math.min(sec.width, sec.height)) / Math.max(sec.width, sec.height) / 16) * 16;
  try {
    const b64r = await klein(env, {
      istem: `Redraw the reference image as ${CIZIM[stil][1]}. Keep the same composition, shapes, faces and features faithful to the reference. No text, no watermark.${ek ? ' Extra instruction: ' + ek.slice(0, 500) : ''}`,
      resimler: [bayt], gen: en ? 1024 : kisa, yuk: en ? kisa : 1024,
    });
    const govde = new FormData();
    govde.append('chat_id', String(chat));
    govde.append('caption', CIZIM[stil][0]);
    govde.append('photo', new Blob([Uint8Array.from(atob(b64r), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }), 'cizim.jpg');
    const r = await (await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendPhoto`, { method: 'POST', body: govde })).json();
    if (!r.ok) await yaz(env, chat, '⚠️ Çizim üretildi ama gönderilemedi, tekrar dene.');
  } catch (e) {
    await yaz(env, chat, `⚠️ Çizilemedi: ${esc(String((e && e.message) || e).slice(0, 300))}`);
  }
}
function boyutKlavyesi() {
  return { inline_keyboard: [[tus('🧊 3D', 'boy:3d'), tus('🎨 2D', 'boy:2d')]] };
}
function ucBoyutKlavyesi() {
  return { inline_keyboard: [
    [tus('🎬 Sinematik', 'cek:sinematik'), tus('🧸 Çizgi film', 'cek:cizgi-film')],
    [tus('◻️ Basit', 'cek:basit'), tus('🎲 Sen seç', 'cek:sen')],
    [tus('⬅️ Geri', 'boy:geri')],
  ] };
}
function ikiBoyutKlavyesi(req, fikir, foto) {
  const satir = [[tus('🎲 Sen seç (fikre en uygun stil)', 'kon:oto')]];
  if (foto) satir.push([tus('🖼️ Görselin stiliyle', 'kon:referans')]);
  for (let i = 0; i < KISA.length; i += 2) satir.push(KISA.slice(i, i + 2).map(([slug, ad]) => tus(ad, `kon:${slug}`)));
  satir.push([galeriDugmesi(req, { fikir, foto })]);
  satir.push([tus('⬅️ Geri', 'boy:geri')]);
  return { inline_keyboard: satir };
}
function listeMetni() {
  return '<b>🎨 2D stiller (kısa liste)</b>\n' + KISA.map(([, ad, ne]) => `${ad} — ${ne}`).join('\n')
    + '\n🎲 Sen seç — fikrine uyanı yapay zekâ seçer\n\n<b>🧊 3D stiller</b>\n🎬 Sinematik — ışıklı, gerçeğe yakın\n🧸 Çizgi film — sevimli karakterler\n◻️ Basit — sade şekiller'
    + '\n\nKullanım: fikrini yaz → 3D ya da 2D → stil. 99 stilin tamamı: /konsept';
}

const YARDIM = `<b>Film botu</b>

<b>Yeni film (yapay zekâ yönetmeni)</b>
• /konsept — resimli galeriden 99 stilden birini seç, fikrini yaz
• Fikrini düz mesajla yaz → <b>3D</b> ya da <b>2D</b> seç → stil seç. Yönetmen yazar, dener, düzeltir; video buraya gelir.
• /liste — stillerin kısa listesi
• Fotoğraf at → <b>✏️ çizime çevir</b> (altına not yazabilirsin) ya da 3D / 2D film seç.
• /duzelt &lt;film&gt; &lt;not&gt; — mevcut filmi notuna göre düzeltir.

<b>GPT ile yazdıysan</b>
• GPT'nin cevabını kopyala → <b>📋 Yapıştır ve gönder</b> → yapıştır → Gönder
• ya da GPT'nin verdiği <code>.film.md</code> dosyasını buraya at

<b>Komutlar</b>
/prova &lt;film&gt; — prova üret
/final &lt;film&gt; — final üret
/paket &lt;film&gt; [konsept] — GPT için STYLE paketi
/duzelt &lt;film&gt; &lt;not&gt; — yönetmene düzelttir
/durum — son çalışmalar
/yardim — bu mesaj

Not: Uzun kodu düz mesaj olarak yapıştırma; Telegram \`işaretlerini\` biçimlendirmeye çevirip kodu bozar.`;

async function webhook(req, env) {
  if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) return new Response('yetkisiz', { status: 401 });
  const u = await req.json();
  const sahip = sahipKimligi(env);

  if (u.callback_query) {
    const cq = u.callback_query;
    if (!sahip || String(cq.from.id) !== sahip) return new Response('ok');
    const [islem, film] = String(cq.data || '').split(':');
    let not = 'Bilinmeyen düğme';
    const resimler = cq.message && cq.message.reply_to_message && cq.message.reply_to_message.photo;
    const foto = resimler && resimler.length ? resimler[resimler.length - 1].file_id : '';
    const klavye = (reply_markup) => tg(env, 'editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup });
    if (islem === 'ciz') {
      if (film === 'menu') { await klavye(cizimKlavyesi()); not = ''; }
      else if (CIZIM[film] && resimler && resimler.length) {
        await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'Çiziyorum…' });
        await cizimeCevir(env, cq.message.chat.id, resimler, (cq.message.reply_to_message.caption || '').trim(), film);
        return new Response('ok');
      } else not = 'Fotoğraf bulunamadı: yeniden at';
    } else if (islem === 'boy') {
      const fikir = fikirAl(cq.message && cq.message.text);
      await klavye(film === '3d' ? ucBoyutKlavyesi() : film === '2d' ? ikiBoyutKlavyesi(req, fikir, foto) : boyutKlavyesi());
      not = '';
    } else if (islem === 'kon' && /^[a-z0-9-]{2,40}$/.test(film || '')) {
      const fikir = fikirAl(cq.message && cq.message.text);
      if (!fikir) not = 'Fikir bulunamadı';
      else {
        const r = await yonet(env, { istek: fikir, konsept: film, foto });
        not = r.ok ? 'Yönetmen başladı' : 'Başlatılamadı';
        await klavye({ inline_keyboard: [] });
        const ad = film === 'oto' ? 'stili o seçecek' : film === 'referans' ? 'görselin stiliyle' : (KISA.find((x) => x[0] === film) || [0, film])[1];
        await yaz(env, cq.message.chat.id, r.ok ? `🎨 Yönetmen başladı (2D, ${esc(ad)}). Video buraya gelecek.` : `⚠️ ${esc(r.hata)}`);
      }
    } else if (islem === 'cek' && MODLAR.includes(film || '')) {
      const fikir = fikirAl(cq.message && cq.message.text);
      if (!fikir) not = 'Fikir bulunamadı';
      else {
        const r = await yonet(env, { istek: fikir, mod: foto ? 'ornek' : film === 'sen' ? '' : film, foto });
        not = r.ok ? 'Yönetmen başladı' : 'Başlatılamadı';
        await tg(env, 'editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } });
        await yaz(env, cq.message.chat.id, r.ok ? `🎬 Yönetmen başladı (${esc(film === 'sen' ? 'görünümü o seçecek' : film)}). Senaryo, deneme ve düzeltme ~5–10 dk; prova videosu buraya gelecek.` : `⚠️ ${esc(r.hata)}`);
      }
    } else if (['prova', 'final'].includes(islem) && ID_RE.test(film || '')) {
      const r = await calistir(env, film, islem, 'senaryodaki');
      not = r.ok ? `${islem} başlatıldı` : 'Başlatılamadı';
      await yaz(env, cq.message.chat.id, r.ok ? `▶️ <b>${esc(film)}</b> · ${islem} başlatıldı. Bitince buraya gelecek.` : `⚠️ ${esc(r.hata)}`);
    }
    await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: not });
    return new Response('ok');
  }

  const m = u.message;
  if (!m || !m.chat || m.chat.type !== 'private') return new Response('ok');
  const chat = String(m.chat.id);

  // Kurulum aşaması: sahip tanımlı değilse yalnızca sohbet kimliğini söyle.
  if (!sahip) {
    await yaz(env, chat, `Sohbet kimliğin: <code>${chat}</code>\n\nBunu GitHub › Settings › Secrets › Actions'a <b>TELEGRAM_CHAT_ID</b> adıyla ekle, sonra Actions › <b>kopru</b> › Run workflow'u bir kez daha çalıştır.`);
    return new Response('ok');
  }
  if (chat !== sahip) return new Response('ok'); // yabancılara cevap yok

  if (m.document) {
    await belgeAl(env, chat, m.document, m.caption || '');
    return new Response('ok');
  }
  if (m.photo && m.photo.length) {   // referans görsel: fotoğrafa yanıt olarak 3D/2D sorulur (dosya kimliği oradan okunur)
    const fikir = (m.caption || '').trim() || 'Bu görselin havasında, ışığında ve renklerinde kısa bir film.';
    await yaz(env, chat, `🎬 <b>Fikir:</b>\n${esc(fikir.slice(0, 3000))}\n\nGörünümü seç:`,
      { reply_to_message_id: m.message_id,
        reply_markup: { inline_keyboard: [[tus('✏️ Bu fotoğrafı çizime çevir', 'ciz:menu')], ...boyutKlavyesi().inline_keyboard] } });
    return new Response('ok');
  }

  const metin = (m.text || '').trim();
  const [komut, ...arg] = metin.split(/\s+/);
  const k = komut.toLowerCase().replace(/@.*$/, '');
  if (k === '/start' || k === '/yardim' || k === '/help') {
    await yaz(env, chat, YARDIM, { reply_markup: yapistirDugmesi(req) });
  } else if (k === '/liste') {
    await yaz(env, chat, listeMetni(), { reply_markup: { inline_keyboard: [[galeriDugmesi(req)]] } });
  } else if (k === '/konsept' || k === '/galeri') {
    await yaz(env, chat, '🎨 Galeriden bir stil seç, fikrini yaz, gönder.',
      { reply_markup: { inline_keyboard: [[galeriDugmesi(req, { fikir: arg.join(' ') })]] } });
  } else if (k === '/prova' || k === '/final') {
    const film = (arg[0] || '').toLowerCase();
    if (!ID_RE.test(film)) return yaz(env, chat, `Kullanım: ${k} &lt;film-kimliği&gt;`).then(() => new Response('ok'));
    const r = await calistir(env, film, k.slice(1), 'senaryodaki');
    await yaz(env, chat, r.ok ? `▶️ <b>${esc(film)}</b> · ${k.slice(1)} başlatıldı.` : `⚠️ ${esc(r.hata)}`);
  } else if (k === '/paket') {
    const film = (arg[0] || '').toLowerCase();
    const konsept = (arg[1] || 'senaryodaki').toLowerCase();
    if (!ID_RE.test(film) || !/^[a-z0-9-]{2,40}$/.test(konsept))
      return yaz(env, chat, 'Kullanım: /paket &lt;film-kimliği&gt; [konsept-slug]').then(() => new Response('ok'));
    const r = await calistir(env, film, 'paket', konsept);
    await yaz(env, chat, r.ok ? `📦 <b>${esc(film)}</b> paketi hazırlanıyor; dosya buraya gelecek.` : `⚠️ ${esc(r.hata)}`);
  } else if (k === '/duzelt') {
    const film = (arg[0] || '').toLowerCase();
    if (!ID_RE.test(film)) return yaz(env, chat, 'Kullanım: /duzelt &lt;film-kimliği&gt; &lt;ne değişsin&gt;').then(() => new Response('ok'));
    const r = await yonet(env, { istek: arg.slice(1).join(' ').slice(0, 3000), duzelt: film });
    await yaz(env, chat, r.ok ? `✏️ <b>${esc(film)}</b> düzeltiliyor; yeni prova buraya gelecek.` : `⚠️ ${esc(r.hata)}`);
  } else if (k === '/durum') {
    await yaz(env, chat, await durum(env));
  } else if (/```|<!doctype|<html|^---\s*$/im.test(metin)) {
    await yaz(env, chat, 'Kodu düz mesajla gönderme: Telegram biçimlendirmesi kodu bozar. <b>📋 Yapıştır ve gönder</b> düğmesini kullan ya da dosya olarak at.',
      { reply_markup: yapistirDugmesi(req) });
  } else if (!k.startsWith('/') && metin.length >= 8) {   // düz mesaj: film fikri → görünüm seçimi
    await yaz(env, chat, `🎬 <b>Fikir:</b>\n${esc(metin.slice(0, 3000))}\n\nGörünümü seç:`, { reply_markup: boyutKlavyesi() });
  } else {
    await yaz(env, chat, YARDIM, { reply_markup: yapistirDugmesi(req) });
  }
  return new Response('ok');
}

const MODLAR = ['sinematik', 'cizgi-film', 'basit', 'sen'];
// Görünüm düğmesinin bağlı olduğu mesajdan fikri geri okur (Worker durum tutmaz)
function fikirAl(metin) {
  const m = String(metin || '').match(/Fikir:\s*\n([\s\S]*?)\n\nGörünümü seç:/);
  return m ? m[1].trim() : '';
}

async function belgeAl(env, chat, doc, aciklama) {
  const ad = String(doc.file_name || 'dosya.md');
  if (!/\.(md|markdown|txt|html?|js)$/i.test(ad)) return yaz(env, chat, `Bu dosya türü alınmaz: ${esc(ad)}. Beklenen: .film.md / .md / .txt / .html`);
  if ((doc.file_size || 0) > AZAMI) return yaz(env, chat, `Dosya çok büyük (${Math.round(doc.file_size / 1024)} KB; sınır 400 KB).`);
  const f = await tg(env, 'getFile', { file_id: doc.file_id });
  if (!f.ok) return yaz(env, chat, 'Dosya Telegram\'dan alınamadı, tekrar dene.');
  const r = await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_TOKEN}/${f.result.file_path}`);
  let metin = await r.text();
  // Tek başına .html / .js dosyası: kod bloğuna sar, film kimliği açıklamadan (caption) ya da koddan alınır
  if (/\.(html?|js)$/i.test(ad)) {
    const dosyaAdi = /\.js$/i.test(ad) ? (IZINLI.includes(ad) ? ad : 'film.js') : 'index.html';
    const id = (aciklama.match(/[a-z0-9][a-z0-9-]{1,38}[a-z0-9]/) || [])[0] || '';
    metin = (id ? `---\nfilm_id: ${id}\n---\n\n` : '') + sar(dosyaAdi, metin);
  }
  await teslimEt(env, chat, metin);
}

// ---------------- teslim: incele → commit ----------------
function sar(ad, icerik) {
  const enUzun = Math.max(2, ...(icerik.match(/`{3,}/g) || []).map((x) => x.length));
  const cit = '`'.repeat(enUzun + 1);
  const dil = ad.endsWith('.html') ? 'html' : ad.endsWith('.md') ? 'markdown' : 'js';
  return `${cit}${dil} ${ad}\n${icerik.replace(/\s+$/, '')}\n${cit}\n`;
}

// Python tarafındaki issue_al.py ile aynı kurallar (kaba ön kontrol; asıl doğrulama Actions'ta).
function incele(ham) {
  const m = String(ham || '').replace(/\r\n/g, '\n').replace(/^﻿/, '');
  const fm = (t) => {
    const x = t.match(/^\s*---\s*\n([\s\S]*?)\n---/);
    const d = {};
    if (x) for (const s of x[1].split('\n')) {
      const i = s.indexOf(':');
      if (i > 0 && !s.trim().startsWith('#')) d[s.slice(0, i).trim()] = s.slice(i + 1).replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '');
    }
    return d;
  };
  const bas = fm(m);
  const dosyalar = {};
  const re = /^(`{3,})[ \t]*([A-Za-z0-9+-]*)[ \t]*([A-Za-z0-9_.\-/]*)[ \t]*\n([\s\S]*?)\n\1[ \t]*$/gm;
  let b;
  while ((b = re.exec(m))) {
    const dil = b[2].toLowerCase(); let ad = b[3].split('/').pop(); const ic = b[4];
    if (!ad) {
      if (ic.trimStart().startsWith('---') && ic.slice(0, 400).includes('film_id')) ad = 'senaryo.md';
      else if (['html', 'htm'].includes(dil) || /<html|<!doctype/i.test(ic.slice(0, 500))) ad = 'index.html';
      else if (['js', 'javascript'].includes(dil)) ad = dosyalar['film.js'] ? 'film2.js' : 'film.js';
      else if (['md', 'markdown'].includes(dil) && ic.slice(0, 600).includes('film_id')) ad = 'senaryo.md';
    }
    if (['index.html', 'film.js', 'film2.js', 'senaryo.md'].includes(ad)) dosyalar[ad] = ic;
  }
  if (!Object.keys(dosyalar).length && /^\s*(<!doctype|<html)/i.test(m)) dosyalar['index.html'] = m;
  const sen = fm(dosyalar['senaryo.md'] || '');
  let film = bas.film_id || sen.film_id || '';
  if (!film) for (const a of ['index.html', 'film.js']) {
    const x = (dosyalar[a] || '').match(/FILM\s*=\s*\{[^}]*?\bid\s*:\s*['"]([a-z0-9-]+)['"]/);
    if (x) { film = x[1]; break; }
  }
  const islem = bas.islem || bas.istek || sen.istek || 'prova';
  return { film, islem, dosyalar: Object.keys(dosyalar), bas: !!Object.keys(bas).length };
}

async function teslimEt(env, chat, metin) {
  const bilgi = incele(metin);
  if (!bilgi.dosyalar.length)
    return yaz(env, chat, '⚠️ İçinde kod bloğu bulamadım. GPT\'nin cevabını <b>tamamen</b> kopyala (```html index.html … ``` blokları dahil).');
  if (!ID_RE.test(bilgi.film))
    return yaz(env, chat, '⚠️ Film kimliği bulunamadı. GPT\'den dosyanın başına <code>film_id: ...</code> satırını eklemesini iste (KOD-KURALLARI §20).');
  if (!['prova', 'final'].includes(bilgi.islem)) bilgi.islem = 'prova';
  // Başlık yoksa ekle: Actions kimliği ve işlemi kesin bilsin
  if (!bilgi.bas) metin = `---\nfilm_teslim: 1\nfilm_id: ${bilgi.film}\nislem: ${bilgi.islem}\n---\n\n${metin}`;
  const r = await commitle(env, bilgi.film, metin);
  if (!r.ok) return yaz(env, chat, `⚠️ GitHub'a yazılamadı: ${esc(r.hata)}`);
  return yaz(env, chat, `📥 <b>${esc(bilgi.film)}</b> alındı (${bilgi.dosyalar.join(', ')}). ${bilgi.islem} başlıyor; sonuç buraya gelecek.`);
}

// ---------------- GitHub ----------------
async function gh(env, yol, metot = 'GET', govde) {
  const r = await fetch(`https://api.github.com/repos/${env.GH_REPO}${yol}`, {
    method: metot,
    headers: {
      authorization: `Bearer ${env.GH_TOKEN}`, accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28', 'user-agent': 'film-kopru',
      ...(govde ? { 'content-type': 'application/json' } : {}),
    },
    body: govde ? JSON.stringify(govde) : undefined,
  });
  const metin = await r.text();
  let veri = {};
  try { veri = metin ? JSON.parse(metin) : {}; } catch { /* boş */ }
  return { ok: r.ok, durum: r.status, veri, hata: r.ok ? '' : `HTTP ${r.status} ${(veri.message || '').slice(0, 200)}` };
}

function b64(metin) {
  const bayt = new TextEncoder().encode(metin);
  let s = '';
  for (let i = 0; i < bayt.length; i += 0x8000) s += String.fromCharCode.apply(null, bayt.subarray(i, i + 0x8000));
  return btoa(s);
}

async function commitle(env, film, metin) {
  if (new TextEncoder().encode(metin).length > AZAMI) return { ok: false, hata: 'metin 400 KB sınırını aşıyor' };
  const z = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const yol = `gelen/${z}-${film}.film.md`;
  return gh(env, `/contents/${yol}`, 'PUT', { message: `telegram: ${film} teslim`, content: b64(metin), branch: 'main' });
}

async function calistir(env, film, islem, konsept) {
  const r = await gh(env, '/actions/workflows/film.yml/dispatches', 'POST',
    { ref: 'main', inputs: { film_id: film, islem, konsept } });
  if (!r.ok && r.durum === 422) r.hata += ' (konsept adı katalogda yok mu?)';
  return r;
}

async function yonet(env, { istek = '', mod = '', foto = '', duzelt = '', konsept = '' }) {
  return gh(env, '/actions/workflows/yonet.yml/dispatches', 'POST', { ref: 'main', inputs: { istek, mod, foto, duzelt, konsept } });
}

// galeriden seçim
async function sec(req, env) {
  const cevap = (ok, mesaj) => new Response(JSON.stringify({ ok, mesaj }), { headers: { 'content-type': 'application/json' } });
  const g = await req.json().catch(() => ({}));
  const kisi = await initDogrula(g.initData, env.TELEGRAM_TOKEN);
  if (!kisi) return cevap(false, 'Telegram imzası doğrulanamadı. Galeriyi bottan yeniden aç.');
  if (!sahipKimligi(env) || String(kisi.id) !== sahipKimligi(env)) return cevap(false, 'Yetkisiz: bu bot yalnızca sahibine çalışır.');
  const slug = String(g.konsept || '');
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) return cevap(false, 'Konsept seçilmedi.');
  const fikir = String(g.fikir || '').trim().slice(0, 3000);
  const foto = String(g.foto || '').slice(0, 300);
  if (slug === 'referans' && !foto) return cevap(false, 'Referansa göre çizmek için önce bota bir görsel at.');
  const ucBoyut = slug.startsWith('uc-') ? slug.slice(3) : '';
  if (ucBoyut && !fikir) return cevap(false, '3B film için bir fikir yaz.');
  const r = await yonet(env, ucBoyut
    ? { istek: fikir, mod: foto ? 'ornek' : ucBoyut, foto }
    : { istek: fikir, konsept: slug, foto });
  if (!r.ok) return cevap(false, r.hata);
  await yaz(env, String(kisi.id), `🎬 <b>${esc(slug)}</b> ile yönetmen başladı. Film buraya gelecek.` + (fikir ? `\n${esc(fikir.slice(0, 500))}` : ''));
  return cevap(true, 'Yönetmen başladı.');
}

async function sha256hex(metin) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function gorsel(req, env) {
  const beklenen = (await sha256hex('film-gorsel:' + env.TELEGRAM_TOKEN)).slice(0, 48);
  if (req.headers.get('x-gorsel-anahtar') !== beklenen) return new Response('yetkisiz', { status: 401 });
  if (!env.AI) return Response.json({ hata: 'AI bağlantısı yok (wrangler.toml [ai])' }, { status: 501 });
  const g = await req.json().catch(() => ({}));
  const girdi = { prompt: String(g.prompt || '').slice(0, 2000), steps: Math.max(1, Math.min(8, Number(g.adim) || 6)) };
  if (Number.isInteger(g.tohum)) girdi.seed = g.tohum;
  try {
    // referans görsel(ler) ya da klein modeli istenirse FLUX.2 (çok parçalı form ister)
    const resimler = Array.isArray(g.resimler) ? g.resimler.slice(0, 4) : [];
    if (resimler.length || g.model) {
      const image = await klein(env, {
        istem: girdi.prompt, tohum: g.tohum,
        model: ['flux-2-klein-4b', 'flux-2-klein-9b'].includes(g.model) ? g.model : 'flux-2-klein-4b',
        resimler: resimler.map((x) => Uint8Array.from(atob(String(x)), (c) => c.charCodeAt(0))),
        gen: Math.max(256, Math.min(1920, Number(g.gen) || 1024)), yuk: Math.max(256, Math.min(1920, Number(g.yuk) || 576)),
      });
      return Response.json({ image });
    }
    const r = await env.AI.run('@cf/black-forest-labs/flux-1-schnell', girdi);
    return Response.json({ image: r.image });
  } catch (e) {
    return Response.json({ hata: String(e && e.message || e).slice(0, 300) }, { status: 502 });
  }
}

async function durum(env) {
  const r = await gh(env, '/actions/workflows/film.yml/runs?per_page=5');
  if (!r.ok) return `⚠️ ${esc(r.hata)}`;
  const isaret = { success: '✅', failure: '❌', cancelled: '⏹', skipped: '⏭' };
  const satir = (r.veri.workflow_runs || []).map((x) => {
    const i = x.status !== 'completed' ? '⏳' : (isaret[x.conclusion] || '•');
    return `${i} <a href="${x.html_url}">${esc((x.display_title || '').slice(0, 60))}</a> · ${esc(x.event)} · ${x.created_at.slice(5, 16).replace('T', ' ')}`;
  });
  return satir.length ? `<b>Son çalışmalar</b>\n${satir.join('\n')}` : 'Henüz çalışma yok.';
}

// ---------------- Mini App ----------------
async function initDogrula(initData, token) {
  const p = new URLSearchParams(initData || '');
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const enc = new TextEncoder();
  const k1 = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const gizli = await crypto.subtle.sign('HMAC', k1, enc.encode(token));
  const k2 = await crypto.subtle.importKey('raw', gizli, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const imzala = async (haric) => {
    const dcs = [...p.entries()].filter(([k]) => !haric.includes(k))
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${v}`).join('\n');
    return [...new Uint8Array(await crypto.subtle.sign('HMAC', k2, enc.encode(dcs)))]
      .map((x) => x.toString(16).padStart(2, '0')).join('');
  };
  // Belgeler 'signature' alanının dahil olup olmadığında net değil: iki biçim de denenir
  if ((await imzala([])) !== hash && (await imzala(['signature'])) !== hash) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 86400) return null;
  try { return JSON.parse(p.get('user') || '{}'); } catch { return null; }
}

async function yukle(req, env) {
  const cevap = (ok, mesaj) => new Response(JSON.stringify({ ok, mesaj }), { headers: { 'content-type': 'application/json' } });
  const g = await req.json().catch(() => ({}));
  const kisi = await initDogrula(g.initData, env.TELEGRAM_TOKEN);
  if (!sahipKimligi(env)) return cevap(false, 'Köprüde sahip kimliği yok: GitHub › Actions › kopru › Run workflow çalıştır (TELEGRAM_CHAT_ID sırrı eklendikten sonra).');
  if (!kisi) return cevap(false, 'Telegram imzası doğrulanamadı. Sayfayı kapatıp bottaki 📋 Yapıştır düğmesinden yeniden aç.');
  if (String(kisi.id) !== sahipKimligi(env)) return cevap(false, 'Yetkisiz: bu bot yalnızca sahibine çalışır.');
  const metin = String(g.metin || '');
  if (!metin.trim()) return cevap(false, 'Metin boş.');
  const bilgi = incele(metin);
  if (!bilgi.dosyalar.length) return cevap(false, 'Kod bloğu bulunamadı.');
  if (!ID_RE.test(bilgi.film)) return cevap(false, 'Film kimliği bulunamadı (film_id).');
  await teslimEt(env, String(kisi.id), metin); // sonucu sohbete yazar
  return cevap(true, `${bilgi.film} gönderildi.`);
}

const GALERI = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>Konsept galerisi</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; padding: 10px 10px 210px; font: 14px/1.35 system-ui, sans-serif;
    background: var(--tg-theme-bg-color, #fff); color: var(--tg-theme-text-color, #111); }
  input, textarea { width: 100%; box-sizing: border-box; font: inherit; color: inherit; border: 1px solid #8886; border-radius: 8px; padding: 8px;
    background: var(--tg-theme-secondary-bg-color, #f3f3f3); }
  #cipler { display: flex; gap: 6px; overflow-x: auto; margin: 8px 0; }
  button { border: 0; border-radius: 8px; padding: 8px 12px; font: inherit; white-space: nowrap; color: inherit;
    background: var(--tg-theme-secondary-bg-color, #ddd); }
  button.ana, button.acik { background: var(--tg-theme-button-color, #2481cc); color: var(--tg-theme-button-text-color, #fff); }
  #izgara { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
  .kart { border-radius: 10px; overflow: hidden; border: 2px solid transparent; background: var(--tg-theme-secondary-bg-color, #eee); cursor: pointer; }
  .kart.secili { border-color: var(--tg-theme-button-color, #2481cc); }
  .kart img, .kart .bos { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; }
  .kart .bos { display: flex; align-items: center; justify-content: center; font-size: 34px; }
  .kart div.y { padding: 5px 7px; font-size: 12px; }
  .kart small { opacity: .65; display: block; }
  #alt { position: fixed; left: 0; right: 0; bottom: 0; padding: 8px 10px 12px; border-top: 1px solid #8885; background: var(--tg-theme-bg-color, #fff); }
  #alt textarea { height: 64px; margin: 6px 0; }
  #b { font-size: 13px; min-height: 1.3em; }
  a { color: var(--tg-theme-link-color, #2481cc); }
</style></head><body>
<input id="ara" placeholder="Ara: suluboya, piksel, belgesel, çocuk...">
<div id="cipler"></div>
<div id="izgara">Yükleniyor…</div>
<div id="alt">
  <div id="b">Bir kart seç.</div>
  <textarea id="f" placeholder="Fikrin (ör. deniz feneri bekçisinin fırtınalı gecesi). Boş bırakırsan yönetmen uydurur."></textarea>
  <button class="ana" id="g" type="button">🚀 Üret</button> <button id="r" type="button">🎲 Rastgele</button>
</div>
<script>
var P = new URLSearchParams(location.search), foto = P.get('foto') || '';
var tum = [], secili = null, kat = 'Hepsi', tw = (window.Telegram && window.Telegram.WebApp) || null;
if (tw) { tw.ready(); tw.expand(); }
var $ = function (i) { return document.getElementById(i); };
$('f').value = P.get('fikir') || '';
var OZEL = [
  { slug: 'uc-sinematik', ad: '3B sinematik', kategori: 'Bizim', simge: '🎬', ne_icin: ['Gerçekçi insan', 'Işık'] },
  { slug: 'uc-cizgi-film', ad: '3B çizgi film', kategori: 'Bizim', simge: '🧸', ne_icin: ['Sevimli karakter', 'Çocuk'] },
  { slug: 'uc-basit', ad: '3B basit', kategori: 'Bizim', simge: '◻️', ne_icin: ['Sade anlatım'] }
];
if (foto) OZEL.unshift({ slug: 'referans', ad: 'Referans görselin stili', kategori: 'Bizim', simge: '🖼️', ne_icin: ['Attığın görsel gibi'] });
function eslesir(k) {
  var a = $('ara').value.trim().toLocaleLowerCase('tr');
  if (kat !== 'Hepsi' && k.kategori !== kat) return false;
  return !a || [k.ad, k.ad_en, k.slug, k.kategori, (k.ne_icin || []).join(' ')].join(' ').toLocaleLowerCase('tr').indexOf(a) >= 0;
}
function sec(k) {
  secili = k;
  var d = k.demo ? ' · <a href="' + k.demo + '" target="_blank">demoyu izle</a>' : '';
  $('b').innerHTML = '<b>' + k.ad + '</b>' + (k.uygunluk === '🟡' ? ' · zorlayıcı olabilir' : '') + (foto ? ' · görsel ekli' : '') + d;
  document.querySelectorAll('.kart').forEach(function (e) { e.classList.toggle('secili', e.dataset.slug === k.slug); });
}
function ciz() {
  var g = $('izgara'); g.innerHTML = '';
  tum.filter(eslesir).forEach(function (k) {
    var e = document.createElement('div'); e.className = 'kart' + (secili && secili.slug === k.slug ? ' secili' : ''); e.dataset.slug = k.slug;
    e.innerHTML = (k.kart ? '<img loading="lazy" src="' + k.kart + '" alt="">' : '<div class="bos">' + k.simge + '</div>')
      + '<div class="y">' + (k.uygunluk === '🟡' ? '🟡 ' : '') + k.ad + '<small>' + (k.ne_icin || []).join(', ') + '</small></div>';
    e.addEventListener('click', function () { sec(k); });
    g.appendChild(e);
  });
}
function cipler() {
  var ad = ['Hepsi']; tum.forEach(function (k) { if (ad.indexOf(k.kategori) < 0) ad.push(k.kategori); });
  ad.forEach(function (a) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = a; if (a === kat) b.className = 'acik';
    b.addEventListener('click', function () { kat = a; document.querySelectorAll('#cipler button').forEach(function (x) { x.className = x === b ? 'acik' : ''; }); ciz(); });
    $('cipler').appendChild(b);
  });
}
async function gonder() {
  if (!secili) { $('b').textContent = 'Önce bir kart seç.'; return; }
  $('g').disabled = true; $('b').textContent = 'Gönderiliyor…';
  try {
    var r = await fetch('/sec', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ initData: (tw && tw.initData) || '', konsept: secili.slug, fikir: $('f').value, foto: foto }) });
    var j = await r.json();
    $('b').textContent = (j.ok ? '✓ ' : '✗ ') + j.mesaj;
    if (j.ok) setTimeout(function () { if (tw) tw.close(); }, 1200); else $('g').disabled = false;
  } catch (e) { $('b').textContent = '✗ Gönderilemedi: ' + e.message; $('g').disabled = false; }
}
$('g').addEventListener('click', gonder);
$('ara').addEventListener('input', ciz);
$('r').addEventListener('click', function () { var l = tum.filter(eslesir).filter(function (k) { return k.slug !== 'referans'; }); if (l.length) { var k = l[Math.floor(Math.random() * l.length)]; sec(k); var e = document.querySelector('.kart.secili'); if (e) e.scrollIntoView({ block: 'center' }); } });
fetch('https://raw.githubusercontent.com/__REPO__/main/konseptler/katalog.json').then(function (r) { return r.json(); }).then(function (j) {
  tum = OZEL.concat(j.konseptler.filter(function (k) { return k.uygunluk !== '🔴'; }));
  cipler(); ciz();
}).catch(function (e) { $('izgara').textContent = 'Katalog alınamadı: ' + e.message; });
</script></body></html>`;

const SAYFA = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>Film gönder</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; padding: 12px; font: 15px/1.4 system-ui, sans-serif;
    background: var(--tg-theme-bg-color, #fff); color: var(--tg-theme-text-color, #111); }
  textarea { width: 100%; box-sizing: border-box; height: 58vh; font: 12px/1.35 ui-monospace, monospace;
    background: var(--tg-theme-secondary-bg-color, #f3f3f3); color: inherit; border: 1px solid #8884; border-radius: 8px; padding: 8px; }
  .bilgi { margin: 8px 0; font-size: 14px; min-height: 2.8em; }
  .ok { color: #2a8a3a; } .kotu { color: #c0392b; }
  button { padding: 10px 14px; border: 0; border-radius: 8px; font-size: 15px; margin-right: 6px;
    background: var(--tg-theme-secondary-bg-color, #ddd); color: inherit; }
  button.ana { background: var(--tg-theme-button-color, #2481cc); color: var(--tg-theme-button-text-color, #fff); }
</style></head><body>
<div>GPT'nin cevabını (kod blokları dahil) yapıştır. Cevap birkaç mesajdaysa hepsini art arda ekle.</div>
<textarea id="m" placeholder="---\nfilm_id: ...\n\n\`\`\`html index.html\n..." spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
<div class="bilgi" id="b">Sayfa yükleniyor…</div>
<button class="ana" id="g" type="button">🚀 Gönder</button><button id="p" type="button">Panodan ekle</button><button id="t" type="button">Temizle</button>
<div id="h" class="kotu" style="font-size:12px;white-space:pre-wrap;margin-top:8px"></div>
<div style="font-size:11px;opacity:.5;margin-top:6px">sayfa sürümü 3</div>
<script>
var gidiyor = false, tw = null;
window.onerror = function (msg, kaynak, satir) {
  var h = document.getElementById('h');
  if (h) h.textContent += 'Betik hatası: ' + msg + ' (satır ' + satir + ')\\n';
};
const incele = ${incele.toString()};
const m = document.getElementById('m'), b = document.getElementById('b'), g = document.getElementById('g'), h = document.getElementById('h');
function neden(v, x) {
  const cit = (v.match(/^\`{3,}/gm) || []).length;
  if (!cit) return "Metinde \`\`\` işareti yok: kod blokları kopyalanırken düşmüş. ChatGPT'de cevabın EN ALTINDAKİ Kopyala düğmesini kullan (fareyle seçip kopyalama).";
  if (!x.dosyalar.length) return cit + " adet \`\`\` işareti var ama index.html / senaryo.md bloğu bulunamadı. Cevabı baştan sona eksiksiz kopyala.";
  return "Film kimliği (film_id) bulunamadı: cevabın başındaki --- film_id: ... --- satırları kopyalanmamış.";
}
function goster(ek) {
  const v = m.value;
  let x = { dosyalar: [], film: '', islem: '' };
  try { x = incele(v); } catch (e) { h.textContent += 'İnceleme hatası: ' + e.message + '\\n'; }
  const tamam = !!(x.dosyalar.length && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(x.film));
  b.innerHTML = (!v.trim() ? 'Hazır: GPT cevabını kutuya yapıştır, sonra Gönder.' : tamam
    ? '<span class="ok">✓ ' + x.film + ' · ' + x.islem + ' · ' + x.dosyalar.join(', ') + ' — Gönder\\'e bas.</span>'
    : '<span class="kotu">✗ ' + neden(v, x) + '</span>')
    + (v.trim() ? '<br><small>' + v.length + ' karakter</small>' : '')
    + (typeof ek === 'string' ? '<br>' + ek : '');
  return tamam;
}
async function pano() {
  try { const t = await navigator.clipboard.readText(); m.value += (m.value ? '\\n\\n' : '') + t; goster(); }
  catch (e) { goster('Pano okunamadı: kutuya tıklayıp Ctrl+V (telefonda uzun basıp Yapıştır).'); }
}
async function gonder() {
  if (gidiyor) return;
  if (!goster()) { b.scrollIntoView(); return; }
  gidiyor = true; g.disabled = true; g.textContent = 'Gönderiliyor…';
  let initData = '';
  try { initData = (tw && tw.initData) || ''; } catch (e) { /* boş */ }
  try {
    const r = await fetch('/yukle', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ initData: initData, metin: m.value }) });
    const j = await r.json();
    if (j.ok) { b.innerHTML = '<span class="ok">✓ ' + j.mesaj + ' Sonuç sohbete gelecek.</span>'; setTimeout(function () { try { tw && tw.close(); } catch (e) { /* boş */ } }, 1500); }
    else b.innerHTML = '<span class="kotu">✗ ' + j.mesaj + '</span>';
  } catch (e) { b.innerHTML = '<span class="kotu">✗ Gönderilemedi: ' + e.message + '</span>'; }
  gidiyor = false; g.textContent = '🚀 Gönder'; g.disabled = false;
}
// Önce kendi düğmelerimiz: Telegram tarafında bir hata olsa da sayfa çalışsın.
m.addEventListener('input', function () { goster(); });
m.addEventListener('paste', function () { setTimeout(function () { goster(); }, 0); });
g.addEventListener('click', function () { gonder(); });
document.getElementById('p').addEventListener('click', function () { pano(); });
document.getElementById('t').addEventListener('click', function () { m.value = ''; goster(); });
goster();
try {
  tw = (window.Telegram && window.Telegram.WebApp) || null;
  if (tw) { tw.ready(); tw.expand(); }
  else h.textContent += 'Telegram betiği yüklenmedi: sayfayı bottaki 📋 Yapıştır düğmesinden aç.\\n';
} catch (e) { h.textContent += 'Telegram: ' + e.message + '\\n'; }
</script></body></html>`;
