// Film motoru · karakter: eklemli, sevimli, prosedürel insan figürü.
// Eylemler zaman çizelgesiyle verilir ve aralarında yumuşak geçilir; yürüyüşte adım fazı katedilen MESAFEDEN gelir
// (ayak kaymaz), adım anları otomatik ses olayı olur. Göz kırpma, bakış, ifade kendiliğinden ya da çizelgeyle.
import * as THREE from 'three';
import { clamp, lerp, ss, seg, rad, aciSar, aciLerp, mulberry, fbm, basamak, hata } from './temel.js';
import { yolHareketi } from './fizik.js';

const YASLAR = {
  cocuk: { boy: 1.15, bas: 0.142, bacak: 0.44, govde: 0.34, kol: 0.36, en: 0.25, adim: 0.42 },
  genc: { boy: 1.55, bas: 0.13, bacak: 0.7, govde: 0.47, kol: 0.52, en: 0.32, adim: 0.62 },
  yetiskin: { boy: 1.72, bas: 0.128, bacak: 0.8, govde: 0.54, kol: 0.6, en: 0.36, adim: 0.72 },
  yasli: { boy: 1.66, bas: 0.126, bacak: 0.77, govde: 0.52, kol: 0.58, en: 0.36, adim: 0.55, kambur: 0.18 },
};
export const EYLEMLER = ['dur', 'yuru', 'kos', 'otur', 'yat', 'uyu', 'yan-yat', 'el-salla', 'isaret', 'zipla', 'egil', 'alkis', 'sasir', 'gerin', 'konus', 'don', 'kollar-yukari', 'el-uzat'];
export const IFADELER = ['notr', 'gulumse', 'mutlu', 'uzgun', 'sasirma', 'korku', 'kizgin', 'uykulu', 'kapali'];
export const SACLAR = ['kisa', 'uzun', 'at-kuyrugu', 'topuz', 'kivircik', 'kel'];

// Pozun sayısal alanları (hepsi radyan; "ileri" pozitif)
const POZ0 = { yOff: 0, govdeX: 0, govdeY: 0, govdeZ: 0, basX: 0, basY: 0, basZ: 0, omuzLX: 0, omuzLZ: 0.07, dirsekL: 0.12, omuzRX: 0, omuzRZ: 0.07, dirsekR: 0.12,
  kalcaLX: 0, kalcaLZ: 0, dizL: 0, kalcaRX: 0, kalcaRZ: 0, dizR: 0, kokX: 0, kokZ: 0, nefes: 0, agizAc: 0 };
const ALANLAR = Object.keys(POZ0);

