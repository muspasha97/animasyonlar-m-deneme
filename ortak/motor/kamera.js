// Film motoru · kamera planı (saf JS). Çekim listesi → her t için kamera konumu, bakış noktası, lens, odak.
// Sözleşme: çekimler zamanı boşluksuz örter; bir çekimin İÇİNDE kamera süreklidir (sıçrama yok);
// kesme yalnızca çekim sınırında olur. Özne hareket ederse bakış yumuşak izler (operatör gibi).
import { clamp, lerp, seg, rad, egri, fbm, hata, topla, cikar, carp, uzunluk, vlerp } from './temel.js';

// Çekim boyu → kadrajda görünen dikey yükseklik (öznenin boyunun katı). k: karakter, n: nesne
export const BOYLAR = {
  'cok-genis': { k: 9, n: 7, hedef: 0.5 },
  genis: { k: 3.4, n: 3, hedef: 0.5 },
  tam: { k: 1.35, n: 1.7, hedef: 0.5 },
  orta: { k: 0.78, n: 1.25, hedef: 0.72 },
  yakin: { k: 0.36, n: 0.95, hedef: 0.88 },
  'cok-yakin': { k: 0.19, n: 0.7, hedef: 0.9 },
  detay: { k: 0.12, n: 0.55, hedef: 0.5 },
};
// Açı adları: yatay derece, öznenin yüzüne göre (0 = tam karşıdan, 90 = öznenin sol yanından, 180 = arkadan); dikey (+ = yukarıdan bakar)
export const ACILAR = {
  'goz-hizasi': { yatay: 0, dikey: 4 },
  'uc-ceyrek': { yatay: 35, dikey: 6 },
  'uc-ceyrek-sol': { yatay: -35, dikey: 6 },
  yan: { yatay: 90, dikey: 4 },
  'yan-sol': { yatay: -90, dikey: 4 },
  arka: { yatay: 180, dikey: 8 },
  'omuz-ustu': { yatay: 155, dikey: 10 },
  alcak: { yatay: 20, dikey: -14 },
  yuksek: { yatay: 15, dikey: 28 },
  'kus-bakisi': { yatay: 0, dikey: 72 },
  tepe: { yatay: 0, dikey: 89 },
};
export const HAREKETLER = ['sabit', 'yaklas', 'uzaklas', 'yorunge-sag', 'yorunge-sol', 'kaydir-sag', 'kaydir-sol', 'yuksel', 'alcal', 'takip', 'izle', 'yukari-bak', 'asagi-bak'];
export const lensFov = mm => 2 * Math.atan(12 / mm) * 180 / Math.PI;   // 35 mm eşdeğeri, dikey görüş açısı (derece)

