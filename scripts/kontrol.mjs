// Film sayfası kontrolü (Actions içinde, lemo kök klasöründen çalışır; yapay zekâ yok):
//   node kontrol.mjs films/<id> --out <klasör> --islem prova|final
// Okur   : FILM, DUR, SCENES, CHECKS, EV, MUSIC, VO, SUBS, MIX, render, TEXTS
// Denetler: tuval boyutu (E20), render varlığı (E04), yasak çağrılar (E09), determinizm (E08), WebGL kaybı (E13)
// Üretir : <out>/kontrol.json, <out>/kareler/olcut_<id>.jpg ve aralik_<t>.jpg
// Sayfa hatası ya da 404'te lemo'nun page.mjs'i süreci durdurur; kontrol.json yine yazılır, nedenini günlükten dogrula.py çıkarır.
import fs from 'fs';
import path from 'path';
import { openDemo, closeServer, glLost } from './core/render/page.mjs';

const args = process.argv.slice(2);
const dir = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', 'cikti'));
const ISLEM = opt('--islem', 'prova');
fs.mkdirSync(path.join(OUT, 'kareler'), { recursive: true });

const rapor = { errors: [], warnings: [], meta: null, size: null, canvases: null, stills: [], timing: null, determinism: null, spies: null, bitti: false };
const E = (kod, kural, mesaj) => rapor.errors.push({ kod, kural, mesaj });
const U = (kod, kural, mesaj) => rapor.warnings.push({ kod, kural, mesaj });
const kaydet = () => fs.writeFileSync(path.join(OUT, 'kontrol.json'), JSON.stringify(rapor, null, 1));
process.on('exit', kaydet);
const r3 = x => Math.round(x * 1000) / 1000;

const metaOku = page => page.evaluate(() => {
  const g = k => { try { const v = window[k]; return v === undefined ? null : JSON.parse(JSON.stringify(v)); } catch (e) { return { __hata: String(e) }; } };
  return {
    FILM: g('FILM'), DUR: g('DUR'), SCENES: g('SCENES'), CHECKS: g('CHECKS'), EV: g('EV'), MUSIC: g('MUSIC'),
    VO: g('VO'), SUBS: g('SUBS'), MIX: g('MIX'), CEKIMLER: g('CEKIMLER'), MOTOR: g('MOTOR'), renderTip: typeof window.render, textsTip: typeof window.TEXTS,
  };
});

// 1) FILM'i okumak için ilk açılış
let { browser, page } = await openDemo(dir, { w: 1280, h: 720 });
let meta = await metaOku(page);
const F = (meta && meta.FILM) || {};
let w = F.w | 0, h = F.h | 0;
if (!((w === 1920 && h === 1080) || (w === 1080 && h === 1920))) {
  U('E06', 'C2.1', `FILM.w/h = ${w}×${h}; 1920×1080 ya da 1080×1920 olmalı. 1920×1080 kullanıldı.`);
  w = 1920; h = 1080;
}
const tw = ISLEM === 'final' ? w : w / 2, th = ISLEM === 'final' ? h : h / 2;
await browser.close();

// 2) Hedef boyutta asıl açılış
({ browser, page } = await openDemo(dir, { w: tw, h: th }));
meta = await metaOku(page);
rapor.meta = meta;
rapor.size = { w: tw, h: th, final_w: w, final_h: h };
if (meta.renderTip !== 'function') { E('E04', 'C2', 'window.render tanımlı değil ya da fonksiyon değil'); process.exit(1); }
let DUR = Number(meta.DUR);
if (!(DUR > 0 && DUR <= 120)) { E('E05', 'C2', `window.DUR geçersiz: ${meta.DUR}`); DUR = 10; }

// 3) Tuval boyutları
const tuvaller = await page.evaluate(() => [...document.querySelectorAll('canvas')].map(c => {
  const s = getComputedStyle(c);
  return { id: c.id || '', w: c.width, h: c.height, gorunur: s.display !== 'none' && s.visibility !== 'hidden' };
}));
rapor.canvases = tuvaller;
for (const c of tuvaller) if (c.gorunur && (c.w !== tw || c.h !== th))
  E('E20', 'C11.1', `Tuval #${c.id || '?'} ${c.w}×${c.h}, pencere ${tw}×${th}. Boyut innerWidth/innerHeight'tan alınmalı.`);

// 4) Casuslar: render sırasında yasak çağrıları say
await page.evaluate(() => {
  const S = window.__casus = { random: 0, now: 0, perf: 0, raf: 0, timeout: 0, aktif: false };
  const st = window.setTimeout.bind(window);
  window.__st = st;
  const sar = (o, k, ad) => { const f = o[k]; if (typeof f !== 'function') return; o[k] = function (...a) { if (S.aktif) S[ad]++; return f.apply(this, a); }; };
  sar(Math, 'random', 'random'); sar(Date, 'now', 'now'); sar(performance, 'now', 'perf');
  sar(window, 'requestAnimationFrame', 'raf'); sar(window, 'setTimeout', 'timeout');
  const R = window.render;
  window.__ciz = async t => { S.aktif = true; try { const r = R(t); if (r && typeof r.then === 'function') await r; } finally { S.aktif = false; } };
});
const ciz = t => page.evaluate(t => Promise.race([
  window.__ciz(t),
  new Promise((_, rej) => window.__st(() => rej(new Error('render(t) 20 sn içinde bitmedi')), 20000)),
]), t);