export function karakterYap(o, b) {
  const Y = { ...(YASLAR[o.yas || 'yetiskin'] || hata(`karakter "${o.ad}": bilinmeyen yaş "${o.yas}". Seçenekler: ${Object.keys(YASLAR).join(', ')}`)) };
  const olcek = o.boy ? o.boy / Y.boy : 1;
  const M = b.M, r = mulberry((o.tohum || 0) + [...(o.ad || 'k')].reduce((a, c) => a + c.charCodeAt(0), 0));
  const ten = o.ten || '#f0c8a0', sacRenk = (o.sac && o.sac.renk) || (o.yas === 'yasli' ? '#cfcac2' : '#4a3426'), sacTur = (o.sac && o.sac.tur) || (o.yas === 'yasli' ? 'kisa' : 'kisa');
  const giysi = { ust: '#5a7fb8', alt: '#39425a', ayakkabi: '#3a2e28', tur: 'gunluk', kol: 'uzun', ...(o.giysi || {}) };
  if (!SACLAR.includes(sacTur)) hata(`karakter "${o.ad}": bilinmeyen saç "${sacTur}". Seçenekler: ${SACLAR.join(', ')}`);
  const cilt = M(ten, 'cilt'), ust = M(giysi.ust, 'kumas'), alt = M(giysi.tur === 'elbise' ? ten : (giysi.tur === 'pijama' ? giysi.ust : giysi.alt), 'kumas'), ayakM = M(giysi.ayakkabi, giysi.tur === 'pijama' ? 'kumas' : 'kaucuk'), sacM = M(sacRenk, 'sac');
  const kapsul = (rad_, boy, mat) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad_, Math.max(0.001, boy - 2 * rad_), 6, 14), mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const kure = (rad_, mat, golge = true) => { const m = new THREE.Mesh(new THREE.SphereGeometry(rad_, 22, 16), mat); m.castShadow = golge; m.receiveShadow = true; return m; };

  const kok = new THREE.Group(); kok.name = o.ad;
  const govdeKok = new THREE.Group(); kok.add(govdeKok);   // yatma/oturma için ikinci dönüş katmanı
  const kalca = new THREE.Group(); kalca.position.y = Y.bacak; govdeKok.add(kalca);
  const pelvis = kure(Y.en * 0.5, alt); pelvis.scale.set(1, 0.62, 0.72); kalca.add(pelvis);
  const govde = new THREE.Group(); kalca.add(govde);
  const gov = kapsul(Y.en * 0.5, Y.govde + 0.04, ust); gov.scale.set(1, 1, 0.68); gov.position.y = Y.govde / 2; govde.add(gov);
  if (giysi.tur === 'elbise') { const etek = new THREE.Mesh(new THREE.CylinderGeometry(Y.en * 0.48, Y.en * 0.82, Y.bacak * 0.55, 22, 1, true), M(giysi.ust, 'kumas', { iki_yuz: true })); etek.position.y = -Y.bacak * 0.2; etek.scale.z = 0.8; etek.castShadow = true; kalca.add(etek); }
  // boyun + baş
  const boyun = new THREE.Group(); boyun.position.y = Y.govde + 0.01; govde.add(boyun);
  const bm = kapsul(Y.bas * 0.32, Y.bas * 0.7, cilt); bm.position.y = Y.bas * 0.2; boyun.add(bm);
  const bas = new THREE.Group(); bas.position.y = Y.bas * 0.45 + Y.bas; boyun.add(bas);
  const R = Y.bas;
  const kafa = kure(R, cilt); kafa.scale.set(1, 1.04, 0.98); bas.add(kafa);
  for (const s of [-1, 1]) { const k = kure(R * 0.2, cilt); k.scale.set(0.6, 1, 0.8); k.position.set(s * R * 0.97, -R * 0.05, 0); bas.add(k); }
  const burun = kure(R * 0.13, cilt); burun.position.set(0, -R * 0.14, R * 0.97); bas.add(burun);
  if (o.yanak ?? (o.yas === 'cocuk')) for (const s of [-1, 1]) { const y = kure(R * 0.14, M('#f19a9a', 'cilt'), false); y.scale.set(1, 0.6, 0.3); y.position.set(s * R * 0.55, -R * 0.22, R * 0.82); y.userData.konturYok = true; bas.add(y); }
  // gözler: beyaz + bebek + parıltı; göz grubu y ölçeğiyle kırpılır
  const goz = [], bebek = [];
  const gozBeyaz = M('#fbfaf7', 'seramik'), gozBebek = M(o.gozRenk || '#2b1d16', 'plastik'), parlak = M('#ffffff', 'seramik');
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * R * 0.36, R * 0.1, R * 0.86); bas.add(g);
    const w = kure(R * 0.2, gozBeyaz, false); w.scale.set(0.9, 1.1, 0.5); g.add(w);
    const p = kure(R * 0.12, gozBebek, false); p.scale.set(1, 1.1, 0.5); p.position.z = R * 0.07; p.userData.konturYok = true; g.add(p);
    const h = kure(R * 0.035, parlak, false); h.position.set(R * 0.04, R * 0.05, R * 0.12); h.userData.konturYok = true; g.add(h);
    goz.push(g); bebek.push([p, h]);
  }
  const kas = [];
  for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.035, R * 0.22, 4, 8), sacM); k.rotation.z = Math.PI / 2; k.position.set(s * R * 0.36, R * 0.42, R * 0.86); k.userData.konturYok = true; bas.add(k); kas.push(k); }
  // ağız biçimleri
  const agizM = M('#6a2f2f', 'kaucuk');
  const agizGul = new THREE.Mesh(new THREE.TorusGeometry(R * 0.2, R * 0.032, 6, 18, Math.PI), agizM); agizGul.rotation.z = Math.PI; agizGul.position.set(0, -R * 0.33, R * 0.9); agizGul.scale.set(1, 0.75, 1);
  const agizUzgun = new THREE.Mesh(new THREE.TorusGeometry(R * 0.16, R * 0.03, 6, 18, Math.PI), agizM); agizUzgun.position.set(0, -R * 0.47, R * 0.88); agizUzgun.scale.set(1, 0.6, 1);
  const agizNotr = new THREE.Mesh(new THREE.CapsuleGeometry(R * 0.03, R * 0.18, 4, 8), agizM); agizNotr.rotation.z = Math.PI / 2; agizNotr.position.set(0, -R * 0.4, R * 0.91);
  const agizAcik = kure(R * 0.13, agizM, false); agizAcik.scale.set(1, 1, 0.4); agizAcik.position.set(0, -R * 0.42, R * 0.86);
  const agizlar = { gul: agizGul, uzgun: agizUzgun, notr: agizNotr, acik: agizAcik };
  for (const a of Object.values(agizlar)) { a.userData.konturYok = true; a.castShadow = false; bas.add(a); }
  // saç
  if (sacTur !== 'kel') {
    // saç çizgisi alnın üstünde (kaşları örtmez), arkada enseye iner; yaşlılarda biraz daha geride
    const kep = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), sacM); kep.rotation.x = o.yas === 'yasli' ? -0.86 : -0.74; kep.position.y = R * 0.03; kep.position.z = -R * 0.03; kep.castShadow = true; bas.add(kep);
    if (sacTur === 'uzun') { const a = kapsul(R * 0.78, R * 2.2, sacM); a.scale.set(1.2, 1, 0.45); a.position.set(0, -R * 0.55, -R * 0.55); bas.add(a); }
    if (sacTur === 'at-kuyrugu') { const a = kapsul(R * 0.24, R * 1.4, sacM); a.position.set(0, -R * 0.35, -R * 1.15); a.rotation.x = 0.35; bas.add(a); }
    if (sacTur === 'topuz') { const a = kure(R * 0.42, sacM); a.position.set(0, R * 0.75, -R * 0.6); bas.add(a); }
    if (sacTur === 'kivircik') for (let i = 0; i < 26; i++) { const a = r() * 6.28, e = 0.15 + r() * 1.0; const k = kure(R * (0.24 + r() * 0.1), sacM); k.position.set(Math.cos(a) * Math.cos(e) * R * 1.0, Math.sin(e) * R * 0.95 + R * 0.05, Math.sin(a) * Math.cos(e) * R * 1.0 - R * 0.15); if (k.position.z > R * 0.55 && k.position.y < R * 0.5) continue; bas.add(k); }
  }
  // kollar
  const kol = {};
  for (const [ad, s] of [['L', 1], ['R', -1]]) {
    const omuz = new THREE.Group(); omuz.position.set(s * (Y.en * 0.5 + 0.02), Y.govde * 0.92, 0); govde.add(omuz);
    const ustK = kapsul(Y.en * 0.13, Y.kol * 0.5, ust); ustK.position.y = -Y.kol * 0.25; omuz.add(ustK);
    const dirsek = new THREE.Group(); dirsek.position.y = -Y.kol * 0.48; omuz.add(dirsek);
    const altK = kapsul(Y.en * 0.115, Y.kol * 0.48, giysi.kol === 'kisa' ? cilt : ust); altK.position.y = -Y.kol * 0.24; dirsek.add(altK);
    const el = kure(Y.en * 0.14, cilt); el.scale.set(0.85, 1.1, 0.7); el.position.y = -Y.kol * 0.5; dirsek.add(el);
    kol[ad] = { omuz, dirsek, el };
  }
  // bacaklar
  const bacak = {};
  for (const [ad, s] of [['L', 1], ['R', -1]]) {
    const kalcaE = new THREE.Group(); kalcaE.position.set(s * Y.en * 0.24, 0, 0); kalca.add(kalcaE);
    const uyluk = kapsul(Y.en * 0.17, Y.bacak * 0.5, alt); uyluk.position.y = -Y.bacak * 0.25; kalcaE.add(uyluk);
    const diz = new THREE.Group(); diz.position.y = -Y.bacak * 0.48; kalcaE.add(diz);
    const baldir = kapsul(Y.en * 0.14, Y.bacak * 0.46, giysi.tur === 'elbise' ? M(giysi.corap || ten, 'cilt') : alt); baldir.position.y = -Y.bacak * 0.23; diz.add(baldir);
    const ayak = kapsul(Y.en * 0.12, Y.en * 0.6, ayakM); ayak.rotation.x = Math.PI / 2; ayak.scale.set(1.05, 1, 0.75); ayak.position.set(0, -Y.bacak * 0.48, Y.en * 0.1); diz.add(ayak);
    bacak[ad] = { kalcaE, diz };
  }
  kok.scale.setScalar(olcek);
  const BOY = Y.boy * olcek, ADIM = Y.adim * olcek;

  // ---------- zaman çizelgeleri ----------
  const eylemler = [...(o.eylemler || [{ t: [0, 1e9], ad: 'dur' }])].map((e, i) => {
    if (!EYLEMLER.includes(e.ad)) hata(`karakter "${o.ad}": bilinmeyen eylem "${e.ad}". Seçenekler: ${EYLEMLER.join(', ')}`);
    if (!Array.isArray(e.t)) hata(`karakter "${o.ad}" eylem ${i + 1} (${e.ad}): t: [baş, son] gerekli`);
    return { ...e, t0: e.t[0], t1: e.t[1] };
  }).sort((a, c) => a.t0 - c.t0);
  // konum çizelgesi: yürüyüş/koşu yolları + oturma/yatma yerleri; aralarda son konumda durur
  const parcalar = [];
  let simdiP = [o.konum?.[0] || 0, o.konum?.[2] ?? o.konum?.[1] ?? 0], simdiYon = rad(o.yon || 0);
  for (const e of eylemler) {
    if ((e.ad === 'yuru' || e.ad === 'kos') && e.yol) {
      const yol = e.yol.map(p => [p[0], p[p.length === 3 ? 2 : 1]]);
      if (Math.hypot(yol[0][0] - simdiP[0], yol[0][1] - simdiP[1]) > 0.05) yol.unshift([...simdiP]);
      const f = yolHareketi(yol, e.t0, e.t1, { hizlanma: e.hizlanma ?? 0.18 });
      parcalar.push({ t0: e.t0, t1: e.t1, f, adim: e.ad === 'kos' ? ADIM * 1.9 : ADIM });
      const son = f(e.t1); simdiP = [son.x, son.z]; simdiYon = son.yon;
      e._bitisYon = son.yon;
    }
    if (e.yon !== undefined) e._yon = rad(e.yon);
  }
  const konumAl = t => {
    let p = [o.konum?.[0] || 0, o.konum?.[2] ?? o.konum?.[1] ?? 0], yon = rad(o.yon || 0), hiz = 0, mesafe = 0, adim = ADIM, faz = 0;
    let toplamFaz = 0;
    for (const e of eylemler) {
      if (e.t0 > t) break;
      const pr = parcalar.find(x => x.t0 === e.t0 && (e.ad === 'yuru' || e.ad === 'kos'));
      if (pr) {
        const s = pr.f(Math.min(t, pr.t1)); p = [s.x, s.z]; yon = s.yon;
        if (t < pr.t1) { hiz = s.hiz; mesafe = s.mesafe; adim = pr.adim; faz = toplamFaz + Math.PI * s.mesafe / pr.adim; }
        toplamFaz += Math.PI * pr.f.uzunluk / pr.adim;
      }
      if (e.ad === 'don' && e._yon !== undefined) yon = aciLerp(yon, e._yon, ss(seg(t, e.t0, e.t1)));
      else if (e._yon !== undefined && !pr) yon = aciLerp(yon, e._yon, ss(seg(t, e.t0, e.t0 + 0.5)));
    }
    return { p, yon, hiz, mesafe, adim, faz };
  };
  // adım anları (ses için): faz π/2 + kπ geçişleri
  const adimlar = [];
  for (const pr of parcalar) {
    let onceki = null;
    for (let t = pr.t0; t <= pr.t1; t += 1 / 240) {
      const k = konumAl(t), v = Math.floor((k.faz - Math.PI / 2) / Math.PI);
      if (onceki !== null && v > onceki && k.hiz > 0.05) adimlar.push({ t, x: k.p[0], z: k.p[1], kos: pr.adim > ADIM * 1.2 });
      onceki = v;
    }
  }
  const ifadeAl = basamak(o.ifade, o.yas === 'cocuk' ? 'gulumse' : 'notr');
  const bakisAl = basamak(o.bakis, null);
  const kirp = []; { let t = 0.6 + r() * 2; while (t < 600) { kirp.push(t); t += 2.4 + r() * 2.6; } }

  // yerleşim hedefleri (oturma/yatma): nesne adı → dünya konumu/yönü (film kurar)
  const yerAl = ad => (b.yerBul ? b.yerBul(ad) : null);

  function eylemPoz(e, t, k) {
    const P = { ...POZ0 }, u = t - e.t0;
    const nefes = Math.sin(t * 2 * Math.PI / (e.ad === 'uyu' ? 4.2 : 3.4)) * 0.5 + 0.5;
    P.nefes = nefes * (e.ad === 'uyu' ? 0.03 : 0.015);
    if (Y.kambur) P.govdeX += Y.kambur;
    switch (e.ad) {
      case 'dur': case 'konus': case 'don':
        P.govdeZ = 0.015 * Math.sin(t * 0.9); P.basZ = 0.02 * Math.sin(t * 0.7 + 1); P.omuzLZ = 0.09; P.omuzRZ = 0.09;
        if (e.ad === 'konus') P.agizAc = 0.5 + 0.5 * Math.sin(u * 14) * Math.sin(u * 5.3);
        break;
      case 'yuru': case 'kos': {
        const kosu = e.ad === 'kos', f = k.faz, hk = clamp(k.hiz / (kosu ? 3 : 1.2)), A = (kosu ? 0.75 : 0.42) * hk;
        P.kalcaLX = A * Math.sin(f); P.kalcaRX = -A * Math.sin(f);
        P.dizL = hk * ((kosu ? 0.35 : 0.12) + (kosu ? 1.1 : 0.6) * Math.pow(Math.max(0, Math.cos(f)), 1.5));
        P.dizR = hk * ((kosu ? 0.35 : 0.12) + (kosu ? 1.1 : 0.6) * Math.pow(Math.max(0, -Math.cos(f)), 1.5));
        P.omuzLX = -A * 0.85 * Math.sin(f); P.omuzRX = A * 0.85 * Math.sin(f);
        P.dirsekL = P.dirsekR = kosu ? 1.3 : 0.25 + 0.1 * hk;
        P.yOff = -(kosu ? 0.05 : 0.022) * Math.pow(Math.sin(f), 2) * hk + (kosu ? 0.03 * hk : 0);
        P.govdeX += (kosu ? 0.22 : 0.05) * hk; P.govdeY = 0.08 * Math.sin(f) * hk; P.basX = -P.govdeX * 0.6;
        break;
      }
      case 'otur': {
        const h = e.yukseklik ?? (yerAl(e.yer)?.ust ?? 0.45);
        P.kalcaLX = P.kalcaRX = 1.5; P.dizL = P.dizR = 1.5; P.yOff = h + 0.03 - Y.bacak; P.omuzLX = P.omuzRX = 0.45; P.dirsekL = P.dirsekR = 0.7; P.govdeX = -0.05;
        break;
      }
      case 'yat': case 'uyu': case 'yan-yat':
        P.kokX = -Math.PI / 2; P.omuzLZ = P.omuzRZ = 0.12; P.dirsekL = P.dirsekR = 0.25; P.dizL = P.dizR = 0.12; P.kalcaLX = P.kalcaRX = 0.1;
        if (e.ad === 'yan-yat') { P.kokZ = Math.PI / 2 * 0.85; P.dizL = P.dizR = 0.6; P.kalcaLX = P.kalcaRX = 0.55; P.omuzLX = P.omuzRX = 0.8; P.dirsekL = P.dirsekR = 1.0; }
        if (e.ad === 'uyu') P.basZ = 0.12;
        break;
      case 'el-salla': {
        const g = ss(seg(u, 0, 0.35));
        P.omuzRZ = 0.07 + g * 2.5; P.omuzRX = g * 0.25; P.dirsekR = 0.3 + g * (0.35 + 0.35 * Math.sin(u * 11));
        break;
      }
      case 'isaret': { const g = ss(seg(u, 0, 0.3)); P.omuzRX = g * 1.45; P.dirsekR = 0.12 * (1 - g); P.omuzRZ = 0.07 + g * 0.1; break; }
      case 'el-uzat': { const g = ss(seg(u, 0, 0.5)); P.omuzRX = g * 1.1; P.omuzLX = g * 1.0; P.dirsekR = P.dirsekL = 0.3; P.govdeX += g * 0.12; break; }
      case 'kollar-yukari': case 'gerin': {
        const g = ss(seg(u, 0, 0.5)); P.omuzLZ = 0.07 + g * 2.7; P.omuzRZ = 0.07 + g * 2.7; P.dirsekL = P.dirsekR = 0.2;
        if (e.ad === 'gerin') { P.govdeX = -0.18 * g; P.basX = -0.25 * g; P.agizAc = g * (1 - ss(seg(u, 1.6, 2.2))); }
        break;
      }
      case 'zipla': {
        const hazir = 0.22, hava = e.hava || 0.5, hmax = e.yukseklik || 0.25 * olcek;
        if (u < hazir) { const c = Math.sin(u / hazir * Math.PI / 2); P.dizL = P.dizR = 0.9 * c; P.kalcaLX = P.kalcaRX = 0.7 * c; P.yOff = -0.1 * c; P.omuzLX = P.omuzRX = -0.6 * c; }
        else if (u < hazir + hava) { const v = (u - hazir) / hava; P.yOff = 4 * hmax * v * (1 - v); P.omuzLZ = P.omuzRZ = 1.6 * Math.sin(v * Math.PI); P.dizL = P.dizR = 0.3; }
        else { const c = 1 - ss(seg(u, hazir + hava, hazir + hava + 0.3)); P.dizL = P.dizR = 0.6 * c; P.kalcaLX = P.kalcaRX = 0.45 * c; P.yOff = -0.06 * c; }
        break;
      }
      case 'egil': { const g = ss(seg(u, 0, 0.6)); P.govdeX = 1.1 * g; P.kalcaLX = P.kalcaRX = 0.4 * g; P.dizL = P.dizR = 0.45 * g; P.omuzLX = P.omuzRX = 0.9 * g; P.yOff = -0.05 * g; break; }
      case 'alkis': { const g = ss(seg(u, 0, 0.3)); P.omuzLX = P.omuzRX = 1.0 * g; P.dirsekL = P.dirsekR = 0.9 * g; const a = g * (0.25 + 0.22 * Math.sin(u * 17)); P.omuzLZ = -a; P.omuzRZ = -a; break; }
      case 'sasir': { const g = ss(seg(u, 0, 0.25)); P.omuzLZ = P.omuzRZ = 0.07 + 0.6 * g; P.dirsekL = P.dirsekR = 1.2 * g; P.omuzLX = P.omuzRX = 0.4 * g; P.basX = -0.15 * g; P.govdeX = -0.08 * g; P.agizAc = g; break; }
    }
    return P;
  }

  // yat/otur yerleşimi: yerin dünya konumu (film.yerBul) → kök konumu ve yönü
  function yerlesim(e) {
    if (!e.yer) return null;
    const y = yerAl(e.yer);
    if (!y) hata(`karakter "${o.ad}" eylem "${e.ad}": yer "${e.yer}" bulunamadı (nesneler içinde bu ad yok)`);
    if (e.ad === 'otur') return { p: [y.x, y.z], yon: y.yon, yY: 0 };
    // yatak: baş yastıkta. Kök ayaklarda; yatınca baş −z'ye (yerel) bakar → yatak yönünde boy kadar ileri
    const L = BOY * 0.98, yz = y.yastikZ ?? -0.7;
    const fx = Math.sin(y.yon), fz = Math.cos(y.yon);
    return { p: [y.x + fx * (yz + L), y.z + fz * (yz + L)], yon: y.yon, yY: (y.ust || 0.5) + Y.en * 0.32 * olcek };
  }

  const durum = { kamera: null };
  function guncelle(t, ortam = {}) {
    // etkin ve önceki eylem → poz karışımı
    let i = -1; for (let j = 0; j < eylemler.length; j++) if (t >= eylemler[j].t0) i = j;
    const k = konumAl(t);
    let P, kokP = [k.p[0], k.p[1]], kokYon = k.yon, kokY = 0;
    if (i < 0) P = { ...POZ0 };
    else {
      const e = eylemler[i], g = e.gecis ?? 0.35, w = i > 0 ? ss(seg(t, e.t0, e.t0 + g)) : 1;
      P = eylemPoz(e, t, k);
      const yl = yerlesim(e);
      if (yl) { kokP = yl.p; kokYon = yl.yon; kokY = yl.yY; }
      const yatis = ['yat', 'uyu', 'yan-yat'];
      if (w < 1 && yl && yatis.includes(e.ad) && !yatis.includes(eylemler[i - 1].ad)) {
        // ayaktan yatağa: önce yatağın kenarına otur (sırtı yatağa), sonra kalça ekseninde dönerek uzan
        const o2 = eylemler[i - 1], P2 = eylemPoz(o2, t, k), y2 = yerlesim(o2);
        const p2 = y2 ? y2.p : k.p, yon2 = y2 ? y2.yon : k.yon;
        const bac = Y.bacak * olcek, fx = Math.sin(yl.yon), fz = Math.cos(yl.yon);
        const ustY = yl.yY - Y.en * 0.32 * olcek;                          // yatak yüzeyi
        const Hf = [yl.p[0] - fx * bac, yl.yY, yl.p[1] - fz * bac];          // uzanınca kalça
        const nx = Math.cos(yl.yon), nz = -Math.sin(yl.yon);                 // yatağın yan yönü
        const s = ((p2[0] - Hf[0]) * nx + (p2[1] - Hf[2]) * nz) >= 0 ? 1 : -1;
        const Hs = [Hf[0] + nx * s * 0.3, ustY + 0.03, Hf[2] + nz * s * 0.3]; // kenarda oturuş kalçası
        const yonS = Math.atan2(nx * s, nz * s);                              // yüzü yataktan dışarı
        const Pot = eylemPoz({ ad: 'otur', yukseklik: ustY, t0: e.t0, t1: e.t1 }, t, k);
        if (w < 0.45) {
          const a = ss(w / 0.45);
          for (const al of ALANLAR) P[al] = lerp(P2[al], Pot[al], a);
          kokP = [lerp(p2[0], Hs[0], a), lerp(p2[1], Hs[2], a)]; kokYon = aciLerp(yon2, yonS, a); kokY = 0;
        } else {
          const bb = ss((w - 0.45) / 0.55), Py = P;
          P = {}; for (const al of ALANLAR) P[al] = lerp(Pot[al], Py[al], bb);
          kokYon = aciLerp(yonS, yl.yon, bb);
          const H = [lerp(Hs[0], Hf[0], bb), lerp(Hs[1], Hf[1], bb), lerp(Hs[2], Hf[2], bb)];
          const x = P.kokX, vy = bac * Math.cos(x), vz = bac * Math.sin(x);
          kokP = [H[0] - vz * Math.sin(kokYon), H[2] - vz * Math.cos(kokYon)];
          const zem = b.zeminY ? b.zeminY(kokP[0], kokP[1]) : 0;
          kokY = H[1] - vy - zem - P.yOff * olcek;
        }
      } else if (w < 1) {
        const o2 = eylemler[i - 1], P2 = eylemPoz(o2, t, k), y2 = yerlesim(o2);
        for (const a of ALANLAR) P[a] = lerp(P2[a], P[a], w);
        const p2 = y2 ? y2.p : k.p, yon2 = y2 ? y2.yon : k.yon, yy2 = y2 ? y2.yY : 0;
        kokP = [lerp(p2[0], kokP[0], w), lerp(p2[1], kokP[1], w)]; kokYon = aciLerp(yon2, kokYon, w); kokY = lerp(yy2, kokY, w);
      }
    }
    const zemin = b.zeminY ? b.zeminY(kokP[0], kokP[1]) : 0;
    kok.position.set(kokP[0], zemin + kokY + P.yOff * olcek, kokP[1]);
    kok.rotation.set(0, kokYon, 0);
    govdeKok.rotation.set(P.kokX, 0, P.kokZ);
    // yatarken dönme noktası ayaklar olsun diye: kok ayaklarda, govdeKok y'de bacak yüksekliği yok → yatınca beden yatar
    kalca.position.y = Y.bacak;
    govde.rotation.set(P.govdeX, P.govdeY, P.govdeZ);
    gov.scale.set(1 + P.nefes, 1 + P.nefes * 0.5, 0.68 * (1 + P.nefes * 1.5));
    kol.L.omuz.rotation.set(-P.omuzLX, 0, P.omuzLZ); kol.L.dirsek.rotation.set(-P.dirsekL, 0, 0);
    kol.R.omuz.rotation.set(-P.omuzRX, 0, -P.omuzRZ); kol.R.dirsek.rotation.set(-P.dirsekR, 0, 0);
    bacak.L.kalcaE.rotation.set(-P.kalcaLX, 0, P.kalcaLZ); bacak.L.diz.rotation.set(P.dizL, 0, 0);
    bacak.R.kalcaE.rotation.set(-P.kalcaRX, 0, -P.kalcaRZ); bacak.R.diz.rotation.set(P.dizR, 0, 0);
    // bakış: hedefe baş döner (sınırlı), gözbebekleri kayar
    let bY = 0, bX = 0;
    const hedef = bakisAl(t);
    if (hedef && i >= 0 && !['uyu', 'yat', 'yan-yat'].includes(eylemler[i].ad)) {
      let hp = null;
      if (hedef === 'kamera') hp = ortam.kamera ? [ortam.kamera.x, ortam.kamera.y, ortam.kamera.z] : null;
      else if (Array.isArray(hedef)) hp = hedef;
      else if (b.konumBul) hp = b.konumBul(hedef, t);
      if (hp) {
        const bp = new THREE.Vector3(); boyun.rotation.set(0, 0, 0); bas.rotation.set(0, 0, 0); kok.updateMatrixWorld(true); bas.getWorldPosition(bp);
        const dx = hp[0] - bp.x, dy = hp[1] - bp.y, dz = hp[2] - bp.z;
        bY = clamp(aciSar(Math.atan2(dx, dz) - kokYon - P.govdeY), -1.2, 1.2);
        bX = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.6, 0.6);
      }
    }
    boyun.rotation.set(P.basX * 0.4 + bX * 0.3, bY * 0.35, 0);
    bas.rotation.set(P.basX * 0.6 + bX * 0.7, bY * 0.65, P.basZ);
    for (const [p, h] of bebek) { p.position.x = clamp(bY * 0.25, -0.35, 0.35) * R * 0.25; p.position.y = clamp(-bX * 0.25, -0.3, 0.3) * R * 0.2; h.position.x = R * 0.04 + p.position.x; }
    // ifade + göz kırpma
    const e = i >= 0 ? eylemler[i].ad : 'dur';
    let ifade = e === 'uyu' ? 'kapali' : (e === 'sasir' ? 'sasirma' : ifadeAl(t));
    if (!IFADELER.includes(ifade)) hata(`karakter "${o.ad}": bilinmeyen ifade "${ifade}". Seçenekler: ${IFADELER.join(', ')}`);
    let acik = ifade === 'kapali' ? 0.08 : ifade === 'uykulu' ? 0.45 : ifade === 'sasirma' || ifade === 'korku' ? 1.18 : 1;
    for (const kt of kirp) { const d = t - kt; if (d >= 0 && d < 0.16) acik *= 0.1 + 0.9 * Math.abs(d - 0.08) / 0.08; if (kt > t) break; }
    for (const g of goz) g.scale.y = acik;
    const kasY = { notr: 0, gulumse: 0.02, mutlu: 0.04, uzgun: 0.01, sasirma: 0.09, korku: 0.07, kizgin: -0.03, uykulu: -0.02, kapali: -0.01 }[ifade] * R * 3;
    const kasZ = { uzgun: 0.35, korku: 0.3, kizgin: -0.4 }[ifade] || 0;
    kas.forEach((k, j) => { k.position.y = R * 0.42 + kasY; k.rotation.z = Math.PI / 2 + (j ? -kasZ : kasZ); });
    const ac = Math.max(P.agizAc, ifade === 'sasirma' || ifade === 'korku' ? 1 : 0);
    agizlar.gul.visible = !ac && (ifade === 'gulumse' || ifade === 'mutlu');
    agizlar.uzgun.visible = !ac && (ifade === 'uzgun' || ifade === 'kizgin');
    agizlar.notr.visible = !ac && (ifade === 'notr' || ifade === 'uykulu' || ifade === 'kapali');
    agizlar.acik.visible = ac > 0.05 || ifade === 'mutlu';
    agizlar.acik.scale.set(ifade === 'mutlu' && !ac ? 1.1 : 0.8, ifade === 'mutlu' && !ac ? 0.55 : 0.4 + ac * 0.8, 0.4);
    agizlar.gul.scale.set(1, ifade === 'mutlu' ? 1.0 : 0.75, 1);
    if (ifade === 'mutlu' && !ac) agizlar.acik.position.y = -R * 0.36; else agizlar.acik.position.y = -R * 0.42;
  }

  const bp = new THREE.Vector3(), mp = new THREE.Vector3();
  return {
    grup: kok, guncelle, adimlar, boy: BOY, karakter: true, bas,
    durumAl(t) {
      guncelle(t, {});
      kok.updateMatrixWorld(true);
      bas.getWorldPosition(bp); kalca.getWorldPosition(mp);
      const yatik = Math.abs(govdeKok.rotation.x) > 0.6;
      const merkez = yatik ? [(bp.x + kok.position.x) / 2, bp.y, (bp.z + kok.position.z) / 2] : [kok.position.x, kok.position.y + BOY / 2, kok.position.z];
      return { merkez, boy: yatik ? BOY * 0.8 : BOY, yon: kok.rotation.y, karakter: true, yatik, bas: [bp.x, bp.y, bp.z], taban: [kok.position.x, kok.position.y, kok.position.z] };
    },
  };
}
