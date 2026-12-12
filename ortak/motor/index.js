// Film motoru · giriş: film(tanım) sayfayı kurar ve hat sözleşmesini (FILM, DUR, SCENES, CHECKS, CEKIMLER, EV, MUSIC,
// VO, TEXTS, render, READY) doldurur. Tanım yalnızca veri + isteğe bağlı kur/her kancalarıdır; çizim, ışık, fizik,
// kamera ve ses zamanlaması motordadır. Kılavuz: KURALLAR/MOTOR-KILAVUZU.md
import * as THREE from 'three';
import { modAyari, cekirdekKur, malzemeFabrikasi, konturMalzemesi, konturEkle } from './cekirdek.js';
import { isikZamani, gokKur, zeminKur, suKur, havaKur, ISIK_HAZIRLARI } from './dunya.js';
import { nesneYap, NESNE_TURLERI } from './nesneler.js';
import { karakterYap } from './karakter.js';
import { insanYap, insanDosyalari, INSAN_EYLEMLERI } from './insan.js';
import { onYukle, hazir, hdriYolu } from './varlik.js';
import { kameraPlani } from './kamera.js';
import { yuzen, duser, yolHareketi, sarkac } from './fizik.js';
import * as T from './temel.js';
export { THREE };
export * from './temel.js';
export const MOTOR_SURUM = '1.0';

const { clamp, lerp, rad, seg, ss, anahtarlar, egri, hata, aciLerp } = T;
const HAREKET_TURLERI = ['yuzer', 'duser', 'yol', 'anahtar', 'don', 'sallan', 'gorun', 'kaybol'];

export async function film(S) {
  try { return await kur(S); }
  catch (e) {
    console.error('[motor] ' + (e && e.message));
    setTimeout(() => { throw e; });   // sayfa hatası olarak raporlansın (E02, mesajıyla)
  }
}

