// Film motoru · insan: gerçekçi iskeletli karakter (Quaternius CC0: Universal Base Characters + Animation Library).
// karakter.js ile aynı arayüz (grup, guncelle, adimlar, boy, bas, durumAl); karakter tanımında model: 'erkek' | 'kadin'.
// Hareketler gerçek animasyon kliplerinden gelir; klipler arası yumuşak geçilir. Zaman belirlenimci: her karede
// her klibin zamanı t'den hesaplanır (AnimationMixer yalnızca karıştırır, saat tutmaz).
import * as THREE from 'three';
import { clamp, lerp, ss, seg, rad, aciSar, aciLerp, basamak, hata } from './temel.js';
import { yolHareketi } from './fizik.js';
import { hazir } from './varlik.js';

const TABAN = '/ortak/varlik/insan/';
const KATALOG = TABAN + 'katalog.json';
const ANIM = [TABAN + 'anim_1.glb', TABAN + 'anim_2.glb'];
export const INSAN_SACLARI = { kisa: 'sac_simpleparted', uzun: 'sac_long', topuz: 'sac_buns', 'cok-kisa': 'sac_buzzed', kazinmis: 'sac_buzzedfemale', kel: null };
export const INSAN_GIYSILERI = { gunluk: 'peasant', koylu: 'peasant', gezgin: 'ranger', yok: null };
const SAC_RENK = { siyah: '#1d1714', kahve: '#4b3122', kumral: '#7b5638', sari: '#cfae6a', kizil: '#8e3d1d', gri: '#9b968f', beyaz: '#e2ded6' };
const TEN = { acik: ['acik', '#ffffff'], bugday: ['acik', '#efd6c2'], esmer: ['acik', '#d6b096'], koyu: ['koyu', '#ffffff'] };

// eylem → klip planı. dongu: döngü; giris: önce bir kez; tek: bir kez (dizi olabilir), sonra "sonra" döngüsü ya da son kare
// el: kol pozu (klibin üstüne, iskelet yönlendirmesiyle). yurur: klip zamanı katedilen mesafeden. oturur/yatar: yerleşim.
export const INSAN_EYLEMLERI = {
  dur: { dongu: 'Idle_Loop' }, don: { dongu: 'Idle_Loop' },
  konus: { dongu: 'Idle_Talking_Loop' },
  'kollar-bagla': { dongu: 'Idle_FoldArms_Loop' },
  telefon: { dongu: 'Idle_TalkingPhone_Loop' },
  hayir: { dongu: 'Idle_No_Loop' },
  evet: { tek: 'Yes', sonra: 'Idle_Loop' },
  yuru: { dongu: 'Walk_Loop', yurur: true },
  'yuru-resmi': { dongu: 'Walk_Formal_Loop', yurur: true },
  tasi: { dongu: 'Walk_Carry_Loop', yurur: true },
  kos: { dongu: 'Jog_Fwd_Loop', yurur: true },
  'hizli-kos': { dongu: 'Sprint_Loop', yurur: true },
  'comel-yuru': { dongu: 'Crouch_Fwd_Loop', yurur: true },
  yuz: { dongu: 'Swim_Fwd_Loop', yurur: true },
  otur: { giris: 'Sitting_Enter', dongu: 'Sitting_Idle_Loop', oturur: true },
  'otur-konus': { giris: 'Sitting_Enter', dongu: 'Sitting_Talking_Loop', oturur: true },
  kalk: { tek: 'Sitting_Exit', sonra: 'Idle_Loop', oturur: true, kalkar: true },
  yat: { sabit: ['LayToIdle', 0], yatar: true }, uyu: { sabit: ['LayToIdle', 0], yatar: true },
  'yataktan-kalk': { tek: 'LayToIdle', sonra: 'Idle_Loop', yatar: true, kalkar: true },
  ic: { tek: 'Consume', sonra: 'Idle_Loop', agiz: true },   // klip sol eli kaldırır; IK eli ağza götürür
  al: { tek: 'PickUp_Table', sonra: 'Idle_Loop' }, egil: { tek: 'PickUp_Table', sonra: 'Idle_Loop' },
  etkiles: { tek: 'Interact', sonra: 'Idle_Loop' },
  'sandik-ac': { tek: 'Chest_Open', sonra: 'Idle_Loop' },
  firlat: { tek: 'OverhandThrow', sonra: 'Idle_Loop' },
  tirman: { tek: 'ClimbUp_1m', sonra: 'Idle_Loop' },
  zipla: { tek: ['Jump_Start', 'Jump_Land'], sonra: 'Idle_Loop' },
  yumruk: { tek: 'Punch_Cross', sonra: 'Idle_Loop' },
  'darbe-al': { tek: 'Hit_Chest', sonra: 'Idle_Loop' },
  dus: { tek: 'Death01' },
  dans: { dongu: 'Dance_Loop' },
  tamir: { dongu: 'Fixing_Kneeling' },
  comel: { dongu: 'Crouch_Idle_Loop' },
  it: { dongu: 'Push_Loop' },
  sula: { dongu: 'Farm_Watering' }, ek: { dongu: 'Farm_PlantSeed' }, hasat: { dongu: 'Farm_Harvest' },
  'odun-kes': { dongu: 'TreeChopping_Loop' },
  fener: { dongu: 'Idle_Lantern_Loop' },
  'el-salla': { dongu: 'Idle_Loop', el: 'salla' },
  isaret: { dongu: 'Idle_Loop', el: 'isaret' },
  'el-uzat': { dongu: 'Idle_Loop', el: 'uzat' },
  'kollar-yukari': { dongu: 'Idle_Loop', el: 'yukari' }, gerin: { dongu: 'Idle_Loop', el: 'yukari' },
  alkis: { dongu: 'Idle_Loop', el: 'alkis' },
  sasir: { tek: 'Hit_Chest', sonra: 'Idle_Loop' },
};

