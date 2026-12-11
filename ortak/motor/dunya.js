// Film motoru · dünya: ışık hazırları (saat/hava), gökyüzü, sis, zemin, su, hava olayları (yağmur, kar, toz, ateş böceği).
// Hepsi t'nin saf fonksiyonudur: render(t) yalnızca değerleri yeniden hesaplar, nesne yaratmaz.
import * as THREE from 'three';
import { clamp, lerp, mulberry, gurultu2, rad, hata, seg } from './temel.js';

// ---------- Işık hazırları ----------
// gok: üst/ufuk/alt renkleri; gunes/ay: [azimut°, yükseklik°] (azimut 0 = kameranın arkasından, 180 = karşıdan; + saat yönü tersine sağdan)
export const ISIK_HAZIRLARI = {
  gunduz: { ust: '#3f86d6', ufuk: '#cfe3f3', alt: '#7d7a6c', gunes: [35, 55], gunesRenk: '#fff4e2', gunesGuc: 3.2, ay: null, hemiUst: '#bcd6ff', hemiAlt: '#6e6650', hemiGuc: 1.1, sis: '#cbdff0', sisYog: 0.006, yildiz: 0, pozlama: 1.0, pencere: 0, bulut: 0.25, ic: false },
  sabah: { ust: '#6f9fd8', ufuk: '#f4d9b8', alt: '#7a7062', gunes: [-70, 16], gunesRenk: '#ffd8a8', gunesGuc: 2.4, ay: null, hemiUst: '#c7d6f0', hemiAlt: '#6a5e4c', hemiGuc: 0.8, sis: '#e7d6c2', sisYog: 0.012, yildiz: 0, pozlama: 1.0, pencere: 0, bulut: 0.2, ic: false },
  'altin-saat': { ust: '#5577b0', ufuk: '#ffc185', alt: '#5a4a3c', gunes: [125, 11], gunesRenk: '#ffad62', gunesGuc: 2.8, ay: null, hemiUst: '#9fb2d8', hemiAlt: '#5a4430', hemiGuc: 0.6, sis: '#f0be92', sisYog: 0.007, yildiz: 0, pozlama: 1.0, pencere: 0.2, bulut: 0.3, ic: false },
  'gun-batimi': { ust: '#2b3b72', ufuk: '#ff8457', alt: '#3a2a2c', gunes: [168, 2.5], gunesRenk: '#ff7440', gunesGuc: 1.9, ay: null, hemiUst: '#6c6ca8', hemiAlt: '#3b2a30', hemiGuc: 0.5, sis: '#d4846e', sisYog: 0.016, yildiz: 0.05, pozlama: 1.05, pencere: 0.6, bulut: 0.35, ic: false },
  'mavi-saat': { ust: '#0f1d3f', ufuk: '#4d6ca3', alt: '#141822', gunes: null, ay: [40, 24], ayRenk: '#a8bcff', ayGuc: 0.35, hemiUst: '#3d5285', hemiAlt: '#141820', hemiGuc: 0.42, sis: '#2e4068', sisYog: 0.02, yildiz: 0.45, pozlama: 1.1, pencere: 1, bulut: 0.2, ic: false },
  gece: { ust: '#040917', ufuk: '#16233f', alt: '#05070c', gunes: null, ay: [-35, 38], ayRenk: '#a9c0ff', ayGuc: 0.55, hemiUst: '#2a3a62', hemiAlt: '#07080c', hemiGuc: 0.28, sis: '#0d1627', sisYog: 0.022, yildiz: 1, pozlama: 1.15, pencere: 1, bulut: 0.15, ic: false },
  'gece-sokak': { ust: '#070b18', ufuk: '#2a2a3c', alt: '#08080c', gunes: null, ay: [-30, 40], ayRenk: '#9fb4f0', ayGuc: 0.3, hemiUst: '#2c3757', hemiAlt: '#0c0c11', hemiGuc: 0.26, sis: '#1d2336', sisYog: 0.03, yildiz: 0.25, pozlama: 1.3, pencere: 1, bulut: 0.5, ic: false },
  bulutlu: { ust: '#8794a3', ufuk: '#c6cbd1', alt: '#5d5c56', gunes: [30, 40], gunesRenk: '#f2f2f2', gunesGuc: 0.8, ay: null, hemiUst: '#c3cad3', hemiAlt: '#56534b', hemiGuc: 1.35, sis: '#b9bfc6', sisYog: 0.018, yildiz: 0, pozlama: 1.0, pencere: 0.1, bulut: 0.9, ic: false },
  sisli: { ust: '#a7b1ba', ufuk: '#c9cfd4', alt: '#8a8c88', gunes: [30, 30], gunesRenk: '#f4efe6', gunesGuc: 0.6, ay: null, hemiUst: '#cfd5da', hemiAlt: '#6a6a64', hemiGuc: 1.2, sis: '#c4cacf', sisYog: 0.06, yildiz: 0, pozlama: 1.0, pencere: 0.2, bulut: 1, ic: false },
  'ic-gunduz': { ust: '#8fb6e0', ufuk: '#e6eef5', alt: '#8a8170', gunes: [160, 35], gunesRenk: '#fff1dc', gunesGuc: 2.6, ay: null, hemiUst: '#fff3e2', hemiAlt: '#6f604e', hemiGuc: 0.75, sis: '#e9e2d6', sisYog: 0.0, yildiz: 0, pozlama: 1.0, pencere: 0, bulut: 0.2, ic: true },
  'ic-aksam': { ust: '#2d3b6a', ufuk: '#c98a6a', alt: '#30261f', gunes: [150, 8], gunesRenk: '#ff9c5c', gunesGuc: 1.6, ay: null, hemiUst: '#6a5a6a', hemiAlt: '#2a2018', hemiGuc: 0.35, sis: '#3a2e2a', sisYog: 0.0, yildiz: 0, pozlama: 1.1, pencere: 0.7, bulut: 0.3, ic: true },
  'ic-gece': { ust: '#050a18', ufuk: '#15203a', alt: '#06070a', gunes: null, ay: [165, 32], ayRenk: '#9db6ff', ayGuc: 0.9, hemiUst: '#2b3656', hemiAlt: '#0d0b0a', hemiGuc: 0.14, sis: '#0b0f18', sisYog: 0.0, yildiz: 1, pozlama: 1.15, pencere: 1, bulut: 0.1, ic: true },
};
const SAYISAL = ['gunesGuc', 'ayGuc', 'hemiGuc', 'sisYog', 'yildiz', 'pozlama', 'pencere', 'bulut'];
const RENKLER = ['ust', 'ufuk', 'alt', 'gunesRenk', 'ayRenk', 'hemiUst', 'hemiAlt', 'sis'];