// ozneBul(ad, t) → { merkez:[x,y,z], boy, yon, karakter:bool, bas:[x,y,z]|null, taban:[x,y,z] }
export function kameraPlani(cekimler, { ozneBul, sure, enBoy = 16 / 9, lens = 40, varsayilanEl = 0 }) {
  if (!Array.isArray(cekimler) || !cekimler.length) hata('cekimler: en az bir çekim gerekli');
  const C = cekimler.map((c, i) => {
    const t = c.t || hata(`çekim ${c.id || i + 1}: t: [baş, son] gerekli`);
    return { ...c, id: c.id || `C${String(i + 1).padStart(2, '0')}`, t0: +t[0], t1: +t[1] };
  }).sort((a, b) => a.t0 - b.t0);
  const uyarilar = [];
  if (Math.abs(C[0].t0) > 1e-6) hata(`ilk çekim 0'da başlamalı (${C[0].id}: ${C[0].t0})`);
  for (let i = 1; i < C.length; i++) if (Math.abs(C[i].t0 - C[i - 1].t1) > 1e-3) hata(`çekimler arasında boşluk/örtüşme: ${C[i - 1].id} ${C[i - 1].t1} → ${C[i].id} ${C[i].t0}`);
  if (Math.abs(C[C.length - 1].t1 - sure) > 1e-3) hata(`son çekim filmin sonunda (${sure}) bitmeli, ${C[C.length - 1].t1}'de bitiyor`);

  for (const c of C) {
    c.lens = c.lens || lens;
    c.hareket = c.hareket || 'sabit';
    if (c.hareket && !HAREKETLER.includes(c.hareket)) hata(`çekim ${c.id}: bilinmeyen hareket "${c.hareket}". Seçenekler: ${HAREKETLER.join(', ')}`);
    if (c.boy && !BOYLAR[c.boy]) hata(`çekim ${c.id}: bilinmeyen boy "${c.boy}". Seçenekler: ${Object.keys(BOYLAR).join(', ')}`);
    const aci = typeof c.aci === 'string' ? ({ ...(ACILAR[c.aci] || hata(`çekim ${c.id}: bilinmeyen açı "${c.aci}". Seçenekler: ${Object.keys(ACILAR).join(', ')}`)) }) : { ...ACILAR['uc-ceyrek'], ...(c.aci || {}) };
    c._aci = aci;
    c._egri = egri(c.egri || (c.hareket === 'takip' ? 'dogrusal' : 'sinus'));
    c._miktar = c.miktar ?? 0.25;
    c._el = c.el ?? varsayilanEl;
    c._tohum = C.indexOf(c) * 17 + 3;
    // Özne konumu çekim boyunca örneklenir; bakış noktası yumuşatılır (zaman sabiti 0,35 sn)
    c._iz = [];
    const adim = 1 / 60, tau = c.izlemeGecikme ?? 0.35;
    let yum = null;
    for (let t = c.t0; t <= c.t1 + adim; t += adim) {
      const o = ozneAl(c, Math.min(t, c.t1));
      const hedef = hedefNokta(c, o);
      yum = yum ? vlerp(yum, hedef, 1 - Math.exp(-adim / tau)) : hedef;
      c._iz.push({ o, hedef: yum, ham: hedef });
    }
  }

  function ozneAl(c, t) {
    if (Array.isArray(c.ozne)) return { merkez: c.ozne, boy: c.ozneBoy || 1.5, yon: 0, karakter: false, bas: null, taban: [c.ozne[0], c.ozne[1] - (c.ozneBoy || 1.5) / 2, c.ozne[2]] };
    if (!c.ozne) return { merkez: c.bak && !Array.isArray(c.bak[0]) ? c.bak : [0, 1, 0], boy: 2, yon: 0, karakter: false, bas: null, taban: [0, 0, 0] };
    const o = ozneBul(c.ozne, t);
    if (!o) hata(`çekim ${c.id}: özne "${c.ozne}" bulunamadı (nesneler/karakterler içinde bu ad yok)`);
    return o;
  }
  function hedefNokta(c, o) {
    const B = BOYLAR[c.boy || 'orta'];
    if (o.karakter && o.bas && (c.boy === 'yakin' || c.boy === 'cok-yakin' || c.boy === 'detay')) return [o.bas[0], o.bas[1] - (c.boy === 'yakin' ? 0.05 : 0), o.bas[2]];
    if (o.karakter && o.yatik) return c.boy === 'genis' || c.boy === 'cok-genis' ? o.merkez : vlerp(o.merkez, o.bas, 0.5);
    if (o.karakter) return [o.merkez[0], o.taban[1] + o.boy * B.hedef, o.merkez[2]];
    return o.merkez;
  }
  function izAl(c, t) {
    const x = clamp((t - c.t0) * 60, 0, c._iz.length - 1), i = Math.min(Math.floor(x), c._iz.length - 2), u = x - i;
    const a = c._iz[Math.max(i, 0)], b = c._iz[Math.max(i, 0) + 1] || a;
    return { o: u < 0.5 ? a.o : b.o, hedef: vlerp(a.hedef, b.hedef, u), ham: vlerp(a.ham, b.ham, u) };
  }

  // Bir çekimin t anındaki kamerası
  function cekimKamera(c, t) {
    const u = c._egri(seg(t, c.t0, c.t1)), m = c._miktar, fov = lensFov(c.lens);
    // referans an: çerçeve ve açı bu andaki özneye göre kurulur (varsayılan çekimin ortası). Özne dönse de kamera savrulmaz.
    const bas = izAl(c, c.referans != null ? clamp(c.referans, c.t0, c.t1) : (c.t0 + c.t1) / 2), simdi = izAl(c, t);
    let konum, bak;
    if (c.konum) {   // açık konum: [x,y,z] ya da [[başta],[sonda]]
      konum = Array.isArray(c.konum[0]) ? vlerp(c.konum[0], c.konum[1], u) : c.konum;
      bak = c.bak ? (Array.isArray(c.bak[0]) ? vlerp(c.bak[0], c.bak[1], u) : c.bak) : simdi.hedef;
    } else {
      const B = BOYLAR[c.boy || 'orta'];
      const o = c.hareket === 'takip' ? { ...simdi.o, yon: bas.o.yon } : bas.o;
      const gorunen = (o.karakter ? B.k : B.n) * o.boy;
      let d = gorunen / (2 * Math.tan(rad(fov) / 2));
      let yatay = c._aci.yatay, dikey = c._aci.dikey;
      if (c.hareket === 'yaklas') d *= lerp(1 + m * 0.5, 1 - m * 0.5, u);
      if (c.hareket === 'uzaklas') d *= lerp(1 - m * 0.5, 1 + m * 0.5, u);
      if (c.hareket === 'yorunge-sag') yatay += lerp(-1, 1, u) * m * 60;
      if (c.hareket === 'yorunge-sol') yatay -= lerp(-1, 1, u) * m * 60;
      if (c.hareket === 'yuksel') dikey += lerp(-1, 1, u) * m * 30;
      if (c.hareket === 'alcal') dikey -= lerp(-1, 1, u) * m * 30;
      // hareketsiz çekimde özne kamera mesafesinin üçte birinden çok yer değiştiriyorsa kamera onu izler (özne kameranın içinden geçmesin)
      if (c._sapma === undefined) c._sapma = Math.max(0, ...c._iz.map(z => uzunluk(cikar(z.ham, bas.ham))));
      const izle = c.hareket === 'takip' || (!c.kilit && c._sapma > d * 0.35);
      const merkez = izle ? simdi.hedef : bas.hedef;
      const a = (c.dunyaAcisi ? 0 : o.yon) + rad(yatay), e = rad(clamp(dikey, -80, 89.5));
      const yonv = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
      konum = topla(merkez, carp(yonv, d));
      const sag = [Math.cos(a), 0, -Math.sin(a)];
      if (c.hareket === 'kaydir-sag' || c.hareket === 'kaydir-sol') {
        const k = (c.hareket === 'kaydir-sag' ? 1 : -1) * lerp(-1, 1, u) * m * d * 0.8;
        konum = topla(konum, carp(sag, k));
      }
      bak = c.kilit ? bas.hedef : simdi.hedef;   // varsayılan: operatör özneyi kadrajda tutar; kilit: true → sabit bakış
      if (c.hareket === 'kaydir-sag' || c.hareket === 'kaydir-sol') bak = topla(bak, carp(sag, (c.hareket === 'kaydir-sag' ? 1 : -1) * lerp(-1, 1, u) * m * d * 0.8 * 0.6));
      if (c.hareket === 'yukari-bak') bak = topla(bak, [0, lerp(-0.5, 0.5, u) * m * d, 0]);
      if (c.hareket === 'asagi-bak') bak = topla(bak, [0, lerp(0.5, -0.5, u) * m * d, 0]);
      // kadraj: özneyi üçte bir çizgisine koy (bakış noktasını yana kaydır)
      if (c.kadraj === 'sol' || c.kadraj === 'sag') {
        const ileri = cikar(bak, konum), uz = uzunluk(ileri) || 1;
        const gen = 2 * Math.tan(rad(fov) / 2) * uz * enBoy;
        const sagEk = [ileri[2] / uz * -1, 0, ileri[0] / uz];   // kameranın sağı (y ekseni etrafında)
        bak = topla(bak, carp(sagEk, (c.kadraj === 'sol' ? 1 : -1) * gen / 6));
      }
    }
    // zemin altına inme
    if (c.zeminY) konum[1] = Math.max(konum[1], c.zeminY(konum[0], konum[2]) + 0.15);
    // el kamerası: düşük frekanslı titreme (belirlenimci)
    if (c._el > 0) {
      const s = c._tohum, d = uzunluk(cikar(bak, konum));
      const k = c._el * (0.012 + 0.004 * d);
      konum = topla(konum, [fbm(t * 0.7, s) * k, fbm(t * 0.6, s + 1) * k * 0.6, fbm(t * 0.5, s + 2) * k * 0.5]);
      bak = topla(bak, [fbm(t * 0.9, s + 3) * k * 1.6, fbm(t * 0.8, s + 4) * k * 1.2, 0]);
    }
    const odak = uzunluk(cikar(c.ozne ? simdi.ham : bak, konum));
    return { konum, bak, fov, lens: c.lens, odak, rol: rad(c._aci.egik || 0), id: c.id, cekim: c };
  }

  const kamera = t => {
    t = clamp(t, 0, sure);
    let c = C[C.length - 1];
    for (const x of C) if (t >= x.t0 && t < x.t1) { c = x; break; }
    const k = cekimKamera(c, t);
    // geçiş: karart / beyaz (çekim başında ve bir önceki çekimin sonunda)
    let karartma = 0, renk = [0, 0, 0];
    const i = C.indexOf(c), sonraki = C[i + 1];
    const gs = x => (x && (x.gecis === 'karart' || x.gecis === 'beyaz')) ? (x.gecisSure || 0.45) : 0;
    if (i > 0 && gs(c)) { karartma = 1 - seg(t, c.t0, c.t0 + gs(c)); renk = c.gecis === 'beyaz' ? [1, 1, 1] : [0, 0, 0]; }
    if (sonraki && gs(sonraki)) { const v = seg(t, c.t1 - gs(sonraki), c.t1); if (v > karartma) { karartma = v; renk = sonraki.gecis === 'beyaz' ? [1, 1, 1] : [0, 0, 0]; } }
    if (i === 0 && C[0].acilis) karartma = Math.max(karartma, 1 - seg(t, 0, C[0].acilis));
    const kp = C[C.length - 1].kapanis;
    if (kp && c === C[C.length - 1]) karartma = Math.max(karartma, seg(t, sure - kp, sure));
    return { ...k, karartma, karartmaRenk: renk };
  };
  // 180° kuralı ve sıçrama uyarıları (yalnız bilgi)
  for (let i = 1; i < C.length; i++) {
    const a = C[i - 1], b = C[i];
    if (a.ozne && a.ozne === b.ozne && !a.konum && !b.konum && (b.gecis || 'kesme') === 'kesme') {
      const fark = Math.abs(((b._aci.yatay - a._aci.yatay + 540) % 360) - 180);
      if (fark > 150) uyarilar.push(`${a.id}→${b.id}: aynı özneye kesmede kamera ${fark.toFixed(0)}° yer değiştiriyor (180° kuralı)`);
      if (fark < 20 && (a.boy || 'orta') === (b.boy || 'orta') && Math.abs((a.lens || lens) - (b.lens || lens)) < 10)
        uyarilar.push(`${a.id}→${b.id}: aynı boy ve açıyla kesme (atlama kesmesi); boyu ya da açıyı değiştir`);
    }
  }
  kamera.cekimler = C.map(c => ({ id: c.id, t0: c.t0, t1: c.t1, gecis: c.gecis || 'kesme', ozne: typeof c.ozne === 'string' ? c.ozne : null, boy: c.boy || null, hareket: c.hareket || 'sabit', durak: !!c.durak, _aci: c._aci }));   // _aci: iç nesnenin kendisi (kamera engeli açıyı ayarlar)
  kamera.uyarilar = uyarilar;
  return kamera;
}