// önceden yüklenecek dosyalar (index.js onYukle'ye verir)
export function insanDosyalari(karakterler) {
  const d = new Set();
  for (const o of karakterler || []) {
    if (!o.model) continue;
    const c = cinsAl(o);
    d.add(KATALOG); ANIM.forEach(a => d.add(a));
    d.add(`${TABAN}govde_${c.ad}.glb`);
    const ten = tenAl(o); if (ten[0] === 'acik') d.add(`${TABAN}ten_${c.ad}_acik.jpg`);
    const s = sacAl(o, c); if (s) d.add(`${TABAN}${s}.glb`);
    if (o.sakal) d.add(`${TABAN}sac_beard.glb`);
    const g = giysiAl(o); if (g) d.add(`${TABAN}kiyafet_${c.en}_${g}.glb`);
  }
  return [...d];
}
function cinsAl(o) {
  const m = String(o.model).toLowerCase();
  if (['erkek', 'adam', 'male'].includes(m)) return { ad: 'erkek', en: 'male' };
  if (['kadin', 'kadın', 'female'].includes(m)) return { ad: 'kadin', en: 'female' };
  hata(`karakter "${o.ad}": model "${o.model}" yok. Seçenekler: erkek, kadin`);
}
function sacAl(o, c) {
  const t = (o.sac && o.sac.tur) || (c.ad === 'kadin' ? 'uzun' : 'kisa');
  if (!(t in INSAN_SACLARI)) hata(`karakter "${o.ad}": saç "${t}" yok. Seçenekler: ${Object.keys(INSAN_SACLARI).join(', ')}`);
  return INSAN_SACLARI[t];
}
function giysiAl(o) {
  const t = (o.giysi && (typeof o.giysi === 'string' ? o.giysi : o.giysi.tur)) || 'gunluk';
  if (!(t in INSAN_GIYSILERI)) hata(`karakter "${o.ad}": giysi "${t}" yok. Seçenekler: ${Object.keys(INSAN_GIYSILERI).join(', ')}`);
  return INSAN_GIYSILERI[t];
}
function tenAl(o) {
  const t = o.ten || 'acik';
  if (TEN[t]) return TEN[t];
  if (/^#[0-9a-f]{6}$/i.test(t)) {   // eski karakterlerden kalan renk: aydınlığa göre en yakın ten
    const c = new THREE.Color(t), l = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
    return TEN[l > 0.62 ? 'acik' : l > 0.5 ? 'bugday' : l > 0.36 ? 'esmer' : 'koyu'];
  }
  hata(`karakter "${o.ad}": ten "${t}" yok. Seçenekler: ${Object.keys(TEN).join(', ')}`);
}

// ---------- paylaşılan önbellekler ----------
const KLIPLER = {};   // cins → ad → { klip (yalnız dönüşler + kalça konumu), sure, ilerleme }
// Mankenin kemik boyları ve dinlenme yönelimleri gövdeden biraz farklı (omurga, köprücük, boyun 5–17°):
// konum/ölçek izleri atılır; dönüşler dinlenme farkıyla taşınır: q' = q · dinlenme_manken⁻¹ · dinlenme_gövde
function klipler(cins, govdeKemik) {
  if (KLIPLER[cins]) return KLIPLER[cins];
  const kat = hazir(KATALOG).klipler, K = {};
  const qa = new THREE.Quaternion(), qd = new THREE.Quaternion();
  for (const u of ANIM) {
    const mk = kemikHaritasi(hazir(u).scene);
    for (const k of hazir(u).animations) {
      const izler = [];
      for (const tr of k.tracks) {
        if (tr.name === 'pelvis.position') { izler.push(tr); continue; }
        if (!tr.name.endsWith('.quaternion')) continue;
        const ad = tr.name.slice(0, -11), a = mk[ad], g = govdeKemik[ad];
        if (!a || !g) { izler.push(tr); continue; }
        qd.copy(a.quaternion).invert().multiply(g.quaternion);   // dinlenme_manken⁻¹ · dinlenme_gövde
        const v = tr.values.slice();
        for (let i = 0; i < v.length; i += 4) { qa.fromArray(v, i).multiply(qd).normalize(); qa.toArray(v, i); }
        izler.push(new THREE.QuaternionKeyframeTrack(tr.name, tr.times, v));
      }
      K[k.name] = { klip: new THREE.AnimationClip(k.name, k.duration, izler), sure: k.duration, ilerleme: (kat[k.name] && kat[k.name].ilerleme) || 0 };
    }
  }
  return (KLIPLER[cins] = K);
}
const gizliOnb = new Map();      // "cins/giysi" → gövde üçgen indeksi (giysi altında kalanlar atılmış)
const griOnb = new Map();        // saç dokusu → gri tonlu kopya