function hazirAl(ad) {
  if (typeof ad === 'object') return { ...ISIK_HAZIRLARI[ad.temel || 'gunduz'], ...ad };
  return ISIK_HAZIRLARI[ad] || hata(`bilinmeyen ışık "${ad}". Seçenekler: ${Object.keys(ISIK_HAZIRLARI).join(', ')}`);
}
// isik: 'gece' ya da [[t, 'gun-batimi'], [t, 'mavi-saat'], …] (saat geçer) → t → değerler
export function isikZamani(isik) {
  const liste = Array.isArray(isik) ? [...isik].sort((a, b) => a[0] - b[0]).map(([t, ad]) => [t, hazirAl(ad)]) : [[0, hazirAl(isik || 'gunduz')]];
  const renk = h => new THREE.Color(h || '#000000');
  const L = liste.map(([t, p]) => ({ t, p, r: Object.fromEntries(RENKLER.map(k => [k, renk(p[k])])) }));
  const yonV = a => a ? new THREE.Vector3(Math.sin(rad(a[0])) * Math.cos(rad(a[1])), Math.sin(rad(a[1])), Math.cos(rad(a[0])) * Math.cos(rad(a[1]))) : null;
  const sonuc = { r: Object.fromEntries(RENKLER.map(k => [k, new THREE.Color()])), gunesYon: new THREE.Vector3(), ayYon: new THREE.Vector3() };
  return t => {
    let i = 0; while (i < L.length - 1 && t >= L[i + 1].t) i++;
    const a = L[i], b = L[Math.min(i + 1, L.length - 1)];
    // bir sonraki hazıra, onun zamanından önceki 3 sn içinde yumuşak geçilir (ya da iki anahtar arasındaki sürenin tamamında)
    const u = a === b ? 0 : seg(t, a.t, b.t);
    for (const k of SAYISAL) sonuc[k] = lerp(a.p[k] || 0, b.p[k] || 0, u);
    for (const k of RENKLER) sonuc.r[k].copy(a.r[k]).lerp(b.r[k], u);
    const gA = yonV(a.p.gunes), gB = yonV(b.p.gunes), aA = yonV(a.p.ay), aB = yonV(b.p.ay);
    sonuc.gunesVar = !!(gA || gB); sonuc.ayVar = !!(aA || aB);
    sonuc.gunesYon.copy(gA || gB || new THREE.Vector3(0, -1, 0)).lerp(gB || gA || new THREE.Vector3(0, -1, 0), u).normalize();
    sonuc.ayYon.copy(aA || aB || new THREE.Vector3(0, -1, 0)).lerp(aB || aA || new THREE.Vector3(0, -1, 0), u).normalize();
    if (!gA) sonuc.gunesGuc = lerp(0, b.p.gunesGuc || 0, u); if (!gB) sonuc.gunesGuc = lerp(a.p.gunesGuc || 0, 0, u);
    if (!aA) sonuc.ayGuc = lerp(0, b.p.ayGuc || 0, u); if (!aB) sonuc.ayGuc = lerp(a.p.ayGuc || 0, 0, u);
    sonuc.ic = !!a.p.ic;
    return sonuc;
  };
}