// 5) Kareler: kabul ölçütleri + aralıklar + son kare
const anlar = [];
for (const c of (Array.isArray(meta.CHECKS) ? meta.CHECKS : [])) if (c && typeof c.t === 'number') anlar.push({ t: r3(c.t), tur: 'olcut', id: String(c.id || '') });
const adim = DUR <= 30 ? 1 : 2;
for (let t = 0; t < DUR - 1e-6; t += adim) anlar.push({ t: r3(t), tur: 'aralik' });
anlar.push({ t: r3(DUR), tur: 'aralik' });
let toplam = 0, n = 0;
for (const s of anlar) {
  const tt = Math.min(Math.max(s.t, 0), DUR);
  const t0 = Date.now();
  try { await ciz(tt); } catch (e) { E('E02', 'C5', `t=${tt}: ${String(e.message || e).split('\n')[0]}`); break; }
  const dosya = s.tur === 'olcut' ? `olcut_${s.id.replace(/[^A-Za-z0-9_-]/g, '_')}.jpg` : `aralik_${tt.toFixed(2).padStart(6, '0')}.jpg`;
  await page.screenshot({ path: path.join(OUT, 'kareler', dosya), type: 'jpeg', quality: 85, timeout: 180000 });
  const ms = Date.now() - t0; toplam += ms; n++;
  const an = await page.evaluate(() => window.__MOTOR_AN || null).catch(() => null);   // motor: kamera/bakış/özne (tanı)
  rapor.stills.push({ ...s, t: tt, dosya, ms, ...(an && an.kamera ? { an } : {}) });
  const lost = await glLost(page);
  if (lost) { E('E13', 'C9.1', `WebGL bağlamı kayboldu (t=${tt})`); break; }
}
rapor.timing = { ort_ms: Math.round(toplam / Math.max(1, n)), kare: n, w: tw, h: th };

// 5b) Tanı (TANI="13.92,14.0"): her anda önceki kare + o kare; sonra tür tür gizleyerek (kareler/tani_<t>_<tür>.jpg)
if (process.env.TANI) {
  for (const t of process.env.TANI.split(',').map(Number).filter(x => x >= 0)) {
    for (const tur of ['', 'huzme', 'parilti', 'ampul', 'nokta', 'cizgi']) {
      await page.evaluate(g => { window.__TANI_GIZLE = g; }, tur ? [tur] : []);
      await ciz(r3(Math.max(0, t - 1 / 12))); await ciz(t);
      await page.screenshot({ path: path.join(OUT, 'kareler', `tani_${t.toFixed(2)}_${tur || 'tam'}.jpg`), type: 'jpeg', quality: 85, timeout: 180000 });
    }
    (rapor.tani ||= []).push({ t, an: await page.evaluate(() => window.__MOTOR_AN), yakin: await page.evaluate(() => window.__TANI_YAKIN ? window.__TANI_YAKIN() : null) });
  }
  await page.evaluate(() => { window.__TANI_GIZLE = []; });
}

// 6) Determinizm: aynı t, araya başka bir t girdikten sonra tekrar çizilir → piksel piksel aynı olmalı.
//    Önceki hatalar (ör. E20) bu denetimi ENGELLEMEZ: tüm sorunlar tek turda raporlanır. Yalnızca render
//    çöktüyse (E02) ya da WebGL kaybolduysa (E13) atlanır.
const olumcul = rapor.errors.some(e => e.kod === 'E02' || e.kod === 'E13');
let farkli = [];
if (!olumcul) {
  const zamanlar = [0.37, 0.71, 0.93].map(k => r3(DUR * k));
  const kare = async t => { await ciz(t); return page.screenshot({ type: 'png', timeout: 180000 }); };
  try {
    for (const t of zamanlar) {
      const a = await kare(t);
      await kare(r3(DUR - t));
      await kare(0);
      const b = await kare(t);
      if (!a.equals(b)) {
        farkli.push(t);
        // tanı için: iki farklı çizim ve hemen ardından üçüncüsü (kararlı mı?) kareler/ altına
        const c = await kare(t);
        for (const [ad, img] of [['a', a], ['b', b], ['c', c]]) fs.writeFileSync(path.join(OUT, 'kareler', `e08_${t.toFixed(2)}_${ad}.png`), img);
      }
    }
    rapor.determinism = { ok: farkli.length === 0, zamanlar, farkli };
    if (farkli.length) E('E08', 'C5.1–C5.5', `Aynı an iki kez farklı çizildi: t = ${farkli.join(', ')} sn (rastgelelik, birikmiş durum ya da sıfırlanmayan tuval durumu)`);
  } catch (e) { E('E02', 'C5', `determinizm denetimi sırasında: ${String(e.message || e).split('\n')[0]}`); }
}
// 7) Casuslar: render sırasında yasak çağrılar (kare çekimleri dahil tüm çizimlerde sayıldı)
try {
  const c = await page.evaluate(() => { const { aktif, ...k } = window.__casus; return k; });
  rapor.spies = c;
  const ad = { random: 'Math.random', now: 'Date.now', perf: 'performance.now', raf: 'requestAnimationFrame', timeout: 'setTimeout' };
  const yasak = Object.entries(c).filter(([, v]) => v > 0).map(([k, v]) => `${ad[k]} ×${v}`);
  if (yasak.length) (farkli.length ? E : U)('E09', 'C5.1', `render sırasında yasak çağrı: ${yasak.join(', ')}`);
} catch { /* sayfa kapanmışsa casus okunamaz */ }

await browser.close();
closeServer();
rapor.bitti = true;
console.log(`kontrol bitti: ${rapor.stills.length} kare, ortalama ${rapor.timing.ort_ms} ms, ${rapor.errors.length} hata, ${rapor.warnings.length} uyarı`);
process.exit(0);