function kemikHaritasi(kok) { const m = {}; kok.traverse(o => { if (o.isBone) m[o.name] = o; }); return m; }

// glTF sahnesini kopyala (iskelet dahil): SkeletonUtils.clone yerine küçük, bağımlılıksız sürüm
function sahneKopyala(kaynak) {
  const kopya = kaynak.clone(true);
  const kk = kemikHaritasi(kopya);
  const ks = []; kaynak.traverse(o => { if (o.isSkinnedMesh) ks.push(o); });
  const kd = []; kopya.traverse(o => { if (o.isSkinnedMesh) kd.push(o); });
  ks.forEach((m, i) => {
    const d = kd[i];
    d.bind(new THREE.Skeleton(m.skeleton.bones.map(b => kk[b.name]), m.skeleton.boneInverses), m.bindMatrix);
  });
  return kopya;
}

// parça (saç, kıyafet) iskeletini gövde kemiklerine bağla; parça kendi kemik terslerini korur → gövde oranlarına uyar
function parcaBagla(parcaSahne, govdeKemik, hedefGrup) {
  parcaSahne.updateMatrixWorld(true);
  const meshler = []; parcaSahne.traverse(o => { if (o.isSkinnedMesh) meshler.push(o); });
  for (const m of meshler) {
    const yeni = new THREE.SkinnedMesh(m.geometry, m.material);
    yeni.name = m.name;
    m.matrixWorld.decompose(yeni.position, yeni.quaternion, yeni.scale);
    hedefGrup.add(yeni);
    yeni.updateMatrixWorld(true);
    yeni.bind(new THREE.Skeleton(m.skeleton.bones.map(b => govdeKemik[b.name] || hata(`insan: kemik "${b.name}" gövdede yok`)), m.skeleton.boneInverses), m.bindMatrix);
    yeni.castShadow = true; yeni.receiveShadow = true; yeni.frustumCulled = false;
    meshler[meshler.indexOf(m)] = yeni;
  }
  return meshler;
}

// gövde üçgenlerinden kıyafetin altında kalanları at (dinlenme pozunda, deri kumaşın içinden görünmesin)
function govdeGizle(govde, giysiler) {
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const H = 0.04, izgara = new Map(), anahtar = (x, y, z) => `${Math.floor(x / H)},${Math.floor(y / H)},${Math.floor(z / H)}`;
  for (const m of giysiler) {
    const p = m.geometry.attributes.position, nr = m.geometry.attributes.normal;
    nm.getNormalMatrix(m.matrixWorld);
    const mt = m.geometry.morphAttributes.position || [], etki = m.morphTargetInfluences || [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      for (let j = 0; j < mt.length; j++) if (etki[j]) { v.x += mt[j].getX(i) * etki[j]; v.y += mt[j].getY(i) * etki[j]; v.z += mt[j].getZ(i) * etki[j]; }
      m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld);
      n.fromBufferAttribute(nr, i).applyMatrix3(nm).normalize();
      const k = anahtar(v.x, v.y, v.z); let l = izgara.get(k); if (!l) izgara.set(k, l = []);
      l.push(v.x, v.y, v.z, n.x, n.y, n.z);
    }
  }
  const gp = govde.geometry.attributes.position, gizli = new Uint8Array(gp.count);
  for (let i = 0; i < gp.count; i++) {
    v.fromBufferAttribute(gp, i); govde.applyBoneTransform(i, v); v.applyMatrix4(govde.matrixWorld);
    const cx = Math.floor(v.x / H), cy = Math.floor(v.y / H), cz = Math.floor(v.z / H);
    let enIyi = 1e9, ic = false;
    for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) for (let c = -2; c <= 2; c++) {
      const l = izgara.get(`${cx + a},${cy + b},${cz + c}`); if (!l) continue;
      for (let j = 0; j < l.length; j += 6) {
        const dx = v.x - l[j], dy = v.y - l[j + 1], dz = v.z - l[j + 2];
        if (Math.abs(dy) > 0.03) continue;
        const d = dx * dx + dz * dz; if (d > 0.07 * 0.07 || d >= enIyi) continue;
        // içte kalan deri ya da kumaştan dışarı taşan (3,5 cm'ye kadar) deri gizlenir
        enIyi = d; ic = dx * l[j + 3] + dy * l[j + 4] + dz * l[j + 5] < 0.004 || d < 0.035 * 0.035;
      }
    }
    gizli[i] = ic ? 1 : 0;
  }
  const idx = govde.geometry.index, yeni = [];
  for (let t = 0; t < idx.count; t += 3) {
    const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
    if (gizli[a] + gizli[b] + gizli[c] < 2) yeni.push(a, b, c);
  }
  return yeni;
}

function griDoku(t) {
  if (griOnb.has(t)) return griOnb.get(t);
  const im = t.image, w = im.width, h = im.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, w, h), p = d.data;
  let top = 0, say = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 20) { top += 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; say++; }
  const ort = Math.max(1, top / Math.max(1, say));
  for (let i = 0; i < p.length; i += 4) { const l = clamp((0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / ort * 128, 0, 255); p[i] = p[i + 1] = p[i + 2] = l; }
  x.putImageData(d, 0, 0);
  const g = new THREE.CanvasTexture(c); g.flipY = t.flipY; g.colorSpace = THREE.SRGBColorSpace; g.wrapS = t.wrapS; g.wrapT = t.wrapT;
  griOnb.set(t, g); return g;
}