// ---------- Gökyüzü (gradyan + güneş/ay + yıldız + bulut) ----------
export function gokKur(sahne) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      ust: { value: new THREE.Color() }, ufuk: { value: new THREE.Color() }, alt: { value: new THREE.Color() },
      gunesYon: { value: new THREE.Vector3(0, 1, 0) }, gunesRenk: { value: new THREE.Color() }, gunesGuc: { value: 0 },
      ayYon: { value: new THREE.Vector3(0, 1, 0) }, ayRenk: { value: new THREE.Color() }, ayGuc: { value: 0 },
      yildiz: { value: 0 }, bulut: { value: 0 }, zaman: { value: 0 },
    },
    vertexShader: 'varying vec3 vY; void main(){ vY = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `
      uniform vec3 ust, ufuk, alt, gunesYon, gunesRenk, ayYon, ayRenk; uniform float gunesGuc, ayGuc, yildiz, bulut, zaman; varying vec3 vY;
      float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){
        vec3 d = normalize(vY); float y = d.y;
        vec3 c = y > 0.0 ? mix(ufuk, ust, pow(clamp(y, 0.0, 1.0), 0.48)) : mix(ufuk, alt, pow(clamp(-y * 3.0, 0.0, 1.0), 0.6));
        float s = max(dot(d, gunesYon), 0.0);
        c += gunesRenk * gunesGuc * (pow(s, 900.0) * 18.0 + pow(s, 24.0) * 0.35 + pow(s, 4.0) * 0.12) * smoothstep(-0.05, 0.02, y);
        float a = max(dot(d, ayYon), 0.0);
        c += ayRenk * ayGuc * (smoothstep(0.99955, 0.9997, a) * 9.0 + pow(a, 60.0) * 0.5);
        if (yildiz > 0.0 && y > 0.0) { vec3 q = floor(d * 420.0); float h = h3(q); float tw = 0.65 + 0.35 * sin(zaman * (1.5 + h * 3.0) + h * 40.0);
          c += vec3(0.9, 0.95, 1.0) * step(0.9965, h) * yildiz * tw * smoothstep(0.0, 0.25, y) * 1.6; }
        if (bulut > 0.0 && y > 0.0) { vec2 p = d.xz / (y + 0.12) * 1.3 + vec2(zaman * 0.012, 0.0);
          float n = n3(vec3(p, 0.0)) * 0.55 + n3(vec3(p * 2.1, 1.7)) * 0.3 + n3(vec3(p * 4.3, 3.1)) * 0.15;
          float k = smoothstep(1.0 - bulut * 0.75, 1.15 - bulut * 0.6, n) * smoothstep(0.0, 0.18, y);
          vec3 bc = mix(ufuk * 0.9, ust * 0.6 + ufuk * 0.5, 0.5) + gunesRenk * gunesGuc * 0.12 + ayRenk * ayGuc * 0.15;
          c = mix(c, bc, k * 0.85); }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const gok = new THREE.Mesh(new THREE.SphereGeometry(450, 48, 24), mat);
  gok.frustumCulled = false; gok.renderOrder = -10; gok.userData.konturYok = true;
  sahne.add(gok);
  return { gok, mat };
}