async function kur(S) {
  // ---------- 1. Sözleşme ----------
  if (!S || typeof S !== 'object') hata('film({...}) bir tanım nesnesi ister');
  for (const k of ['id', 'sure', 'mod', 'sahneler', 'cekimler', 'olcutler']) if (S[k] === undefined) hata(`tanımda "${k}" eksik`);
  const dikey = S.kadraj === '9:16';
  window.FILM = { id: S.id, revizyon: S.revizyon || 'r01', konsept: S.mod, fps: S.fps || 24, w: dikey ? 1080 : 1920, h: dikey ? 1920 : 1080, dil: S.dil || 'tr', gren: 0, motor: MOTOR_SURUM };
  window.DUR = S.sure;
  window.SCENES = S.sahneler.map((s, i) => ({ id: s.id || hata(`sahne ${i + 1}: id eksik`), t0: s.t[0], t1: s.t[1], ad: s.ad || '', karanlik: !!s.karanlik, durak: !!s.durak }));
  window.CHECKS = S.olcutler.map(c => ({ id: c.id, t: c.t, olcut: c.olcut }));

  // ---------- 2. Tuvaller ----------
  const W = innerWidth, H = innerHeight;
  document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:#000';
  const tuval = document.getElementById('c') || Object.assign(document.createElement('canvas'), { id: 'c' });
  const yazT = document.getElementById('o') || Object.assign(document.createElement('canvas'), { id: 'o' });
  for (const c of [tuval, yazT]) { c.style.cssText = 'position:absolute;left:0;top:0;display:block'; if (!c.parentNode) document.body.appendChild(c); }
  yazT.width = W; yazT.height = H;
  const yx = yazT.getContext('2d');

  // ---------- 3. Mod, sahne, kamera, çekirdek ----------
  const ayar = modAyari(S.mod, S.gorunum || {}, S.ornek || null);
  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(40, W / H, 0.05, 900);
  const cek = cekirdekKur({ tuval, w: W, h: H, ayar, sahne, kamera });
  const M = malzemeFabrikasi(ayar);
  const uyarilar = [];

  // ---------- 4. Işık ve gök ----------
  const isikF = isikZamani(S.isik || 'gunduz');
  const L0 = isikF(0);
  const { gok, mat: gokMat } = gokKur(sahne);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); sahne.add(hemi);
  const gunes = new THREE.DirectionalLight(0xffffff, 1), ay = new THREE.DirectionalLight(0xffffff, 0);
  const golgeAlani = S.golgeAlani || 26;
  for (const d of [gunes, ay]) {
    d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.bias = -0.0003; d.shadow.normalBias = 0.03;
    Object.assign(d.shadow.camera, { left: -golgeAlani / 2, right: golgeAlani / 2, top: golgeAlani / 2, bottom: -golgeAlani / 2, near: 0.5, far: 140 });
    sahne.add(d, d.target);
  }
  sahne.fog = new THREE.FogExp2(0x000000, 0);
  // dolgu ışığı: kameradan gelen gölgesiz yumuşak ışık (karakterin yüzü karanlıkta kaybolmasın; stüdyo "fill"i)
  const dolgu = new THREE.DirectionalLight(0xffffff, 0); sahne.add(dolgu, dolgu.target);
  const dolguGuc = S.gorunum?.dolgu ?? ayar.dolgu ?? 0.2;
  const hava = S.hava || {};
  const sisCarpan = 1 + (hava.sis || 0) * 4 + (hava.yagmur || 0) * 0.8;

  // ---------- 5. Bağlam, zemin, su ----------
  const varlik = {};   // ad → { grup, guncelle, durumAl, … }
  const b = { M, ayar, lambalar: [], parlaklar: [], huzmeGuc: clamp(0.35 + (hava.sis || 0) * 1.5 + (hava.yagmur || 0) * 1.2, 0, 2) };
  const icMekan = L0.ic || (S.nesneler || []).some(o => o.tur === 'oda');
  const zem = zeminKur(sahne, S.zemin !== undefined ? S.zemin : (icMekan ? false : 'cimen'), M, ayar);
  b.zeminY = zem.zeminY;
  const su = suKur(sahne, S.su, ayar, hava);
  b.yerBul = ad => { const v = varlik[ad]; if (!v) return null; const p = v.grup.position; return { x: p.x, z: p.z, yon: v.grup.rotation.y, ust: p.y + (v.r.ust || 0), yastikZ: v.r.yastik ? v.r.yastik[2] : undefined }; };
  b.konumBul = ad => { const v = varlik[ad]; if (!v) return null; const p = new THREE.Vector3(); v.grup.getWorldPosition(p); return [p.x, p.y + (v.r.boy ? v.r.boy * 0.9 : 0.3), p.z]; };

  // ---------- 6. Nesneler ----------
  // modeller (Poly Haven / glTF), dokular, HDRI ve gerçekçi insan varlıkları önceden yüklenir
  await onYukle(S, insanDosyalari(S.karakterler));
  // fon (yapay zekâ görseli ya da fotoğraf) resimleri önceden yüklenir: nesne kurucuları eşzamanlıdır
  const resimYukle = src => new Promise((ok, hayir) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => hayir(new Error(`[motor] resim yüklenemedi: "${src}" (film klasöründe mi? yol göreli olmalı)`)); im.src = src; });
  for (const o of S.nesneler || []) if (o.tur === 'fon') {
    o._resim = await resimYukle(o.resim || hata(`fon "${o.ad}": resim gerekli (ör. 'fon-arka.jpg')`));
    if (o.derinlik) o._derinlik = await resimYukle(o.derinlik);
  }
  for (const o of S.nesneler || []) {
    if (!o.ad) hata(`nesne (${o.tur}): ad gerekli`);
    if (varlik[o.ad]) hata(`"${o.ad}" adı iki kez kullanılmış`);
    const r = nesneYap(o, b), g = r.grup;
    g.name = o.ad;
    let [x, y, z] = o.konum ? (o.konum.length === 2 ? [o.konum[0], 0, o.konum[1]] : o.konum) : [0, 0, 0];
    if (o.ustunde) {
      const alt = varlik[o.ustunde] || hata(`nesne "${o.ad}": ustunde "${o.ustunde}" bulunamadı (önce o tanımlanmalı)`);
      const ap = alt.grup.position; x += ap.x; z += ap.z; y += ap.y + (alt.r.ust || 0);
    } else if (!r.asili) y += zem.zeminY(x, z);
    g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.rotation.y = rad(o.yon || 0);
    if (o.olcek) g.scale.setScalar(o.olcek);
    sahne.add(g);
    varlik[o.ad] = { ad: o.ad, tur: o.tur, grup: g, r, taban: { p: g.position.clone(), r: g.rotation.y, s: g.scale.x }, hareketler: [] };
  }
  // gerçekçi yol (HDRI ya da iskeletli insan) ile stilize motor nesneleri karışmasın (M19.7)
  if ((S.gok && S.gok.hdri) || (S.karakterler || []).some(k => k.model)) {
    const stil = (S.nesneler || []).filter(o => ['dag', 'agac', 'cali', 'kaya', 'bulut', 'ev', 'cicekler', 'fon'].includes(o.tur)).map(o => `${o.ad} (${o.tur})`);
    if (stil.length) uyarilar.push(`M19.7: gerçekçi filmde stilize nesne: ${stil.join(', ')}. Manzarayı HDRI verir; yakın nesneler için Poly Haven modeli seç`);
  }
  // yaşayan dünya (G7): gerçekçi iç mekân boş görünmesin
  if (((S.gok && S.gok.hdri) || (S.karakterler || []).some(k => k.model)) && (S.nesneler || []).some(o => o.tur === 'oda')) {
    const sayi = (S.nesneler || []).filter(o => o.tur === 'model').length;
    if (sayi < 8) uyarilar.push(`M19.8: iç mekânda yalnız ${sayi} Poly Haven modeli var; oda boş görünür. Duvara çerçeve/ayna/saat, kitaplığa ve sehpaya süs, kanepeye yastık, lamba ve bitki ekle (KAMERA-VE-DUNYA-REHBERI G7, en az 8)`);
  }
  // ---------- 7. Karakterler ----------
  for (const o of S.karakterler || []) {
    if (!o.ad) hata('karakter: ad gerekli');
    if (varlik[o.ad]) hata(`"${o.ad}" adı iki kez kullanılmış`);
    const r = o.model ? insanYap(o, b) : karakterYap(o, b);
    sahne.add(r.grup);
    varlik[o.ad] = { ad: o.ad, tur: 'karakter', grup: r.grup, r, karakter: true, hareketler: [] };
  }
  // ---------- 8. Hareketler (fizik ve anahtar kareler) ----------
  const olaylar = [];   // otomatik ses için: { t, tur, …, konum }
  for (const h of S.hareketler || []) {
    if (!HAREKET_TURLERI.includes(h.tur)) hata(`hareket (${h.ad}): bilinmeyen tür "${h.tur}". Seçenekler: ${HAREKET_TURLERI.join(', ')}`);
    const v = varlik[h.ad] || hata(`hareket: "${h.ad}" adlı nesne yok`);
    if (v.karakter) hata(`hareket: "${h.ad}" bir karakter; karakterler eylemler listesiyle hareket eder`);
    const g = v.grup, tb = v.taban;
    if (h.tur === 'yuzer') {
      if (!su) hata(`hareket yuzer (${h.ad}): film tanımında su: {...} yok`);
      let sinir = null;
      if (h.kanal) {
        const k = varlik[h.kanal] || hata(`hareket yuzer: kanal "${h.kanal}" yok`);
        const yg = k.r.sinirYerel.yariGenislik, ky = k.grup.rotation.y, kp = k.grup.position, c = Math.cos(ky), s = Math.sin(ky);
        sinir = (x, z) => {
          const dx = x - kp.x, dz = z - kp.z, lz = dx * s + dz * c;   // kanalın yerel z'si (genişlik ekseni)
          if (Math.abs(lz) <= yg) return null;
          const sg = Math.sign(lz); return { nx: -sg * s, nz: -sg * c, d: Math.abs(lz) - yg };
        };
      }
      const bz = v.r.boyut || {};
      const f = yuzen({ su, sinir, sure: S.sure + 0.5, baslangic: h.baslangic || [tb.p.x, tb.p.z], yon0: h.yon !== undefined ? rad(h.yon) : tb.r, boy: h.boy || bz.boy || 0.5, en: h.en || bz.en || 0.25, batma: h.batma ?? bz.batma ?? 0.02, surukleme: h.surukleme ?? 0.9, ruzgar: h.ruzgar || [0, 0] });
      for (const o of f.olaylar) olaylar.push({ ...o, ad: h.ad });
      v.hareketler.push(t => { const s = f(t); g.position.set(s.x, s.y, s.z); g.rotation.set(-s.egim, s.yon, s.yatma); });
    } else if (h.tur === 'duser') {
      const yar = h.yaricap || v.r.yaricap || 0.15;
      const zeminF = (x, z) => (su && su.icinde(x, z)) ? su.seviye - yar * 0.6 : zem.zeminY(x, z);
      const f = duser({ p0: h.p0 || [tb.p.x, tb.p.y, tb.p.z], v0: h.v0 || [0, 0, 0], yaricap: 0, sekme: h.sekme ?? 0.45, surtunme: h.surtunme ?? 0.5, zemin: zeminF, sure: S.sure + 0.5 });
      const t0 = h.t0 || 0;
      for (const o of f.olaylar) olaylar.push({ ...o, t: o.t + t0, ad: h.ad, suda: su ? su.icinde(f(o.t).x, f(o.t).z) : false, yaricap: yar });
      v.hareketler.push(t => { const s = f(Math.max(0, t - t0)); g.position.set(s.x, s.y, s.z); if (h.yuvarlan !== false && v.r.yaricap && g.children[0]) g.children[0].rotation.x = s.don; });
    } else if (h.tur === 'yol') {
      const f = yolHareketi(h.noktalar, h.t[0], h.t[1], { hizlanma: h.hizlanma ?? 0.2 });
      const yuk = typeof h.yukseklik === 'number' ? h.yukseklik : 0;
      v.hareketler.push(t => {
        const s = f(t); g.position.set(s.x, yuk + zem.zeminY(s.x, s.z), s.z); g.rotation.y = s.yon;
        if (v.r.tekerler) for (const w of v.r.tekerler) w.rotation.x = s.mesafe / v.r.tekerYaricap;
      });
    } else if (h.tur === 'anahtar') {
      const kl = (h.anahtarlar || []).map(([t, d]) => [t, d]);
      const poz = kl.filter(k => k[1].konum).map(k => [k[0], k[1].konum.length === 2 ? [k[1].konum[0], tb.p.y, k[1].konum[1]] : k[1].konum]);
      const yon = kl.filter(k => k[1].yon !== undefined).map(k => [k[0], rad(k[1].yon)]);
      const ol = kl.filter(k => k[1].olcek !== undefined).map(k => [k[0], k[1].olcek]);
      const fP = poz.length ? anahtarlar(poz, h.egri) : null, fY = yon.length ? anahtarlar(yon, h.egri) : null, fO = ol.length ? anahtarlar(ol, h.egri) : null;
      v.hareketler.push(t => { if (fP) g.position.fromArray(fP(t)); if (fY) g.rotation.y = fY(t); if (fO) g.scale.setScalar(fO(t)); });
    } else if (h.tur === 'don') {
      const eks = h.eksen || 'y', w = rad(h.hiz ?? 30);
      v.hareketler.push(t => { g.rotation[eks] += w * t; });
    } else if (h.tur === 'sallan') {
      const f = sarkac({ aci0: rad(h.genlik ?? 12), uzunluk: h.uzunluk || 1, sonum: h.sonum ?? 0.12, sure: S.sure + 0.5 });
      v.hareketler.push(t => { g.rotation.z += f(t).a; });
    } else if (h.tur === 'gorun' || h.tur === 'kaybol') {
      const t0 = h.t, sure = h.sure || 0.6, bicim = h.bicim || 'buyu', giris = h.tur === 'gorun';
      const e = egri(giris ? (bicim === 'buyu' ? 'geri' : 'yavasla') : 'hizlan');
      v.hareketler.push(t => {
        const u = seg(t, t0, t0 + sure), k = giris ? e(u) : 1 - e(u);
        g.visible = giris ? t >= t0 : t < t0 + sure;
        if (bicim === 'buyu') g.scale.multiplyScalar(Math.max(0.001, k));
        if (bicim === 'yukari') g.position.y -= (1 - k) * 1.5;
        if (bicim === 'asagi') g.position.y += (1 - k) * 2;
        if (bicim === 'sol') g.position.x -= (1 - k) * 3;
        if (bicim === 'sag') g.position.x += (1 - k) * 3;
      });
    }
  }
  const nesneUygula = (v, t) => {
    if (v.karakter) return;
    if (v.hareketler.length) { const tb = v.taban; v.grup.position.copy(tb.p); v.grup.rotation.set(0, tb.r, 0); v.grup.scale.setScalar(tb.s); v.grup.visible = true; }
    for (const f of v.hareketler) f(t);
    if (v.tutan) tutmaUygula(v, t);
  };
  // elde tutma: nesne, tutan karakterin avucuna gider (geçiş 0,25 sn), bırakınca kendi yerine döner
  function tutmaUygula(v, t) {
    let enW = 0, hedef = null;
    for (const tu of v.tutan) {
      const w = Math.min(ss(seg(t, tu.t[0] - 0.25, tu.t[0])), 1 - ss(seg(t, tu.t[1], tu.t[1] + 0.25)));
      if (w > enW) { enW = w; hedef = tu; }
    }
    if (!hedef || enW <= 0) return;
    const k = varlik[hedef.karakter];
    if (!k || !k.r.elKonum) hata(`nesne "${v.ad}": tutan karakter "${hedef.karakter}" yok ya da gerçekçi (model) karakter değil`);
    const el = k.r.elKonum(hedef.el || 'sol');   // al/ic klipleri sol eli kullanır
    const yuk = (v.r.yukseklik || 0.1) * (hedef.kavrama ?? 0.4);
    const g = v.grup, p0 = g.position.clone();
    g.position.set(lerp(p0.x, el.x, enW), lerp(p0.y, el.y - yuk, enW), lerp(p0.z, el.z, enW));
    g.rotation.y = aciLerp(g.rotation.y, k.grup.rotation.y + rad(hedef.yon || 0), enW);
  }
  for (const o of S.nesneler || []) if (o.tutan) {
    const tl = Array.isArray(o.tutan) ? o.tutan : [o.tutan];
    for (const tu of tl) if (!tu.karakter || !Array.isArray(tu.t)) hata(`nesne "${o.ad}": tutan: { karakter: "<ad>", t: [baş, son], el: "sag"|"sol" } biçiminde olmalı`);
    varlik[o.ad].tutan = tl;
    if (!varlik[o.ad].hareketler.length) varlik[o.ad].hareketler.push(() => {});   // her karede kendi yerinden başlasın
  }

  // ---------- 9. Özel kurulum kancası ----------
  const api = { THREE, sahne, M, kamera, varlik, zeminY: zem.zeminY, su, T, ayar,
    ekle(ad, nesne, { guncelle, boy } = {}) { sahne.add(nesne); nesne.name = ad; varlik[ad] = { ad, tur: 'ozel', grup: nesne, r: { guncelle, boy }, taban: { p: nesne.position.clone(), r: nesne.rotation.y, s: nesne.scale.x }, hareketler: [] }; return nesne; } };
  if (typeof S.kur === 'function') await S.kur(api);
  if (ayar.kontur) konturEkle(sahne, konturMalzemesi(S.gorunum?.konturRenk, S.gorunum?.konturKalinlik));

  // ---------- 10. Kamera planı ----------
  const kutu = new THREE.Box3(), mrk = new THREE.Vector3(), boyut = new THREE.Vector3();
  const ozneBul = (ad, t) => {
    const v = varlik[ad]; if (!v) return null;
    if (v.karakter) return v.r.durumAl(t);
    nesneUygula(v, t); v.grup.updateMatrixWorld(true);
    kutu.setFromObject(v.grup); kutu.getCenter(mrk); kutu.getSize(boyut);
    return { merkez: [mrk.x, mrk.y, mrk.z], boy: Math.max(boyut.y, Math.max(boyut.x, boyut.z) * 0.6, 0.05), yon: v.grup.rotation.y, karakter: false, bas: null, taban: [mrk.x, kutu.min.y, mrk.z] };
  };
  const kam = kameraPlani(S.cekimler.map(c => ({ ...c, zeminY: zem.zeminY })), { ozneBul, sure: S.sure, enBoy: W / H, lens: ayar.lens, varsayilanEl: ayar.el });
  uyarilar.push(...kam.uyarilar);
  window.CEKIMLER = kam.cekimler;

  // ---------- 10b. Kamera engeli ----------
  // Özneye göre kurulan çekimde kamera ile özne arasına duvar ya da nesne girerse kamera özneye yaklaşır.
  // Oran çekim boyunca sabittir (çekimdeki en kötü an): kamera çekim ortasında sıçramaz. engel: false → kapalı.
  const engelOran = new Map();
  {
    const ray = new THREE.Raycaster(), a = new THREE.Vector3(), c = new THREE.Vector3(), yon = new THREE.Vector3();
    const katiMi = m => m.isMesh && !m.isInstancedMesh && m.visible && m.material && !m.material.transparent && m.material.blending === THREE.NormalBlending && m.name !== 'su' && m.name !== 'zemin';
    for (const ck of kam.cekimler) {
      const tanim = S.cekimler.find(x => x.id === ck.id) || {};
      if (tanim.konum || tanim.engel === false || !ck.ozne) continue;
      const engeller = [];
      for (const v of Object.values(varlik)) if (!v.karakter && v.ad !== ck.ozne) v.grup.traverse(m => { if (katiMi(m)) engeller.push(m); });
      if (!engeller.length) continue;
      const n = Math.max(4, Math.ceil((ck.t1 - ck.t0) * 6));
      // çekim boyunca en kötü oran (1 = görüş açık) ve o andaki kamera mesafesi
      const olc = () => {
        let oran = 1, uzak = Infinity;
        for (let i = 0; i <= n; i++) {
          const ts = Math.min(ck.t0 + (ck.t1 - ck.t0) * i / n, ck.t1 - 1e-3), k = kam(ts);
          for (const v of Object.values(varlik)) nesneUygula(v, ts);
          sahne.updateMatrixWorld(true);
          a.fromArray(k.bak); c.fromArray(k.konum); yon.subVectors(c, a);
          const uz = yon.length(); if (uz < 0.3) continue;
          yon.divideScalar(uz); ray.set(a, yon); ray.near = 0; ray.far = uz + 0.25;
          const vur = ray.intersectObjects(engeller, false).find(h => h.distance > 0.3);   // hedefin hemen çevresi (üstüne yattığı yatak vb.) sayılmaz
          if (vur) { const o = Math.max(0.05, (vur.distance - 0.25) / uz); if (o < oran) { oran = o; uzak = uz; } }
        }
        return { oran, uzak };
      };
      // engel varsa önce açıyı ara (operatör kamerayı yana alır), en az kaydıran açık açı seçilir;
      // hiçbiri açık değilse en iyisi seçilir ve kamera özneye yaklaşır, ama özneye 0,8 m'den çok sokulmaz
      const ilk = olc(), y0 = ck._aci.yatay;
      let en = { ...ilk, kay: 0 };
      if (ilk.oran < 0.85) for (const kay of [20, -20, 35, -35, 50, -50, 70, -70, 90, -90]) {
        ck._aci.yatay = y0 + kay; const r = olc();
        if (r.oran > en.oran + 0.05) en = { ...r, kay };
        if (r.oran >= 0.85) break;
      }
      ck._aci.yatay = y0 + en.kay;
      const enAz = Number.isFinite(en.uzak) ? Math.min(1, 0.8 / en.uzak) : 0.15;
      const oran = Math.max(en.oran, enAz);
      if (en.kay) uyarilar.push(`${ck.id}: kamera ile özne arasında engel vardı; açı ${en.kay > 0 ? '+' : ''}${en.kay}° kaydırıldı`);
      if (oran < 0.999) { engelOran.set(ck.id, oran); uyarilar.push(`${ck.id}: kamera ile özne arasında engel var; kamera özneye %${Math.round((1 - oran) * 100)} yaklaştırıldı`); }
    }
  }

  // ---------- 11. Yazılar ----------
  const YAZI = (S.yazilar || []).map((y, i) => ({ id: y.id || `Y${i + 1}`, metin: y.metin, t0: y.t[0], t1: y.t[1], konum: y.konum || 'alt', boyut: y.boyut || 0.052, renk: y.renk || '#f6f1e7', kalin: y.kalin ?? true, gecis: y.gecis ?? 0.45, okunur: y.okunur !== false }));
  const fontAile = S.font || '"Noto Sans", "DejaVu Sans", sans-serif';
  if (YAZI.length) { try { await document.fonts.load(`700 40px ${fontAile}`, 'ĞğİıŞşÇçÖöÜü'); } catch { /* sistem fontu */ } }
  const yaziKutusu = (y, a) => {
    const px = Math.round(y.boyut * Math.min(W, H) * (dikey ? 0.8 : 1));
    yx.font = `${y.kalin ? 700 : 400} ${px}px ${fontAile}`;
    const sat = String(y.metin).split('\n'), gen = Math.max(...sat.map(s => yx.measureText(s).width)), yuk = sat.length * px * 1.25;
    const kx = { sol: W * 0.08, sag: W * 0.92 - gen, orta: (W - gen) / 2 }[y.konum.includes('sol') ? 'sol' : y.konum.includes('sag') ? 'sag' : 'orta'];
    const ky = y.konum.startsWith('ust') ? H * 0.1 : y.konum.startsWith('orta') ? (H - yuk) / 2 : H * 0.86 - yuk;
    return { px, sat, x0: kx, y0: ky, x1: kx + gen, y1: ky + yuk, a };
  };
  window.TEXTS = t => YAZI.filter(y => t >= y.t0 && t <= y.t1).map(y => { const k = yaziKutusu(y, 1); return { id: y.id, text: String(y.metin).replace(/\n/g, ' '), x0: k.x0, y0: k.y0, x1: k.x1, y1: k.y1, pass: !y.okunur }; });
  const yazilariCiz = t => {
    yx.clearRect(0, 0, W, H);
    for (const y of YAZI) {
      if (t < y.t0 || t > y.t1) continue;
      const a = Math.min(seg(t, y.t0, y.t0 + y.gecis), 1 - seg(t, y.t1 - y.gecis, y.t1));
      const k = yaziKutusu(y, a);
      yx.save(); yx.globalAlpha = a; yx.textBaseline = 'top'; yx.fillStyle = y.renk;
      yx.shadowColor = 'rgba(0,0,0,0.55)'; yx.shadowBlur = k.px * 0.25; yx.shadowOffsetY = k.px * 0.04;
      k.sat.forEach((s, i) => yx.fillText(s, k.x0 + ((k.x1 - k.x0) - yx.measureText(s).width) / 2, k.y0 + i * k.px * 1.25));
      yx.restore();
    }
  };

  // ---------- 12. Ortam (çevre haritası: gökten bir kez) ----------
  gokGuncelle(L0, 0);
  const pmrem = new THREE.PMREMGenerator(cek.renderer);
  const gokSahne = new THREE.Scene(); gokSahne.add(new THREE.Mesh(gok.geometry, gokMat));
  sahne.environment = pmrem.fromScene(gokSahne, 0.03).texture;
  // HDRI gök (Poly Haven): ışık/yansıma HDRI'dan; arka plan aynı yerin fotoğrafı (pencereden görünen gerçek manzara)
  const hdri = S.gok && S.gok.hdri ? S.gok : null;
  if (hdri) {
    const y = hdriYolu(hdri.hdri), h = hazir(y.hdr);
    h.mapping = THREE.EquirectangularReflectionMapping;
    sahne.environment = pmrem.fromEquirectangular(h).texture;
    if (hdri.arkaplan !== false) { const j = hazir(y.jpg); j.mapping = THREE.EquirectangularReflectionMapping; j.colorSpace = THREE.SRGBColorSpace; sahne.background = j; sahne.backgroundIntensity = hdri.parlaklik ?? 1; gok.visible = false; }
    sahne.environmentRotation.y = sahne.backgroundRotation.y = rad(hdri.donus || 0);
  }
  function gokGuncelle(L, t) {
    const u = gokMat.uniforms;
    u.ust.value.copy(L.r.ust); u.ufuk.value.copy(L.r.ufuk); u.alt.value.copy(L.r.alt);
    u.gunesYon.value.copy(L.gunesYon); u.gunesRenk.value.copy(L.r.gunesRenk); u.gunesGuc.value = L.gunesVar ? L.gunesGuc : 0;
    u.ayYon.value.copy(L.ayYon); u.ayRenk.value.copy(L.r.ayRenk); u.ayGuc.value = L.ayVar ? Math.max(0.6, L.ayGuc * 2) : 0;
    u.yildiz.value = L.yildiz; u.bulut.value = clamp((hava.bulut ?? L.bulut) || 0); u.zaman.value = t;
  }

  // ---------- 13. Ses (kullanıcı EV'si + otomatik) ----------
  const ses = S.ses || {};
  const EV = [...(ses.ev || [])];
  const otomatik = ses.otomatik !== false;
  const varTur = new Set(EV.map(e => e.type));
  const sesYer = (p, t) => {   // pan ve uzaklık: o anki kameraya göre
    const k = kam(t), c = new THREE.Vector3(...k.konum), hedef = new THREE.Vector3(...k.bak);
    const ileri = hedef.clone().sub(c).normalize(), sag = new THREE.Vector3().crossVectors(ileri, new THREE.Vector3(0, 1, 0)).normalize();
    const d = new THREE.Vector3(...p).sub(c);
    return { pan: clamp(d.dot(sag) / Math.max(1, d.length()), -0.85, 0.85), uzak: clamp((d.length() - 2) / 28, 0, 0.9) };
  };
  if (otomatik) {
    const yatak = (type, gain, ek = {}) => { if (!varTur.has(type)) EV.push({ t: 0, type, d: S.sure, fade: 1.2, gain, ...ek }); };
    const gece = L0.yildiz > 0.3 || (L0.gunesGuc || 0) < 0.3;
    if (hava.yagmur > 0) yatak('amb:yagmur', 0.45 + 0.4 * hava.yagmur, su ? { yuzey: 'su' } : (icMekan ? { uzak: 0.6 } : {}));
    if (icMekan) { yatak('amb:oda', 0.45); if (gece && !hava.yagmur) yatak('amb:gece', 0.2, { uzak: 0.75 }); }
    else if (!hava.yagmur) { if (gece) yatak('amb:gece', 0.5); else yatak('amb:kus', 0.32); }
    if (!icMekan && ((hava.ruzgar && (Array.isArray(hava.ruzgar) ? Math.hypot(...hava.ruzgar) : hava.ruzgar) > 0.25) || (!gece && !hava.yagmur))) yatak('amb:ruzgar', 0.22);
    if (su && ['nehir', 'kanal'].includes(su.tur)) yatak('amb:akinti', 0.4);
    if (su && su.tur === 'deniz') yatak('amb:deniz', 0.55);
    for (const v of Object.values(varlik)) {
      if (v.karakter) for (const a of v.r.adimlar) {
        const p = [a.x, b.zeminY(a.x, a.z), a.z], y = sesYer(p, a.t);
        EV.push({ t: +a.t.toFixed(3), type: 'ayak', gain: a.kos ? 0.55 : 0.42, pitch: v.r.boy < 1.3 ? 1.25 : 1, ...y });
      }
    }
    for (const o of olaylar) {
      const v = varlik[o.ad]; nesneUygula(v, o.t); const p = v.grup.position.toArray(), y = sesYer(p, o.t);
      if (o.tur === 'temas') EV.push(o.suda ? { t: +o.t.toFixed(3), type: 'sicrama', d: 0.5, gain: clamp(0.3 + o.hiz * 0.1, 0.3, 0.9), ...y } : { t: +o.t.toFixed(3), type: 'thump', f: clamp(120 - o.yaricap * 300, 45, 120), gain: clamp(o.hiz * 0.18, 0.15, 0.9), ...y });
      if (o.tur === 'carpma') EV.push({ t: +o.t.toFixed(3), type: 'kagit', d: 0.25, gain: clamp(o.hiz * 1.5, 0.15, 0.5), ...y });
    }
    // lamba yanınca/sönünce düğme sesi
    for (const o of S.nesneler || []) if (Array.isArray(o.yanik) && o.ses !== false) for (const [t] of o.yanik) if (t > 0.01) { const v = varlik[o.ad]; EV.push({ t, type: 'click', gain: 0.45, pitch: 0.8, ...sesYer(v.grup.position.toArray(), t) }); }
  }
  EV.sort((a, c) => a.t - c.t);
  window.EV = EV; window.MUSIC = ses.muzik || []; window.VO = ses.vo || [];
  if (ses.altyazi) window.SUBS = ses.altyazi;
  if (ses.mix) window.MIX = ses.mix;

  // ---------- 14. Kare çizimi ----------
  const camP = new THREE.Vector3(), bakP = new THREE.Vector3(), ortamRenk = new THREE.Color();
  const ruzgarGuc = clamp(Array.isArray(hava.ruzgar) ? Math.hypot(...hava.ruzgar) : (hava.ruzgar || 0.15));
  const havaS = havaKur(sahne, hava, ayar, b.lambalar);
  window.render = t => {
    const L = isikF(t);
    gokGuncelle(L, t);
    hemi.color.copy(L.r.hemiUst); hemi.groundColor.copy(L.r.hemiAlt); hemi.intensity = L.hemiGuc;
    sahne.environmentIntensity = hdri ? (hdri.guc ?? (icMekan ? 0.6 : 1)) : (icMekan ? 0.25 : 0.25 + L.hemiGuc * 0.35);
    sahne.fog.color.copy(L.r.sis); sahne.fog.density = icMekan ? 0 : L.sisYog * sisCarpan;
    cek.renderer.toneMappingExposure = ayar.pozlama * L.pozlama;
    zem.guncelle(t); if (su) su.guncelle(t);
    // kamera önce (güneşin gölge kutusu ve karakter bakışları kameraya göre)
    const k = kam(t);
    camP.fromArray(k.konum); bakP.fromArray(k.bak);
    const eo = engelOran.get(k.id);
    if (eo) { camP.sub(bakP).multiplyScalar(eo).add(bakP); k.odak *= eo; }
    kamera.position.copy(camP); kamera.fov = k.fov; kamera.updateProjectionMatrix();
    kamera.up.set(0, 1, 0); kamera.lookAt(bakP); if (k.rol) kamera.rotateZ(k.rol);
    gok.position.copy(camP);
    const ortam = { isik: L, ruzgarGuc, kamera: camP };
    // iki geçiş: bir nesnenin başka bir nesnenin dünya konumunu okuduğu yerlerde (bakış, ustunde, lamba konumu)
    // önceki karenin matrisleri kullanılmasın → kare, çizim sırasından bağımsız (belirlenimci)
    for (let gec = 0; gec < 2; gec++) {
      for (const v of Object.values(varlik)) {
        nesneUygula(v, t);
        if (v.r.guncelle) v.r.guncelle(t, ortam);
      }
      sahne.updateMatrixWorld(true);
    }
    if (su) {   // suya yansıyan kaynaklar: lambalar ve yanan pencereler (konumları nesnelerin kendisinden)
      const ks = [];
      for (const l of b.lambalar) if (l.yanik) ks.push({ p: l.p, renk: l.renk, guc: l.guc * 2.2, keskin: 420 });
      for (const p of b.parlaklar) { const g = p.guc(); if (g > 0.05) { p.mesh.getWorldPosition(p._p || (p._p = new THREE.Vector3())); ks.push({ p: p._p, renk: p.renk, guc: g, keskin: 70 }); } }
      su.yansima(ks, camP);
    }
    for (const [d, yon, guc, renk] of [[gunes, L.gunesYon, L.gunesVar ? L.gunesGuc : 0, L.r.gunesRenk], [ay, L.ayYon, L.ayVar ? L.ayGuc : 0, L.r.ayRenk]]) {
      d.intensity = guc * (yon.y > -0.02 ? 1 : 0); d.color.copy(renk); d.visible = d.intensity > 0.001;
      d.target.position.copy(icMekan ? new THREE.Vector3(0, 1, 0) : bakP); d.position.copy(d.target.position).addScaledVector(yon, 60);
    }
    dolgu.color.set(0xffffff).lerp(L.r.hemiUst, 0.45);
    dolgu.intensity = dolguGuc * (L.gunesVar && L.gunesGuc > 1.5 && !icMekan ? 0.5 : (!L.gunesVar && !icMekan ? 1.8 : 1));   // gece dışarıda biraz daha dolgu: karanlık ama okunur
    dolgu.target.position.copy(bakP); dolgu.position.copy(camP).add(new THREE.Vector3(0, 0.6, 0));
    ortamRenk.copy(L.r.hemiUst).multiplyScalar(0.18 + L.hemiGuc * 0.35);
    havaS.guncelle(t, camP, ortamRenk);
    if (typeof S.her === 'function') S.her(t, api);
    // tanı (yalnız hat kullanır): window.__TANI_GIZLE = ['huzme','parilti','ampul','nokta','cizgi'] → bu karede gizle
    const taniGizli = [];
    if (window.__TANI_GIZLE && window.__TANI_GIZLE.length) {
      const G = new Set(window.__TANI_GIZLE);
      sahne.traverse(o => {
        if (!o.visible) return;
        const tur = o.isPoints ? 'nokta' : o.isLine ? 'cizgi' : o.isSprite ? 'parilti' : (o.isMesh && o.material && o.material.isShaderMaterial && o.material.blending === THREE.AdditiveBlending) ? 'huzme' : (o.isMesh && o.material && o.material.userData && o.material.userData.tur === 'isik') ? 'ampul' : null;
        if (tur && G.has(tur)) { o.visible = false; taniGizli.push(o); }
      });
    }
    cek.ciz({ t, odak: k.odak, karartma: k.karartma, karartmaRenk: k.karartmaRenk, alanDerinligi: k.cekim.odak === 'yok' ? 0 : (k.cekim.alanDerinligi ?? ayar.alanDerinligi) });
    for (const o of taniGizli) o.visible = true;
    yazilariCiz(t);
    const yv = v => v.toArray().map(x => +x.toFixed(2));
    const oz = k.cekim.ozne && varlik[k.cekim.ozne];
    window.__MOTOR_AN = { t, cekim: k.id, kamera: yv(camP), bak: yv(bakP), engel: eo || 1, ozne: oz ? yv(oz.grup.getWorldPosition(new THREE.Vector3())) : null };
  };

  // kasıtlı karanlık aralıklar (açılış/kapanış kararması, karart geçişleri): doğrulama E10 saymaz
  const karanlik = [];
  const C = kam.cekimler, ilk = S.cekimler.find(c => (c.id || 'C01') === C[0].id) || S.cekimler[0], son = S.cekimler[S.cekimler.length - 1];
  if (ilk.acilis) karanlik.push([0, ilk.acilis]);
  if (son.kapanis) karanlik.push([S.sure - son.kapanis, S.sure]);
  for (const c of S.cekimler) if (c.gecis === 'karart' || c.gecis === 'beyaz') { const g = c.gecisSure || 0.45; karanlik.push([c.t[0] - g, c.t[0] + g]); }
  // ışık açma/kapama anları: görüntü bir karede değişir ama bu fiziksel olarak doğrudur (hat bunu kesme saymaz)
  const isikDegisim = [];
  for (const o of S.nesneler || []) if (Array.isArray(o.yanik)) for (const [t] of o.yanik) if (t > 0.01) isikDegisim.push(t, t + 0.35);
  // tanı: kameranın görüş alanına 9×5 ışın; en yakın çarpmalar (nesne adı, mesh adı/türü, mesafe)
  window.__TANI_YAKIN = () => {
    const ray = new THREE.Raycaster(), sonuc = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
      ray.setFromCamera(new THREE.Vector2(-0.95 + i * 0.2375, -0.9 + j * 0.45), kamera);
      const h = ray.intersectObjects(sahne.children, true).find(x => x.object.visible && x.object !== gok && x.object.isMesh && !(x.object.material && x.object.material.transparent));
      if (!h) continue;
      let ust = h.object; while (ust.parent && ust.parent !== sahne) ust = ust.parent;
      sonuc.push({ d: +h.distance.toFixed(2), ad: ust.name || '?', mesh: h.object.name || h.object.type, mat: h.object.material && h.object.material.type, ekran: [i, j] });
    }
    return sonuc.sort((x, y) => x.d - y.d);
  };
  window.MOTOR = { surum: MOTOR_SURUM, mod: S.mod, uyarilar, nesneler: Object.keys(varlik), lamba: b.lambalar.length, karanlik, isikDegisim };
  // ısıtma: gölge/malzeme türevleri ilk çizimde tembelce yaratılır (three.js içinde Math.random); hepsini kurulumda üret
  const anlar = new Set([0, ...C.map(c => c.t0 + 0.01), ...[0.2, 0.4, 0.6, 0.8, 1].map(k => S.sure * k)]);
  for (const t of anlar) window.render(Math.min(t, S.sure));
  window.render(0);
  window.READY = true;
}

export const KATALOG = { nesneler: NESNE_TURLERI, isiklar: Object.keys(ISIK_HAZIRLARI), hareketler: HAREKET_TURLERI, insanEylemleri: Object.keys(INSAN_EYLEMLERI) };