export function insanYap(o, b) {
  const C = cinsAl(o);
  const kok = new THREE.Group(); kok.name = o.ad;
  const govdeS = sahneKopyala(hazir(`${TABAN}govde_${C.ad}.glb`).scene);
  kok.add(govdeS);
  const kemik = kemikHaritasi(govdeS);
  const K = klipler(C.ad, kemikHaritasi(hazir(`${TABAN}govde_${C.ad}.glb`).scene));   // dinlenme pozu: paylaşılan kaynaktan
  // klipler mankenin kalça yüksekliğiyle kaydedilmiş: gövdeninkine ölçekle (ayak zemine otursun)
  const pelvisOran = kemik.pelvis.position.length() / kemikHaritasi(hazir(ANIM[0]).scene).pelvis.position.length();
  const govdeMeshler = []; govdeS.traverse(m => { if (m.isSkinnedMesh) { govdeMeshler.push(m); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; } });
  const govde = govdeMeshler.find(m => /superhero/i.test(m.material.name)) || govdeMeshler[govdeMeshler.length - 1];
  govdeS.updateMatrixWorld(true);

  // ten
  const ten = tenAl(o);
  govde.material = govde.material.clone();
  if (ten[0] === 'acik') { const t = hazir(`${TABAN}ten_${C.ad}_acik.jpg`).clone(); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; govde.material.map = t; }
  govde.material.color.set(ten[1]);

  // saç, sakal
  const sacRenk = new THREE.Color(SAC_RENK[(o.sac && o.sac.renk) || ''] || (o.sac && o.sac.renk) || (o.yas === 'yasli' ? SAC_RENK.gri : SAC_RENK.kahve));
  const sacMeshler = [];
  const sacDosya = sacAl(o, C);
  for (const dosya of [sacDosya, o.sakal ? 'sac_beard' : null]) {
    if (!dosya) continue;
    const ms = parcaBagla(hazir(`${TABAN}${dosya}.glb`).scene, kemik, govdeS);
    for (const m of ms) { m.material = m.material.clone(); if (m.material.map) m.material.map = griDoku(m.material.map); m.material.color.copy(sacRenk).multiplyScalar(1.6); sacMeshler.push(m); }
  }
  // kaşlar saç rengini alır
  for (const m of govdeMeshler) if (m !== govde && /hair/i.test(m.material.name)) { m.material = m.material.clone(); if (m.material.map) m.material.map = griDoku(m.material.map); m.material.color.copy(sacRenk).multiplyScalar(1.4); }

  // kıyafet + altında kalan gövdeyi gizle
  const gTur = giysiAl(o);
  if (gTur) {
    const giysiler = parcaBagla(hazir(`${TABAN}kiyafet_${C.en}_${gTur}.glb`).scene, kemik, govdeS);
    // "Size" şekil anahtarı kıyafeti kaslı (Superhero) gövdeye göre genişletir
    for (const m of giysiler) if (m.morphTargetDictionary && 'Size' in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary.Size] = o.giysi?.bol ?? 1;
    if (o.giysi && o.giysi.renk) for (const m of giysiler) { m.material = m.material.clone(); m.material.color.set(o.giysi.renk); }
    const an = `${C.ad}/${gTur}`;
    if (!gizliOnb.has(an)) { govdeS.updateMatrixWorld(true); gizliOnb.set(an, govdeGizle(govde, giysiler)); }
    govde.geometry = govde.geometry.clone(); govde.geometry.setIndex(gizliOnb.get(an));
  }

  // boy: dinlenme pozunda baş kemiği + kafa payı
  govdeS.updateMatrixWorld(true);
  const basY0 = kemik.Head.getWorldPosition(new THREE.Vector3()).y;
  const dogalBoy = basY0 + 0.19;
  const olcek = o.boy ? o.boy / dogalBoy : (o.yas === 'cocuk' ? 0.72 : o.yas === 'genc' ? 0.93 : 1);
  govdeS.scale.setScalar(olcek);
  const BOY = dogalBoy * olcek;

  // ---------- klip eylemleri (her klip iki yuvada: şimdiki ve önceki eylem aynı klibi farklı zamanda oynatabilir) ----------
  const mixer = new THREE.AnimationMixer(govdeS);
  const yuvalar = new Map();   // klip adı → [action, action]
  const yuva = ad => {
    if (!yuvalar.has(ad)) {
      const k = K[ad] || hata(`insan: klip "${ad}" yok`);
      const a1 = mixer.clipAction(k.klip), a2 = mixer.clipAction(k.klip.clone());
      for (const a of [a1, a2]) { a.play(); a.enabled = false; a.setEffectiveWeight(0); }
      yuvalar.set(ad, [a1, a2]);
    }
    return yuvalar.get(ad);
  };

  // ---------- zaman çizelgesi ----------
  const eylemler = [...(o.eylemler || [{ t: [0, 1e9], ad: 'dur' }])].map((e, i) => {
    const P = INSAN_EYLEMLERI[e.ad] || hata(`karakter "${o.ad}": bilinmeyen eylem "${e.ad}". Seçenekler: ${Object.keys(INSAN_EYLEMLERI).join(', ')}`);
    if (!Array.isArray(e.t)) hata(`karakter "${o.ad}" eylem ${i + 1} (${e.ad}): t: [baş, son] gerekli`);
    if ((P.oturur && !P.kalkar) && !e.yer && e.yukseklik === undefined) hata(`karakter "${o.ad}" eylem ${e.ad}: yer: "<oturulacak nesnenin adı>" gerekli`);
    for (const ad of [P.dongu, P.giris, P.sonra, ...(Array.isArray(P.tek) ? P.tek : [P.tek]), P.sabit && P.sabit[0]]) if (ad) yuva(ad);
    return { ...e, P, t0: e.t[0], t1: e.t[1] };
  }).sort((a, c) => a.t0 - c.t0);
  eylemler.forEach((e, i) => { if (i > 0 && eylemler[i - 1].t1 > e.t0 + 1e-6) { /* çakışma: sonraki başlar */ } });

  // konum: yürüyüş yolları (karakter.js ile aynı mantık)
  const parcalar = [];
  let simdiP = [o.konum?.[0] || 0, o.konum?.[2] ?? o.konum?.[1] ?? 0];
  for (const e of eylemler) {
    if (e.P.yurur && e.yol) {
      const yol = e.yol.map(p => [p[0], p[p.length === 3 ? 2 : 1]]);
      if (Math.hypot(yol[0][0] - simdiP[0], yol[0][1] - simdiP[1]) > 0.05) yol.unshift([...simdiP]);
      const f = yolHareketi(yol, e.t0, e.t1, { hizlanma: e.hizlanma ?? 0.18 });
      parcalar.push({ e, f }); e._f = f;
      const son = f(e.t1); simdiP = [son.x, son.z];
    }
    if (e.yon !== undefined) e._yon = rad(e.yon);
  }
  const konumAl = t => {
    let p = [o.konum?.[0] || 0, o.konum?.[2] ?? o.konum?.[1] ?? 0], yon = rad(o.yon || 0), hiz = 0, mesafe = 0;
    for (const e of eylemler) {
      if (e.t0 > t) break;
      const pr = parcalar.find(x => x.e === e);
      if (pr) { const s = pr.f(Math.min(t, e.t1)); p = [s.x, s.z]; yon = s.yon; if (t < e.t1) { hiz = s.hiz; mesafe = s.mesafe; } }
      if (e.ad === 'don' && e._yon !== undefined) yon = aciLerp(yon, e._yon, ss(seg(t, e.t0, e.t1)));
      else if (e._yon !== undefined && !pr) yon = aciLerp(yon, e._yon, ss(seg(t, e.t0, e.t0 + 0.5)));
    }
    return { p, yon, hiz, mesafe };
  };
  // adım sesleri: döngü ilerlemesinin yarısında bir
  const adimlar = [];
  for (const { e, f } of parcalar) {
    const k = K[e.P.dongu]; if (!k.ilerleme || e.ad === 'yuz') continue;
    const yarim = k.ilerleme * olcek / 2;
    for (let d = yarim * 0.5; d < f.uzunluk; d += yarim) {
      let a = e.t0, z = e.t1; for (let j = 0; j < 30; j++) { const m = (a + z) / 2; if (f(m).mesafe < d) a = m; else z = m; }
      const s = f(a); adimlar.push({ t: a, x: s.x, z: s.z, kos: /kos/.test(e.ad) });
    }
  }

  // ---------- yerleşim (oturma/yatma): pozdaki kalça konumu ölçülür, kalça oturağın üstüne gelir ----------
  const kalcaOnb = {};
  const kalcaOlc = (klip, zaman) => {
    const an = klip + '@' + zaman; if (kalcaOnb[an]) return kalcaOnb[an];
    for (const [a1, a2] of yuvalar.values()) { a1.enabled = a2.enabled = false; a1.setEffectiveWeight(0); a2.setEffectiveWeight(0); }
    const [a] = yuva(klip); a.enabled = true; a.setEffectiveWeight(1); a.time = zaman; mixer.update(0);
    kemik.pelvis.position.multiplyScalar(pelvisOran);
    kok.position.set(0, 0, 0); kok.rotation.set(0, 0, 0); kok.updateMatrixWorld(true);
    const p = kemik.pelvis.getWorldPosition(new THREE.Vector3()), h = kemik.Head.getWorldPosition(new THREE.Vector3());
    a.enabled = false; a.setEffectiveWeight(0);
    return (kalcaOnb[an] = { p, h });
  };
  const yerAl = ad => (b.yerBul ? b.yerBul(ad) : null);
  function yerlesim(e) {
    if (!(e.P.oturur || e.P.yatar)) return null;
    if (e.P.kalkar) { const onceki = eylemler[eylemler.indexOf(e) - 1]; return onceki ? yerlesim(onceki) : null; }
    const y = e.yer ? (yerAl(e.yer) || hata(`karakter "${o.ad}" eylem "${e.ad}": yer "${e.yer}" bulunamadı`)) : { x: simdiP[0], z: simdiP[1], yon: rad(o.yon || 0), ust: e.yukseklik ?? 0.45 };
    if (e.P.oturur) {
      const k = kalcaOlc(e.P.dongu, 0), ust = e.yukseklik ?? y.ust ?? 0.45;
      const c = Math.cos(y.yon), s = Math.sin(y.yon), ox = k.p.x * c + k.p.z * s, oz = -k.p.x * s + k.p.z * c;
      const ileri = e.ileri ?? 0.05;   // kalça oturağın merkezinden biraz önde
      return { p: [y.x - ox + s * ileri, y.z - oz + c * ileri], yon: y.yon, yY: ust + 0.09 - k.p.y };
    }
    // yatma: baş yastık yönüne (yatağın yerel −z'si), kalça yatağın ortasından biraz ayak yönünde
    const k = kalcaOlc('LayToIdle', 0);
    const yonPoz = Math.atan2(k.h.x - k.p.x, k.h.z - k.p.z);    // pozda kalçadan başa yön
    const yonHedef = y.yon + Math.PI;                             // yatağın baş ucu: yerel −z
    const yon = aciSar(yonHedef - yonPoz);
    const c = Math.cos(yon), s = Math.sin(yon), px = k.p.x * c + k.p.z * s, pz = -k.p.x * s + k.p.z * c;
    const fx = Math.sin(y.yon), fz = Math.cos(y.yon), kay = 0.15;
    return { p: [y.x - px + fx * kay, y.z - pz + fz * kay], yon, yY: (y.ust ?? 0.5) + 0.11 - k.p.y };
  }

  // eylemin o andaki klip(ler)i: [{ klip, zaman, w }]
  function eylemKlip(e, t, k, onceki) {
    const P = e.P, u = Math.max(0, t - e.t0);
    if (P.sabit) return [{ klip: P.sabit[0], zaman: P.sabit[1] }];
    if (P.yurur) {
      const kl = K[P.dongu];
      const z = kl.ilerleme && e._f ? (e._f(Math.min(t, e.t1)).mesafe / (kl.ilerleme * olcek)) * kl.sure : u;
      return [{ klip: P.dongu, zaman: ((z % kl.sure) + kl.sure) % kl.sure }];
    }
    if (P.giris && !(onceki && onceki.P.dongu === P.dongu) && !(onceki && onceki.P.oturur && P.oturur && !onceki.P.kalkar)) {
      const g = K[P.giris].sure;
      if (u < g) return [{ klip: P.giris, zaman: u }];
      return [{ klip: P.dongu, zaman: (u - g) % K[P.dongu].sure }];
    }
    if (P.tek) {
      const dizi = Array.isArray(P.tek) ? P.tek : [P.tek];
      let kalan = u;
      for (const ad of dizi) { const s = K[ad].sure; if (kalan < s) return [{ klip: ad, zaman: kalan }]; kalan -= s; }
      const son = dizi[dizi.length - 1];
      if (!P.sonra) return [{ klip: son, zaman: K[son].sure - 1e-3 }];
      const w = ss(clamp(kalan / 0.35));
      return [{ klip: son, zaman: K[son].sure - 1e-3, w: 1 - w }, { klip: P.sonra, zaman: kalan % K[P.sonra].sure, w }];
    }
    return [{ klip: P.dongu, zaman: u % K[P.dongu].sure }];
  }

  // ---------- kemik yönlendirme (kol pozları, bakış): eksen bilmeden, kemiği hedef yöne çevirir ----------
  const _a = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qe = new THREE.Quaternion();
  function yonlendir(km, cocuk, hedefYerel, w) {
    if (w <= 0.001) return;
    km.updateWorldMatrix(true, true);
    km.getWorldPosition(_a); cocuk.getWorldPosition(_c); _c.sub(_a).normalize();
    _d.copy(hedefYerel).normalize().applyQuaternion(kok.quaternion);
    _q.setFromUnitVectors(_c, _d);
    km.getWorldQuaternion(_qb); km.parent.getWorldQuaternion(_qp);
    _qe.copy(_q).multiply(_qb); _qe.premultiply(_qp.invert());
    km.quaternion.slerp(_qe, w);
    km.updateWorldMatrix(false, true);
  }
  function dunyaDondur(km, eksen, aci) {
    if (Math.abs(aci) < 1e-4) return;
    km.getWorldQuaternion(_qb); km.parent.getWorldQuaternion(_qp);
    _q.setFromAxisAngle(eksen, aci);
    _qe.copy(_q).multiply(_qb); _qe.premultiply(_qp.invert());
    km.quaternion.copy(_qe); km.updateWorldMatrix(false, true);
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // iki kemikli IK (dünya uzayı): omuz–dirsek–el zinciri; el hedefe, dirsek mevcut yönünde (doğal bükülme) kalır
  const _e = new THREE.Vector3(), _t = new THREE.Vector3(), _p = new THREE.Vector3(), _u = new THREE.Vector3();
  function dunyaYonlendir(km, cocuk, hedefDunya, w) {
    km.updateWorldMatrix(true, true);
    km.getWorldPosition(_a); cocuk.getWorldPosition(_c); _c.sub(_a).normalize();
    _d.copy(hedefDunya).sub(_a).normalize();
    _q.setFromUnitVectors(_c, _d);
    km.getWorldQuaternion(_qb); km.parent.getWorldQuaternion(_qp);
    _qe.copy(_q).multiply(_qb); _qe.premultiply(_qp.invert());
    km.quaternion.slerp(_qe, w); km.updateWorldMatrix(false, true);
  }
  function elIK(y, hedef, w) {
    if (w <= 0.001) return;
    const ust = kemik['upperarm_' + y], alt = kemik['lowerarm_' + y], el = kemik['hand_' + y];
    ust.updateWorldMatrix(true, true);
    const A = ust.getWorldPosition(new THREE.Vector3()), B = alt.getWorldPosition(new THREE.Vector3()), C = el.getWorldPosition(new THREE.Vector3());
    const L1 = A.distanceTo(B), L2 = B.distanceTo(C);
    _t.copy(hedef).sub(A); const d = clamp(_t.length(), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3); _t.normalize();
    _p.copy(B).sub(A); _p.addScaledVector(_t, -_p.dot(_t));          // dirseğin bükülme yönü (mevcut)
    if (_p.lengthSq() < 1e-6) _p.set(0, -1, 0).addScaledVector(_t, -_t.y);
    _p.normalize();
    const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    _e.copy(A).addScaledVector(_t, L1 * cosA).addScaledVector(_p, L1 * sinA);   // istenen dirsek
    _u.copy(A).addScaledVector(_t, d);                                          // ulaşılabilir hedef
    dunyaYonlendir(ust, alt, _e, w);
    dunyaYonlendir(alt, el, _u.clone(), w);
  }
  function kolPozu(tur, g, u) {
    // karakter uzayı: +z ileri, +y yukarı, sağ kol −x tarafında
    if (tur === 'salla') {
      yonlendir(kemik.upperarm_r, kemik.lowerarm_r, V(-0.75, 0.62, 0.15), g);
      const s = Math.sin(u * 9) * 0.45;
      yonlendir(kemik.lowerarm_r, kemik.hand_r, V(-0.15 + s, 1, 0.2), g);
    } else if (tur === 'isaret') {
      yonlendir(kemik.upperarm_r, kemik.lowerarm_r, V(-0.25, 0.12, 1), g);
      yonlendir(kemik.lowerarm_r, kemik.hand_r, V(-0.15, 0.15, 1), g);
    } else if (tur === 'uzat') {
      for (const [y, x] of [['r', -1], ['l', 1]]) {
        yonlendir(kemik['upperarm_' + y], kemik['lowerarm_' + y], V(x * 0.25, -0.25, 1), g);
        yonlendir(kemik['lowerarm_' + y], kemik['hand_' + y], V(x * 0.1, -0.05, 1), g);
      }
    } else if (tur === 'yukari') {
      for (const [y, x] of [['r', -1], ['l', 1]]) {
        yonlendir(kemik['upperarm_' + y], kemik['lowerarm_' + y], V(x * 0.35, 1, 0.08), g);
        yonlendir(kemik['lowerarm_' + y], kemik['hand_' + y], V(x * 0.15, 1, 0.05), g);
      }
    } else if (tur === 'alkis') {
      const a = 0.25 + 0.22 * Math.sin(u * 16);
      for (const [y, x] of [['r', -1], ['l', 1]]) {
        yonlendir(kemik['upperarm_' + y], kemik['lowerarm_' + y], V(x * 0.35, -0.55, 0.75), g);
        yonlendir(kemik['lowerarm_' + y], kemik['hand_' + y], V(-x * a, 0.25, 0.9), g);
      }
    }
  }

  const bakisAl = basamak(o.bakis, null);
  const YUKARI = new THREE.Vector3(0, 1, 0), _sag = new THREE.Vector3(), _hp = new THREE.Vector3();

  function guncelle(t, ortam = {}) {
    let i = -1; for (let j = 0; j < eylemler.length; j++) if (t >= eylemler[j].t0) i = j;
    const k = konumAl(t);
    let kokP = [k.p[0], k.p[1]], kokYon = k.yon, kokY = 0;
    const agirlik = [];   // [klip, zaman, w, yuvaNo]
    if (i < 0) agirlik.push(['Idle_Loop', t % K.Idle_Loop.sure, 1, 0]);
    else {
      const e = eylemler[i], onceki = eylemler[i - 1];
      const gecis = e.gecis ?? (e.P.yatar || (onceki && onceki.P.yatar) ? 0.8 : 0.35);
      const w = i > 0 ? ss(seg(t, e.t0, e.t0 + gecis)) : 1;
      for (const c of eylemKlip(e, t, k, onceki)) agirlik.push([c.klip, c.zaman, (c.w ?? 1) * w, 0]);
      const yl = yerlesim(e);
      if (yl) { kokP = yl.p; kokYon = yl.yon; kokY = yl.yY; }
      // oturma girişi: kalça oturağa iner (yükseklik farkı giriş boyunca)
      if (yl && e.P.oturur && !e.P.kalkar && e.P.giris && !(onceki && onceki.P.oturur && !onceki.P.kalkar)) {
        const f = ss(clamp((t - e.t0) / K[e.P.giris].sure)); kokY *= f;
      }
      if (yl && e.P.kalkar) { const f = ss(clamp((t - e.t0) / K[Array.isArray(e.P.tek) ? e.P.tek[0] : e.P.tek].sure)); kokY *= 1 - f; }
      if (w < 1 && onceki) {
        const tOnc = Math.min(t, onceki.t1 + gecis);
        for (const c of eylemKlip(onceki, tOnc, konumAl(tOnc), eylemler[i - 2])) agirlik.push([c.klip, c.zaman, (c.w ?? 1) * (1 - w), 1]);
        const y2 = yerlesim(onceki);
        const p2 = y2 ? y2.p : k.p, yon2 = y2 ? y2.yon : k.yon, yy2 = y2 && !onceki.P.kalkar ? y2.yY : 0;
        kokP = [lerp(p2[0], kokP[0], w), lerp(p2[1], kokP[1], w)]; kokYon = aciLerp(yon2, kokYon, w); kokY = lerp(yy2, kokY, w);
      }
    }
    // klip ağırlıkları
    for (const [a1, a2] of yuvalar.values()) { a1.enabled = a2.enabled = false; a1.setEffectiveWeight(0); a2.setEffectiveWeight(0); }
    const kullanilan = new Map();
    for (const [ad, zaman, w] of agirlik) {
      if (w <= 0.0005) continue;
      const n = kullanilan.get(ad) || 0; kullanilan.set(ad, n + 1);
      const a = yuva(ad)[Math.min(n, 1)];
      a.enabled = true; a.setEffectiveWeight(w); a.time = zaman;
    }
    mixer.update(0);
    kemik.pelvis.position.multiplyScalar(pelvisOran);
    const zemin = b.zeminY ? b.zeminY(kokP[0], kokP[1]) : 0;
    kok.position.set(kokP[0], zemin + kokY, kokP[1]);
    kok.rotation.set(0, kokYon, 0);
    kok.updateMatrixWorld(true);
    // kol pozu (klibin üstüne)
    if (i >= 0) {
      const e = eylemler[i], onceki = eylemler[i - 1];
      if (e.P.el) kolPozu(e.P.el, ss(seg(t, e.t0, e.t0 + 0.35)) * (1 - ss(seg(t, e.t1 - 0.3, e.t1))), t - e.t0);
      else if (onceki && onceki.P.el && t < e.t0 + 0.35) kolPozu(onceki.P.el, 1 - ss(seg(t, e.t0, e.t0 + 0.35)), t - onceki.t0);
      if (e.P.agiz) {   // içme: elin avucu ağza (baş kemiğinin 9 cm önü, 3 cm altı); klibin ortasında tam
        const u = t - e.t0, w = ss(seg(u, 0.1, 0.45)) * (1 - ss(seg(u, 0.85, 1.25)));
        if (w > 0) {
          const y = (e.el || 'sol') === 'sag' ? 'r' : 'l';
          kemik.Head.getWorldPosition(_hp);
          const ag = _hp.clone().add(new THREE.Vector3(Math.sin(kokYon) * 0.12, -0.02, Math.cos(kokYon) * 0.12));
          // hedef el kemiği değil avuç: avuç ile el kemiği arasındaki farkı düş
          const av = kemik['hand_' + y].getWorldPosition(new THREE.Vector3()).lerp(kemik['middle_01_' + y].getWorldPosition(new THREE.Vector3()), 0.55);
          ag.sub(av.sub(kemik['hand_' + y].getWorldPosition(new THREE.Vector3())));
          elIK(y, ag, w);
        }
      }
    }
    // bakış: boyun %40, baş %60
    const hedef = bakisAl(t);
    if (hedef && i >= 0 && !eylemler[i].P.yatar) {
      let hp = null;
      if (hedef === 'kamera') hp = ortam.kamera ? [ortam.kamera.x, ortam.kamera.y, ortam.kamera.z] : null;
      else if (Array.isArray(hedef)) hp = hedef;
      else if (b.konumBul) hp = b.konumBul(hedef, t);
      if (hp) {
        kemik.Head.getWorldPosition(_hp);
        const dx = hp[0] - _hp.x, dy = hp[1] - _hp.y, dz = hp[2] - _hp.z;
        const yaw = clamp(aciSar(Math.atan2(dx, dz) - kokYon), -1.1, 1.1);
        const pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.5, 0.45);
        _sag.set(Math.cos(kokYon + yaw), 0, -Math.sin(kokYon + yaw));
        dunyaDondur(kemik.neck_01, YUKARI, yaw * 0.4); dunyaDondur(kemik.Head, YUKARI, yaw * 0.6);
        dunyaDondur(kemik.neck_01, _sag, -pitch * 0.35); dunyaDondur(kemik.Head, _sag, -pitch * 0.65);
      }
    }
  }

  const bp = new THREE.Vector3(), mp = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  return {
    grup: kok, guncelle, adimlar, boy: BOY, karakter: true, insan: true, bas: kemik.Head,
    // elde tutma noktası (dünya): avuç ortası
    elKonum(el = 'sol') {
      const y = el === 'sol' ? 'l' : 'r';
      kemik['hand_' + y].getWorldPosition(e1); kemik['middle_01_' + y].getWorldPosition(e2);
      return e1.lerp(e2, 0.55).clone();
    },
    durumAl(t) {
      guncelle(t, {});
      kok.updateMatrixWorld(true);
      kemik.Head.getWorldPosition(bp); kemik.pelvis.getWorldPosition(mp);
      const yatik = bp.y - mp.y < BOY * 0.15;
      const merkez = yatik ? [(bp.x + mp.x) / 2, (bp.y + mp.y) / 2, (bp.z + mp.z) / 2] : [kok.position.x, (kok.position.y + bp.y + 0.12) / 2, kok.position.z];
      const boy = yatik ? BOY * 0.8 : Math.max(0.5, bp.y + 0.12 - kok.position.y);
      return { merkez, boy, yon: kok.rotation.y, karakter: true, yatik, bas: [bp.x, bp.y + 0.05, bp.z], taban: [kok.position.x, kok.position.y, kok.position.z] };
    },
  };
}