// ---------- Zemin ----------
export const ZEMIN_TURLERI = {
  cimen: { renk: '#5d7d3a', renk2: '#7a9446', malzeme: 'cim' }, toprak: { renk: '#7a6248', renk2: '#8d755a', malzeme: 'toprak' },
  asfalt: { renk: '#3a3b3f', renk2: '#48494e', malzeme: 'tas' }, kaldirim: { renk: '#77736c', renk2: '#8a857c', malzeme: 'tas' },
  kum: { renk: '#d9c49a', renk2: '#e6d4ad', malzeme: 'toprak' }, kar: { renk: '#e8eef5', renk2: '#f6f9fc', malzeme: 'kar' },
  parke: { renk: '#8a5f3c', renk2: '#9c6e48', malzeme: 'ahsap' }, tas: { renk: '#6f6e6a', renk2: '#83827c', malzeme: 'tas' },
  hali: { renk: '#7a4a4a', renk2: '#8a5656', malzeme: 'kumas' },
};
export function zeminKur(sahne, z, M, ayar) {
  if (z === false || z === null) return { zeminY: () => 0, guncelle() {} };
  const o = { tur: 'cimen', boyut: 160, tepe: 0, duz: 10, ...(typeof z === 'string' ? { tur: z } : z) };
  const T = ZEMIN_TURLERI[o.tur] || hata(`bilinmeyen zemin "${o.tur}". Seçenekler: ${Object.keys(ZEMIN_TURLERI).join(', ')}`);
  const zeminY = (x, zz) => {
    if (!o.tepe) return 0;
    const r = Math.hypot(x - (o.merkez?.[0] || 0), zz - (o.merkez?.[1] || 0));
    const k = clamp((r - o.duz) / (o.duz * 1.5 + 1));
    return o.tepe * k * (0.6 * gurultu2(x * 0.03, zz * 0.03, 1) + 0.4 * gurultu2(x * 0.08, zz * 0.08, 2) + 0.35);
  };
  const seg = 160;
  const geo = new THREE.PlaneGeometry(o.boyut, o.boyut, seg, seg).rotateX(-Math.PI / 2);
  const p = geo.attributes.position, renk = [], c1 = new THREE.Color(o.renk || T.renk), c2 = new THREE.Color(o.renk2 || T.renk2), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), zz = p.getZ(i);
    p.setY(i, zeminY(x, zz));
    const n = 0.5 + 0.5 * (0.7 * gurultu2(x * 0.35, zz * 0.35, 5) + 0.3 * gurultu2(x * 1.7, zz * 1.7, 6));
    c.copy(c1).lerp(c2, n); renk.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3));
  geo.computeVertexNormals();
  const mat = M('#ffffff', T.malzeme, { doku_tekrar: 40 }).clone();
  mat.vertexColors = true;
  const zemin = new THREE.Mesh(geo, mat);
  zemin.receiveShadow = true; zemin.userData.konturYok = true; zemin.name = 'zemin';
  if (o.konum) zemin.position.set(o.konum[0], o.konum[1] || 0, o.konum[2] || 0);
  sahne.add(zemin);
  // çimen yaprakları (InstancedMesh), rüzgârla salınır
  let cimen = null;
  if (o.tur === 'cimen' && ayar.cimen > 0 && o.cimen !== false) {
    const say = Math.round((o.cimenSayi || 9000) * ayar.cimen), alan = o.cimenAlan || 22;
    const yap = new THREE.ConeGeometry(0.018, 0.22, 3, 1).translate(0, 0.11, 0);
    const cm = ayar.malzeme === 'toon' ? new THREE.MeshToonMaterial({ color: c2 }) : (ayar.malzeme === 'duz' ? new THREE.MeshLambertMaterial({ color: c2 }) : new THREE.MeshStandardMaterial({ color: c2, roughness: 0.85 }));
    const ruzgar = { value: 0 };
    cm.onBeforeCompile = sh => {
      sh.uniforms.zaman = ruzgar;
      sh.vertexShader = 'uniform float zaman;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position);
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sal = sin(zaman * 1.7 + wp.x * 0.6 + wp.z * 0.4) * 0.5 + sin(zaman * 2.9 + wp.x * 1.3) * 0.25;
        transformed.x += sal * position.y * position.y * 1.6;`);
    };
    cimen = new THREE.InstancedMesh(yap, cm, say);
    const r = mulberry(91), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < say; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * alan, x = Math.cos(a) * d + (o.cimenMerkez?.[0] || 0), zz = Math.sin(a) * d + (o.cimenMerkez?.[1] || 0);
      e.set((r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.4); q.setFromEuler(e);
      const b = 0.6 + r() * 0.9; s.set(1, b, 1); v.set(x, zeminY(x, zz), zz);
      m4.compose(v, q, s); cimen.setMatrixAt(i, m4);
      c.copy(c1).lerp(c2, r()).multiplyScalar(0.85 + r() * 0.3); cimen.setColorAt(i, c);
    }
    cimen.receiveShadow = true; cimen.userData.konturYok = true; cimen.frustumCulled = false;
    sahne.add(cimen);
    cimen.userData.ruzgar = ruzgar;
  }
  return { zemin, zeminY, guncelle(t) { if (cimen) cimen.userData.ruzgar.value = t; } };
}

// ---------- Su: dalgalar GPU'da ve JS'te AYNI formülle (yüzen cisimler suyla birebir uyar) ----------
// su: { seviye, konum:[x,z], boyut:[en, boy], dalga (genlik çarpanı), akinti:[vx,vz], renk, tur:'gol'|'deniz'|'nehir'|'birikinti' }
const DALGA_TURLERI = { gol: 0.35, deniz: 1.6, nehir: 0.5, kanal: 0.35, birikinti: 0.08, havuz: 0.15 };
export function suKur(sahne, s, ayar, hava = {}) {
  if (!s) return null;
  const o = { seviye: 0, konum: [0, 0], boyut: [60, 60], tur: 'gol', renk: '#1d3b4a', akinti: [0, 0], ...s };
  const gen = (o.dalga ?? 1) * (DALGA_TURLERI[o.tur] ?? 0.4);
  const D = [[0.9, 0.35, 0.045, 1.1], [-0.4, 0.92, 0.03, 1.7], [0.6, -0.8, 0.02, 2.6], [0.95, 0.3, 0.012, 4.3]];   // yön x, yön z, genlik, dalga sayısı
  const ak = Array.isArray(o.akinti) ? o.akinti : [0, 0];
  const yukseklik = (x, z, t) => {
    let y = o.seviye;
    for (const [dx, dz, A, k] of D) { const w = Math.sqrt(9.81 * k); y += A * gen * Math.sin(k * ((x - ak[0] * t) * dx + (z - ak[1] * t) * dz) - w * t); }
    return y;
  };
  const akinti = typeof o.akinti === 'function' ? o.akinti : () => ak;
  const geo = new THREE.PlaneGeometry(o.boyut[0], o.boyut[1], 180, 180).rotateX(-Math.PI / 2);
  const zaman = { value: 0 };
  let mat;
  const renk = new THREE.Color(o.renk);
  if (ayar.malzeme === 'toon') mat = new THREE.MeshToonMaterial({ color: renk });
  else if (ayar.malzeme === 'duz') mat = new THREE.MeshLambertMaterial({ color: renk });
  else mat = new THREE.MeshStandardMaterial({ color: renk, roughness: o.puruz ?? 0.06, metalness: 0.0, envMapIntensity: 1.2 });
  const glslD = D.map(([dx, dz, A, k]) => `{ float w = sqrt(9.81 * ${k.toFixed(3)}); float ph = ${k.toFixed(3)} * ((wp.x - AK.x * zaman) * ${dx.toFixed(3)} + (wp.z - AK.y * zaman) * ${dz.toFixed(3)}) - w * zaman;
      y += ${(0).toFixed(1)} + ${A.toFixed(4)} * GEN * sin(ph); dx += ${A.toFixed(4)} * GEN * ${k.toFixed(3)} * ${dx.toFixed(3)} * cos(ph); dz += ${A.toFixed(4)} * GEN * ${k.toFixed(3)} * ${dz.toFixed(3)} * cos(ph); }`).join('\n');
  // Yansıyan ışık kaynakları (lambalar, yanan pencereler): suda dalgayla uzayan ışık şeridi. Kaynak konumu tek yerden
  // (lamba nesnesi) gelir; şerit her zaman kaynağın ayna görüntüsündedir. Yağmurda yüzeyde damla halkaları.
  const YN = 8, YP = Array.from({ length: YN }, () => new THREE.Vector3()), YR = Array.from({ length: YN }, () => new THREE.Color()), YS = new Array(YN).fill(300);
  const yu = { YP: { value: YP }, YR: { value: YR }, YS: { value: YS }, YSAY: { value: 0 } };
  const yagmur = clamp(hava.yagmur || 0);
  mat.onBeforeCompile = sh => {
    sh.uniforms.zaman = zaman; Object.assign(sh.uniforms, yu);
    sh.vertexShader = `uniform float zaman;\nvarying vec3 vSuP; varying vec3 vSuN;\n#define GEN ${gen.toFixed(4)}\n#define AK vec2(${ak[0].toFixed(4)}, ${ak[1].toFixed(4)})\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec4 wp = modelMatrix * vec4(position, 1.0); float y = 0.0, dx = 0.0, dz = 0.0;
        ${glslD}
        vec3 objectNormal = normalize(vec3(-dx, 1.0, -dz));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); transformed.y += y; vSuP = wp.xyz + vec3(0.0, y, 0.0); vSuN = objectNormal;');
    sh.fragmentShader = `uniform float zaman; uniform vec3 YP[${YN}]; uniform vec3 YR[${YN}]; uniform float YS[${YN}]; uniform int YSAY;\nvarying vec3 vSuP; varying vec3 vSuN;\n` + sh.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec3 sN = normalize(vSuN);
        ${yagmur > 0 ? `
        vec2 q = vSuP.xz * 3.2, hc = floor(q), hal = vec2(0.0);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 c = hc + vec2(float(i), float(j));
          float h = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453);
          vec2 m = c + vec2(fract(h * 13.7), fract(h * 71.3));
          float ph = fract(zaman * 0.9 + h), r = length(q - m), rr = ph * 0.85;
          float dalga = sin((r - rr) * 38.0) * smoothstep(0.22, 0.0, abs(r - rr)) * (1.0 - ph) * step(0.35, fract(h * 5.31));
          hal += (q - m) / (r + 1e-4) * dalga;
        }
        sN = normalize(sN + vec3(hal.x, 0.0, hal.y) * ${(0.12 * yagmur).toFixed(3)});` : ''}
        vec3 sV = normalize(vSuP - cameraPosition), sR = reflect(sV, sN);
        float sF = 0.02 + 0.98 * pow(1.0 - max(dot(-sV, sN), 0.0), 5.0);
        for (int i = 0; i < ${YN}; i++) {
          if (i >= YSAY) break;
          vec3 Ld = normalize(YP[i] - vSuP);
          float sa = max(dot(sR, Ld), 0.0);
          totalEmissiveRadiance += YR[i] * (pow(sa, YS[i]) * 1.4 + pow(sa, YS[i] * 0.3) * 0.03) * sF;
        }
      }`);
  };
  const su = new THREE.Mesh(geo, mat);
  su.position.set(o.konum[0], o.seviye, o.konum[1]);
  su.receiveShadow = true; su.userData.konturYok = true; su.name = 'su';
  // seviye mesh konumunda; formüldeki o.seviye dünya yüksekliği
  sahne.add(su);
  const sinirX = [o.konum[0] - o.boyut[0] / 2, o.konum[0] + o.boyut[0] / 2], sinirZ = [o.konum[1] - o.boyut[1] / 2, o.konum[1] + o.boyut[1] / 2];
  return {
    su, tur: o.tur, yukseklik, akinti, seviye: o.seviye,
    icinde: (x, z) => x >= sinirX[0] && x <= sinirX[1] && z >= sinirZ[0] && z <= sinirZ[1],
    guncelle(t) { zaman.value = t; },
    // kaynaklar: [{ p: Vector3, renk: Color, guc, keskin }] → kameraya en yakın 8'i
    yansima(kaynaklar, kamP) {
      const k = kaynaklar.filter(x => x.guc > 0.01).sort((a, b) => a.p.distanceToSquared(kamP) - b.p.distanceToSquared(kamP) || a.p.x - b.p.x).slice(0, YN);
      k.forEach((x, i) => { YP[i].copy(x.p); YR[i].copy(x.renk).multiplyScalar(x.guc); YS[i] = x.keskin || 300; });
      yu.YSAY.value = k.length;
    },
  };
}

// ---------- Hava olayları: yağmur, kar, toz, ateş böceği ----------
// Parçacıklar dünya koordinatında, kameranın çevresindeki bir kutuda sarmalanır (t ve kamera konumunun saf fonksiyonu).
export function havaKur(sahne, h = {}, ayar, lambalar) {
  const sistemler = [];
  const ruzgar = Array.isArray(h.ruzgar) ? h.ruzgar : [(h.ruzgar || 0) * 1.0, 0];
  const yagmur = clamp(h.yagmur || 0), kar = clamp(h.kar || 0);
  if (yagmur > 0) {
    const N = Math.round(5200 * yagmur * ayar.hava), K = [26, 14, 26];
    const geo = new THREE.BufferGeometry(), poz = new Float32Array(N * 6), renk = new Float32Array(N * 6);
    geo.setAttribute('position', new THREE.BufferAttribute(poz, 3)); geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
    const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: ayar.malzeme === 'toon' ? 0.55 : 0.42, depthWrite: false, fog: true });
    const cizgi = new THREE.LineSegments(geo, mat); cizgi.frustumCulled = false; cizgi.userData.konturYok = true;
    sahne.add(cizgi);
    const r = mulberry(1234), B = Array.from({ length: N }, () => [r() * K[0], r() * K[1], r() * K[2], 0.85 + r() * 0.3]);
    const hiz = 8.5, boy = 0.32;
    const tmp = new THREE.Vector3(), lr = new THREE.Color();
    sistemler.push((t, kam, ortam) => {
      const ox = kam.x - K[0] / 2, oy = kam.y - K[1] * 0.6, oz = kam.z - K[2] / 2;
      for (let i = 0; i < N; i++) {
        const b = B[i];
        let x = b[0] + ruzgar[0] * t, y = b[1] - hiz * b[3] * t, z = b[2] + ruzgar[1] * t;
        x = ox + ((x - ox) % K[0] + K[0]) % K[0];
        y = oy + ((y - oy) % K[1] + K[1]) % K[1];
        z = oz + ((z - oz) % K[2] + K[2]) % K[2];
        const j = i * 6, dx = ruzgar[0] / hiz * boy, dz = ruzgar[1] / hiz * boy;
        poz[j] = x; poz[j + 1] = y; poz[j + 2] = z; poz[j + 3] = x - dx; poz[j + 4] = y + boy * b[3]; poz[j + 5] = z - dz;
        // lambaların yakınındaki damlalar ışığı yakalar (fiziksel tutarlılık)
        lr.copy(ortam);
        for (const L of lambalar) {
          if (!L.yanik) continue;
          tmp.set(x - L.p.x, y - L.p.y, z - L.p.z);
          const d2 = tmp.lengthSq();
          if (d2 < L.menzil2) { const k = L.guc * 0.9 / (1 + d2 * 0.6); lr.r += L.renk.r * k; lr.g += L.renk.g * k; lr.b += L.renk.b * k; }
        }
        renk[j] = renk[j + 3] = lr.r; renk[j + 1] = renk[j + 4] = lr.g; renk[j + 2] = renk[j + 5] = lr.b;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    });
  }
  if (kar > 0) sistemler.push(noktaBulutu(sahne, { N: Math.round(3500 * kar * ayar.hava), K: [24, 12, 24], boyut: 0.05, renk: '#f4f8ff', hiz: 0.9, salinim: 0.35, ruzgar, tohum: 77 }));
  if (h.toz) sistemler.push(noktaBulutu(sahne, { N: Math.round(900 * h.toz), K: [8, 4, 8], boyut: 0.012, renk: '#fff2d8', hiz: 0.03, salinim: 0.08, ruzgar: [0.03, 0.01], tohum: 41, isik: 0.6 }));
  if (h.atesBocegi) sistemler.push(noktaBulutu(sahne, { N: Math.round(120 * h.atesBocegi), K: [18, 3, 18], boyut: 0.05, renk: '#d8ff7a', hiz: 0, salinim: 0.5, ruzgar: [0, 0], tohum: 19, isik: 3, yanip: true, tabanY: 0.3 }));
  if (h.yaprak) sistemler.push(noktaBulutu(sahne, { N: Math.round(220 * h.yaprak), K: [18, 8, 18], boyut: 0.07, renk: h.yaprakRenk || '#c9772e', hiz: 0.7, salinim: 0.6, ruzgar, tohum: 63 }));
  return { yagmur, kar, ruzgar, guncelle(t, kam, ortam) { for (const f of sistemler) f(t, kam, ortam); } };
}

function noktaBulutu(sahne, { N, K, boyut, renk, hiz, salinim, ruzgar, tohum, isik = 0, yanip = false, tabanY = null }) {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  const geo = new THREE.BufferGeometry(), poz = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(poz, 3));
  const rc = new THREE.Color(renk).multiplyScalar(1 + isik);
  const mat = new THREE.PointsMaterial({ size: boyut, map: tex, color: rc, transparent: true, depthWrite: false, sizeAttenuation: true, blending: isik ? THREE.AdditiveBlending : THREE.NormalBlending });
  // kameranın dibinden geçen parçacık ekranı kaplayan bir lekeye dönüşmesin (E23): 2,2 m'den yakında küçülerek kaybolur
  mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize *= smoothstep(0.8, 2.2, -mvPosition.z);\n#include <logdepthbuf_vertex>'); };
  const nok = new THREE.Points(geo, mat); nok.frustumCulled = false; nok.userData.konturYok = true;
  sahne.add(nok);
  const r = mulberry(tohum), B = Array.from({ length: N }, () => [r() * K[0], r() * K[1], r() * K[2], r() * 6.28, 0.6 + r() * 0.8]);
  return (t, kam) => {
    const ox = kam.x - K[0] / 2, oy = tabanY ?? (kam.y - K[1] * 0.5), oz = kam.z - K[2] / 2;
    for (let i = 0; i < N; i++) {
      const b = B[i];
      let x = b[0] + ruzgar[0] * t + Math.sin(t * 0.7 * b[4] + b[3]) * salinim;
      let y = b[1] - hiz * b[4] * t + (yanip ? Math.sin(t * 0.9 + b[3]) * 0.4 : 0);
      let z = b[2] + ruzgar[1] * t + Math.cos(t * 0.6 * b[4] + b[3] * 1.3) * salinim;
      x = ox + ((x - ox) % K[0] + K[0]) % K[0];
      y = oy + ((y - oy) % K[1] + K[1]) % K[1];
      z = oz + ((z - oz) % K[2] + K[2]) % K[2];
      poz[i * 3] = x; poz[i * 3 + 1] = y; poz[i * 3 + 2] = z;
    }
    if (yanip) mat.opacity = 0.75 + 0.25 * Math.sin(t * 2.3);
    geo.attributes.position.needsUpdate = true;
  };
}
