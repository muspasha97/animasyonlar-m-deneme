// Film motoru · nesne kütüphanesi. Her nesne: (seçenekler, bağlam) → { grup, guncelle?(t, ortam), lamba?, sinir?, ust? }
// Birim metre; nesnenin önü yerel +z; taban y = 0 (yere oturur). Işık veren her nesne ışığını KENDİSİ taşır:
// lamba başı, ampul, ışık ve ışık konisi aynı noktadadır (ışık kaynağı ile ışık havuzu asla ayrışmaz).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mulberry, rad, clamp, lerp, anahtarlar, fbm, hata, gurultu2 } from './temel.js';
import { hazir, modelYolu, dokuMalzeme } from './varlik.js';

const G = () => new THREE.Group();
const mesh = (geo, mat, golge = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = golge; m.receiveShadow = true; return m; };
const kutu = (w, h, d, mat, r = 0) => mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), mat);
const yer = (o, x, y, z) => { o.position.set(x, y, z); return o; };
function boz(geo, miktar, tohum) {   // organik görünüm için köşe bozma (ağaç tacı, kaya)
  const p = geo.attributes.position, r = mulberry(tohum), v = new THREE.Vector3(), harita = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
    if (!harita.has(k)) harita.set(k, 1 + (r() - 0.5) * 2 * miktar);
    v.multiplyScalar(harita.get(k)); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// ---------- Işık durumu: yanik: true | false | [[t, 0|1], …] (yanarken kısa, belirlenimci titreme) ----------
function yanikFn(yanik) {
  if (yanik === undefined || yanik === true) return () => 1;
  if (yanik === false) return () => 0;
  const k = [...yanik].sort((a, b) => a[0] - b[0]);
  return t => {
    let v = k[0][0] <= t ? k[0][1] : (k[0][1] ? 0 : 1), son = -1;
    for (const [a, d] of k) if (t >= a) { v = d; son = a; }
    if (v && son >= 0 && t - son < 0.35) { const u = (t - son) / 0.35; return clamp(u * 1.2) * (0.55 + 0.45 * Math.sign(Math.sin((t - son) * 70))); }
    if (!v && son >= 0 && t - son < 0.15) return 1 - (t - son) / 0.15;
    return v;
  };
}

// Hacimsel ışık konisi (sis/yağmurda görünür)
function huzme(renk, yukseklik, yaricap, guc) {
  const geo = new THREE.ConeGeometry(yaricap, yukseklik, 40, 1, true).translate(0, -yukseklik / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { renk: { value: new THREE.Color(renk) }, guc: { value: guc }, H: { value: yukseklik } },
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; varying float vD; uniform float H;
      void main(){ vY = -position.y / H; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 renk; uniform float guc; varying float vY; varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){ float kenar = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = guc * pow(1.0 - clamp(vY, 0.0, 1.0), 2.2) * kenar * smoothstep(0.0, 0.18, vY) * smoothstep(0.4, 1.8, vD);   // kamera koni yüzeyine yaklaşınca yüzey kadrajı doldurmasın
        gl_FragColor = vec4(renk * a, 1.0); }`,
  });
  const m = new THREE.Mesh(geo, mat); m.userData.konturYok = true; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 5;
  return m;
}
// Ampul çevresinde parıltı (parlama kapalı modlarda da ışık kaynağı okunur)
function parilti(renk, boyut) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: new THREE.Color(renk), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(boyut); s.userData.konturYok = true;
  return s;
}

// Ortak lamba kurucu: bas (Object3D) içine ampul + ışık (+ koni). tip: 'spot' aşağı bakar, 'nokta' her yöne
function lambaKur(bas, b, { tip = 'spot', renk = '#ffc47a', guc = 1, aci = 0.85, menzil = 0, golge = true, huzmeBoy = 0, ampul = 0.06, yanik, titreme = 0, parilBoy = 0.5, mapBoyut = 1024 }) {
  const R = new THREE.Color(renk);
  const ampulMat = new THREE.MeshBasicMaterial({ color: R.clone().multiplyScalar(6) });
  ampulMat.userData.tur = 'isik';
  const a = new THREE.Mesh(new THREE.SphereGeometry(ampul, 16, 12), ampulMat); a.userData.konturYok = true;
  bas.add(a);
  const p = parilti(renk, parilBoy); bas.add(p);
  let isik;
  if (tip === 'spot') {
    isik = new THREE.SpotLight(R, 1, menzil, aci, 0.65, 2);
    isik.target.position.set(0, -1, 0); bas.add(isik.target);
  } else isik = new THREE.PointLight(R, 1, menzil, 2);
  isik.castShadow = !!golge;
  if (golge) { isik.shadow.mapSize.set(mapBoyut, mapBoyut); isik.shadow.bias = -0.0004; isik.shadow.normalBias = 0.02; if (isik.shadow.camera) isik.shadow.camera.near = 0.05; }
  bas.add(isik);
  let koni = null;
  if (huzmeBoy > 0 && tip === 'spot' && b.ayar.malzeme !== 'duz') { koni = huzme(renk, huzmeBoy, huzmeBoy * Math.tan(aci) * 0.82, 0.075 * b.huzmeGuc); bas.add(koni); }
  const yf = yanikFn(yanik), tabanGuc = guc;
  const kayit = { p: new THREE.Vector3(), renk: R, guc: 0, menzil2: 25, yanik: true, isik };
  b.lambalar.push(kayit);
  return {
    kayit,
    guncelle(t) {
      let k = yf(t);
      if (titreme) k *= 1 - titreme * 0.5 * (0.5 + 0.5 * fbm(t * 9, 3));
      isik.intensity = tabanGuc * k;
      isik.visible = k > 0.001;
      ampulMat.color.copy(R).multiplyScalar(0.25 + 6 * k);
      p.material.opacity = 0.9 * k; p.visible = k > 0.01;
      if (koni) koni.material.uniforms.guc.value = 0.075 * b.huzmeGuc * k;
      a.getWorldPosition(kayit.p); kayit.guc = Math.min(1.5, k * 1.2); kayit.yanik = k > 0.02;
    },
  };
}

// ======================= NESNELER =======================
export const NESNELER = {
  // ---- Işık veren nesneler ----
  'sokak-lambasi'(o, b) {
    const g = G(), h = o.yukseklik || 4.2, M = b.M, demir = M(o.renk || '#24262b', 'metal', { puruz: 0.55 });
    g.add(yer(mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.35, 16), demir), 0, 0.175, 0));
    g.add(yer(mesh(new THREE.CylinderGeometry(0.055, 0.08, h, 14), demir), 0, h / 2, 0));
    // direkten başa: çeyrek yay + yatay kol
    const yay = mesh(new THREE.TorusGeometry(0.35, 0.035, 8, 20, Math.PI / 2), demir); yay.position.set(0.35, h, 0); yay.rotation.set(0, 0, Math.PI / 2); yay.castShadow = false;
    const kol = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 8), demir); kol.rotation.z = Math.PI / 2; kol.position.set(0.53, h + 0.35, 0); kol.castShadow = false; g.add(kol);
    g.add(yay);
    const bas = G(); bas.position.set(0.72, h + 0.33, 0); g.add(bas);
    const kapak = mesh(new THREE.CylinderGeometry(0.09, 0.32, 0.18, 20, 1, true), M(o.renk || '#24262b', 'metal', { puruz: 0.5, iki_yuz: true }));
    kapak.position.y = 0.02; kapak.castShadow = false; bas.add(kapak);
    { const kp = yer(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), demir), 0, 0.12, 0); kp.castShadow = false; bas.add(kp); }
    const L = lambaKur(bas, b, { tip: 'spot', renk: o.isikRenk || '#ffc27a', guc: 140 * (o.guc ?? 1), aci: o.aci || 0.9, golge: o.golge !== false, huzmeBoy: o.huzme === false ? 0 : h + 0.3, ampul: 0.075, yanik: o.yanik, parilBoy: 0.9 });
    return { grup: g, guncelle: L.guncelle, lamba: L.kayit };
  },
  'masa-lambasi'(o, b) {
    const g = G(), M = b.M, govde = M(o.renk || '#c7a46b', 'metal', { puruz: 0.4 });
    g.add(yer(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.025, 24), govde), 0, 0.0125, 0));
    const kol = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 8), govde); kol.position.set(0, 0.17, 0); g.add(kol);
    const bas = G(); bas.position.set(0, 0.36, 0); g.add(bas);
    const sapka = mesh(new THREE.CylinderGeometry(0.05, 0.13, 0.13, 24, 1, true), M(o.sapkaRenk || '#efe2c6', 'kumas', { iki_yuz: true }));
    sapka.castShadow = false;   // kumaş abajur ışığı geçirir: gölge düşürmez
    bas.add(sapka);
    const L = lambaKur(bas, b, { tip: 'nokta', renk: o.isikRenk || '#ffcf8f', guc: 1.3 * (o.guc ?? 1), golge: o.golge !== false, ampul: 0.025, yanik: o.yanik, parilBoy: 0.35, mapBoyut: 512 });
    return { grup: g, guncelle: L.guncelle, lamba: L.kayit };
  },
  'tavan-lambasi'(o, b) {
    const g = G(), M = b.M, kablo = o.kablo || 0.6;
    g.add(yer(mesh(new THREE.CylinderGeometry(0.006, 0.006, kablo, 6), M('#202020', 'plastik')), 0, -kablo / 2, 0));
    const bas = G(); bas.position.set(0, -kablo - 0.08, 0); g.add(bas);
    const ab = mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(o.renk || '#e8dcc4', 'kumas', { iki_yuz: true })); ab.castShadow = false; bas.add(ab);
    const L = lambaKur(bas, b, { tip: 'nokta', renk: o.isikRenk || '#ffd9a0', guc: 9 * (o.guc ?? 1), golge: o.golge !== false, ampul: 0.04, yanik: o.yanik, parilBoy: 0.5 });
    return { grup: g, guncelle: L.guncelle, lamba: L.kayit, asili: true };
  },
  mum(o, b) {
    const g = G(), M = b.M;
    g.add(yer(mesh(new THREE.CylinderGeometry(0.025, 0.027, o.boy || 0.12, 16), M(o.renk || '#f1e7d0', 'seramik')), 0, (o.boy || 0.12) / 2, 0));
    const bas = G(); bas.position.set(0, (o.boy || 0.12) + 0.025, 0); g.add(bas);
    const alevM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb347').multiplyScalar(5) }); alevM.userData.tur = 'isik';
    const alev = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8).scale(1, 2.4, 1), alevM); alev.userData.konturYok = true; bas.add(alev);
    const L = lambaKur(bas, b, { tip: 'nokta', renk: '#ffae55', guc: 0.9 * (o.guc ?? 1), golge: o.golge !== false, ampul: 0.004, yanik: o.yanik, titreme: 0.5, parilBoy: 0.18, mapBoyut: 512 });
    return { grup: g, lamba: L.kayit, guncelle(t) { L.guncelle(t); alev.scale.set(1, 1 + 0.15 * fbm(t * 8, 5), 1); alev.rotation.z = 0.08 * fbm(t * 5, 6); } };
  },
  fener(o, b) {
    const g = G(), M = b.M, demir = M(o.renk || '#2e2a26', 'metal', { puruz: 0.6 });
    g.add(yer(kutu(0.14, 0.02, 0.14, demir), 0, 0.01, 0));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(yer(kutu(0.012, 0.2, 0.012, demir), x * 0.06, 0.11, z * 0.06));
    g.add(yer(mesh(new THREE.ConeGeometry(0.1, 0.07, 4), demir), 0, 0.245, 0));
    g.add(yer(kutu(0.12, 0.18, 0.12, M('#fff3d6', 'cam', { saydam: 0.18 })), 0, 0.11, 0));
    const bas = G(); bas.position.set(0, 0.1, 0); g.add(bas);
    const L = lambaKur(bas, b, { tip: 'nokta', renk: o.isikRenk || '#ffb45e', guc: 2.5 * (o.guc ?? 1), golge: o.golge !== false, ampul: 0.018, yanik: o.yanik, titreme: 0.35, parilBoy: 0.45, mapBoyut: 512 });
    return { grup: g, guncelle: L.guncelle, lamba: L.kayit };
  },
  'kamp-atesi'(o, b) {
    const g = G(), M = b.M, odun = M('#5a3b24', 'ahsap'), r = mulberry(5);
    for (let i = 0; i < 5; i++) { const k = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.6, 8), odun); k.rotation.set(Math.PI / 2 - 0.5, i * 1.26, 0); k.position.set(Math.sin(i * 1.26) * 0.15, 0.15, Math.cos(i * 1.26) * 0.15); g.add(k); }
    for (let i = 0; i < 9; i++) g.add(yer(mesh(boz(new THREE.DodecahedronGeometry(0.09 + r() * 0.05, 0), 0.2, i), M('#6f6c66', 'tas')), Math.cos(i * 0.7) * 0.45, 0.05, Math.sin(i * 0.7) * 0.45));
    const bas = G(); bas.position.set(0, 0.35, 0); g.add(bas);
    const alevler = [];
    for (let i = 0; i < 4; i++) {
      const am = new THREE.MeshBasicMaterial({ color: new THREE.Color(i ? '#ff8a2a' : '#ffd06a').multiplyScalar(4), transparent: true, opacity: 0.85, depthWrite: false }); am.userData.tur = 'isik';
      const a = new THREE.Mesh(new THREE.ConeGeometry(0.12 - i * 0.02, 0.45 - i * 0.05, 8), am); a.position.set((i - 1.5) * 0.05, 0.0, (i % 2) * 0.05 - 0.02); a.userData.konturYok = true; bas.add(a); alevler.push(a);
    }
    const L = lambaKur(bas, b, { tip: 'nokta', renk: '#ff9a40', guc: 14 * (o.guc ?? 1), golge: o.golge !== false, ampul: 0.01, yanik: o.yanik, titreme: 0.6, parilBoy: 1.6 });
    return { grup: g, lamba: L.kayit, guncelle(t) { L.guncelle(t); alevler.forEach((a, i) => { a.scale.set(1 + 0.1 * fbm(t * 6, i), 1 + 0.3 * fbm(t * 7, i + 9), 1); a.rotation.z = 0.15 * fbm(t * 4, i + 20); }); } };
  },

  // ---- Yapılar ----
  ev(o, b) {
    const g = G(), M = b.M, en = o.en || 6, der = o.derinlik || 5, kat = o.kat || 1, h = 2.8 * kat;
    const duvar = M(o.renk || '#e9dcc4', 'siva'), cati = M(o.catiRenk || '#9a4a3a', 'seramik'), ahsap = M(o.kapiRenk || '#6b4a32', 'ahsap');
    g.add(yer(kutu(en, h, der, duvar), 0, h / 2, 0));
    const catiH = Math.min(en, der) * 0.42;
    const sekil = new THREE.Shape([new THREE.Vector2(-en / 2 - 0.3, 0), new THREE.Vector2(en / 2 + 0.3, 0), new THREE.Vector2(0, catiH)]);
    const catiG = new THREE.ExtrudeGeometry(sekil, { depth: der + 0.6, bevelEnabled: false }).translate(0, 0, -(der + 0.6) / 2);
    g.add(yer(mesh(catiG, cati), 0, h, 0));
    g.add(yer(kutu(0.5, 1.4, 0.5, M('#8a5a48', 'tas')), en * 0.25, h + catiH * 0.6, -der * 0.15));
    g.add(yer(kutu(0.95, 2.0, 0.08, ahsap, 0.02), 0, 1.0, der / 2 + 0.02));
    const pencM = M(o.pencereRenk || '#ffcf86', 'isik', { guc: 2.2 });
    const camlar = [];
    const pencere = (x, y, z, ry) => {
      const p = G(); p.position.set(x, y, z); p.rotation.y = ry;
      p.add(kutu(1.0, 1.15, 0.1, M('#f4efe6', 'boya'), 0.02));
      const c = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.0), pencM.clone()); c.position.z = 0.055; c.userData.konturYok = true; p.add(c); camlar.push(c);
      if (b.parlaklar) b.parlaklar.push({ mesh: c, renk: new THREE.Color(o.pencereRenk || '#ffcf86'), guc: () => Math.max(0, (c.material.emissiveIntensity - 0.05) / 2.4) * 0.35, keskin: 260 });
      const kayit = kutu(0.04, 1.0, 0.03, M('#f4efe6', 'boya')); kayit.position.z = 0.06; p.add(kayit);
      g.add(p);
    };
    for (let k = 0; k < kat; k++) { const y = 1.55 + k * 2.8; pencere(-en * 0.3, y, der / 2 + 0.01, 0); if (k > 0 || en > 4) pencere(en * 0.3, y, der / 2 + 0.01, 0); pencere(en / 2 + 0.01, y, 0, Math.PI / 2); pencere(-en / 2 - 0.01, y, 0, -Math.PI / 2); }
    const r = mulberry(o.tohum || 7), acik = camlar.map(() => r() < (o.isikliPencere ?? 0.7));
    return { grup: g, guncelle(t, ortam) { camlar.forEach((c, i) => { const k = acik[i] ? ortam.isik.pencere : 0; c.material.emissiveIntensity = 0.05 + 2.4 * k; if (c.material.color && c.material.isMeshBasicMaterial) c.material.color.set(k > 0.3 ? '#ffcf86' : '#55606e'); }); } };
  },
  agac(o, b) {
    const g = G(), M = b.M, boy = o.boy || 5, r = mulberry(o.tohum || 3), tur = o.cesit || 'yaprakli';   // cesit: 'yaprakli' | 'cam'
    const govde = M(o.govdeRenk || '#5b4330', 'ahsap');
    if (tur === 'cam') {
      g.add(yer(mesh(new THREE.CylinderGeometry(boy * 0.03, boy * 0.045, boy * 0.3, 8), govde), 0, boy * 0.15, 0));
      for (let i = 0; i < 4; i++) {
        const k = 1 - i * 0.22, c = new THREE.Color(o.renk || '#2f5a3a').offsetHSL(0, 0, (r() - 0.5) * 0.06);
        g.add(yer(mesh(boz(new THREE.ConeGeometry(boy * 0.26 * k, boy * 0.38, 10, 2), 0.06, i + 5), M('#' + c.getHexString(), 'yaprak')), 0, boy * (0.32 + i * 0.17), 0));
      }
    } else {
      g.add(yer(mesh(new THREE.CylinderGeometry(boy * 0.035, boy * 0.06, boy * 0.55, 9), govde), 0, boy * 0.275, 0));
      for (let i = 0; i < 3; i++) { const d = mesh(new THREE.CylinderGeometry(boy * 0.012, boy * 0.025, boy * 0.3, 6), govde); d.position.set(0, boy * 0.45, 0); d.rotation.set((r() - 0.5) * 1.6, r() * 6.3, (r() - 0.5) * 1.6); d.translateY(boy * 0.12); g.add(d); }
      const n = 6 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const s = boy * (0.17 + r() * 0.1), a = r() * 6.28, d = i === 0 ? 0 : boy * (0.1 + r() * 0.14);
        const c = new THREE.Color(o.renk || '#4f7a35').offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08);
        g.add(yer(mesh(boz(new THREE.IcosahedronGeometry(s, 2), 0.13, i * 7 + 1), M('#' + c.getHexString(), 'yaprak')), Math.cos(a) * d, boy * (0.66 + r() * 0.16) + (i === 0 ? boy * 0.08 : 0), Math.sin(a) * d));
      }
    }
    const faz = r() * 6.3;
    return { grup: g, guncelle(t, ortam) { const w = ortam.ruzgarGuc; g.rotation.z = (0.004 + 0.02 * w) * Math.sin(t * 1.3 + faz) + 0.008 * w * fbm(t * 0.8, faz); } };
  },
  cali(o, b) {
    const g = G(), r = mulberry(o.tohum || 9), s = o.boy || 0.8;
    for (let i = 0; i < 4; i++) { const c = new THREE.Color(o.renk || '#4a6e34').offsetHSL(0, 0, (r() - 0.5) * 0.08); g.add(yer(mesh(boz(new THREE.IcosahedronGeometry(s * (0.35 + r() * 0.2), 1), 0.15, i + 3), b.M('#' + c.getHexString(), 'yaprak')), (r() - 0.5) * s * 0.7, s * 0.35, (r() - 0.5) * s * 0.7)); }
    return { grup: g };
  },
  kaya(o, b) {
    const s = o.boy || 0.6, m = mesh(boz(new THREE.DodecahedronGeometry(s, 1), 0.18, o.tohum || 2), b.M(o.renk || '#7b7974', 'tas', { koseli: true }));
    m.scale.set(1.2, 0.75, 1); m.position.y = s * 0.45; const g = G(); g.add(m); return { grup: g };
  },
  cicekler(o, b) {
    const g = G(), r = mulberry(o.tohum || 4), n = o.sayi || 40, alan = o.alan || 2, renkler = o.renkler || ['#e85d75', '#f2c14e', '#f7f7f2', '#9b6fd6'];
    const sap = b.M('#4a7a34', 'yaprak');
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * alan * 2, z = (r() - 0.5) * alan * 2, h = 0.15 + r() * 0.2;
      g.add(yer(mesh(new THREE.CylinderGeometry(0.006, 0.006, h, 4), sap, false), x, h / 2, z));
      g.add(yer(mesh(new THREE.SphereGeometry(0.035, 8, 6).scale(1, 0.55, 1), b.M(renkler[i % renkler.length], 'yaprak'), false), x, h, z));
    }
    return { grup: g };
  },
  cit(o, b) {
    const g = G(), L = o.uzunluk || 6, ah = b.M(o.renk || '#d8cbb3', 'ahsap'), n = Math.max(2, Math.round(L / 1.2) + 1);
    for (let i = 0; i < n; i++) g.add(yer(kutu(0.09, 1.0, 0.09, ah, 0.01), -L / 2 + i * L / (n - 1), 0.5, 0));
    for (const y of [0.35, 0.75]) g.add(yer(kutu(L, 0.08, 0.04, ah, 0.01), 0, y, 0.05));
    return { grup: g };
  },
  bank(o, b) {
    const g = G(), ah = b.M(o.renk || '#8a5a36', 'ahsap'), demir = b.M('#2a2a2e', 'metal', { puruz: 0.6 });
    for (let i = 0; i < 3; i++) g.add(yer(kutu(1.6, 0.04, 0.1, ah, 0.01), 0, 0.45, -0.12 + i * 0.12));
    for (let i = 0; i < 2; i++) g.add(yer(kutu(1.6, 0.1, 0.03, ah, 0.01), 0, 0.62 + i * 0.13, -0.2));
    for (const x of [-0.7, 0.7]) { g.add(yer(kutu(0.05, 0.45, 0.4, demir), x, 0.225, 0)); g.add(yer(kutu(0.05, 0.45, 0.04, demir), x, 0.65, -0.2)); }
    return { grup: g, ust: 0.47 };
  },
  yol(o, b) {
    const g = G(), L = o.uzunluk || 40, W = o.genislik || 6;
    const a = mesh(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), b.M('#38393d', 'tas', { doku_tekrar: 8 }), false); a.position.y = 0.01; a.userData.konturYok = true; g.add(a);
    if (o.serit !== false) for (let z = -L / 2 + 1; z < L / 2; z += 3) { const s = mesh(new THREE.PlaneGeometry(0.15, 1.5).rotateX(-Math.PI / 2), b.M('#e8e2cf', 'boya'), false); s.position.set(0, 0.015, z); s.userData.konturYok = true; g.add(s); }
    for (const x of [-W / 2 - 0.9, W / 2 + 0.9]) g.add(yer(kutu(1.8, 0.15, L, b.M('#86827a', 'tas', { doku_tekrar: 10 })), x, 0.075, 0));
    return { grup: g };
  },
  // Kanal: iki taş duvar, arasında su (su: {...} ile birlikte kullan; su.konum/boyut kanala uymalı). sinir → yüzen cisim duvara çarpar
  kanal(o, b) {
    const g = G(), L = o.uzunluk || 30, W = o.genislik || 3, D = o.derinlik || 0.8, tas = b.M(o.renk || '#6d6a64', 'tas', { doku_tekrar: 6 });
    for (const s of [-1, 1]) {
      g.add(yer(kutu(L, D + 0.4, 0.5, tas), 0, (D + 0.4) / 2 - D, s * (W / 2 + 0.25)));
      g.add(yer(kutu(L, 0.12, 0.62, b.M('#8b877e', 'tas', { doku_tekrar: 6 })), 0, 0.46, s * (W / 2 + 0.25)));
    }
    g.add(yer(kutu(L, 0.1, W, b.M('#2d2b28', 'toprak')), 0, -D, 0));
    return { grup: g, sinirYerel: { yariGenislik: W / 2 - 0.05 } };
  },

  // ---- İç mekân ----
  // oda: zemin + 3 duvar (arka, sol, sağ) + isteğe bağlı tavan; pencere arka duvarda delik olarak açılır (ay/güneş ışığı içeri girer)
  oda(o, b) {
    const g = G(), M = b.M, en = o.en || 5, der = o.derinlik || 4.5, h = o.yukseklik || 2.7, k = 0.12;
    // Poly Haven yüzey dokusu verilirse (zeminDoku/duvarDoku/tavanDoku: "<id>") gerçek malzeme, yoksa motor malzemesi
    const duvar = o.duvarDoku ? dokuMalzeme(o.duvarDoku, [en / 2.5, h / 2.5]) : M(o.duvarRenk || '#d9cbb5', 'siva', { doku_tekrar: 3 });
    const zeminM = o.zeminDoku ? dokuMalzeme(o.zeminDoku, [en / 2, der / 2]) : M(o.zeminRenk || '#8a5f3c', o.zeminTur || 'ahsap', { doku_tekrar: 6 });
    const z = kutu(en, 0.05, der, zeminM); z.position.y = -0.025; g.add(z);
    const P = { genislik: 1.3, yukseklik: 1.4, x: 0.6, alt: 0.9, ...(o.pencere || {}) }, pv = o.pencere !== false;
    // arka duvar (z = -der/2), pencere deliği ile dört parçadan
    const arka = (x0, x1, y0, y1) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) g.add(yer(kutu(x1 - x0, y1 - y0, k, duvar), (x0 + x1) / 2, (y0 + y1) / 2, -der / 2 - k / 2)); };
    if (pv) {
      const px0 = P.x - P.genislik / 2, px1 = P.x + P.genislik / 2, py0 = P.alt, py1 = P.alt + P.yukseklik;
      arka(-en / 2, px0, 0, h); arka(px1, en / 2, 0, h); arka(px0, px1, 0, py0); arka(px0, px1, py1, h);
      const cer = M('#f1ece2', 'boya');
      g.add(yer(kutu(P.genislik + 0.12, 0.08, 0.2, cer), P.x, py0 - 0.02, -der / 2 + 0.03));
      g.add(yer(kutu(P.genislik + 0.1, 0.06, k + 0.04, cer), P.x, py1, -der / 2 - k / 2));
      for (const x of [px0, px1, P.x]) g.add(yer(kutu(0.05, P.yukseklik, k + 0.04, cer), x, (py0 + py1) / 2, -der / 2 - k / 2));
      g.add(yer(kutu(P.genislik, 0.04, k + 0.04, cer), P.x, (py0 + py1) / 2, -der / 2 - k / 2));
      const camM = M('#9fb8d0', 'cam', { saydam: 0.12 }).clone(); camM.envMapIntensity = 0.12; const cm = new THREE.Mesh(new THREE.PlaneGeometry(P.genislik, P.yukseklik), camM);   // yansıma zayıf: HDRI'daki güneş camda ikinci güneş olmasın cm.position.set(P.x, (py0 + py1) / 2, -der / 2 - k / 2); cm.castShadow = false; cm.userData.konturYok = true; g.add(cm);
      if (o.perde !== false) for (const s of [-1, 1]) { const p = mesh(boz(new THREE.BoxGeometry(0.32, P.yukseklik + 0.5, 0.06, 6, 12, 1), 0.04, s + 9), M(o.perdeRenk || '#7c8fb8', 'kumas', { iki_yuz: true })); p.position.set(P.x + s * (P.genislik / 2 + 0.12), (py0 + py1) / 2 + 0.1, -der / 2 + 0.1); g.add(p); }
    } else arka(-en / 2, en / 2, 0, h);
    if (o.solDuvar !== false) g.add(yer(kutu(k, h, der, duvar), -en / 2 - k / 2, h / 2, 0));
    if (o.sagDuvar !== false) g.add(yer(kutu(k, h, der, duvar), en / 2 + k / 2, h / 2, 0));
    if (o.tavan !== false) { const tv = kutu(en, 0.05, der, o.tavanDoku ? dokuMalzeme(o.tavanDoku, [en / 2.5, der / 2.5]) : M('#efe8dc', 'siva')); tv.position.y = h + 0.025; g.add(tv); }
    if (o.supurgelik !== false) for (const [w, x, zz, ry] of [[en, 0, -der / 2 + 0.01, 0], [der, -en / 2 + 0.01, 0, Math.PI / 2], [der, en / 2 - 0.01, 0, Math.PI / 2]]) { const s = kutu(w, 0.1, 0.02, M('#f1ece2', 'boya')); s.position.set(x, 0.05, zz); s.rotation.y = ry; g.add(s); }
    return { grup: g, ic: true };
  },
  yatak(o, b) {
    const g = G(), M = b.M, en = o.en || (o.cocuk ? 0.95 : 1.5), boy = o.boy || (o.cocuk ? 1.8 : 2.05), ah = M(o.renk || '#9b6b43', 'ahsap');
    g.add(yer(kutu(en + 0.08, 0.28, boy + 0.06, ah, 0.03), 0, 0.2, 0));
    g.add(yer(kutu(en + 0.12, 0.95, 0.08, ah, 0.04), 0, 0.48, -boy / 2 - 0.03));
    g.add(yer(kutu(en + 0.12, 0.5, 0.07, ah, 0.03), 0, 0.27, boy / 2 + 0.03));
    for (const x of [-1, 1]) for (const zz of [-1, 1]) g.add(yer(kutu(0.07, 0.12, 0.07, ah), x * en / 2, 0.06, zz * boy / 2));
    g.add(yer(kutu(en, 0.18, boy, M('#f3efe8', 'kumas'), 0.07), 0, 0.42, 0));
    g.add(yer(mesh(boz(new RoundedBoxGeometry(en * 0.62, 0.13, 0.38, 3, 0.06), 0.03, 4), M(o.yastikRenk || '#f7f3ea', 'kumas')), 0, 0.57, -boy / 2 + 0.28));
    // yorgan: üstte hafif dalgalı örtü (karakter yatıyorsa altında kabarır: yorgan.kabarik)
    const kab = o.kabarik === true ? 0.24 : (o.kabarik || 0);   // içinde biri yatıyorsa yorgan kabarır (karakteri örter)
    const yg = new THREE.BoxGeometry(en + 0.1, 0.06, boy * 0.68, 16, 1, 14), p = yg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), zz = p.getZ(i), y = p.getY(i), ux = Math.abs(x) / (en / 2 + 0.05);
      const tepe = kab * Math.max(0, 1 - Math.pow(ux / 0.8, 2)) * Math.min(1, (boy * 0.34 - Math.abs(zz)) / 0.15 + 0.4);
      const kenar = ux > 0.96 ? -0.14 : 0;
      p.setY(i, y + kenar + Math.max(0, tepe) + 0.008 * Math.sin(x * 9 + zz * 4));
    }
    yg.computeVertexNormals();
    g.add(yer(mesh(yg, M(o.yorganRenk || '#6f8fc0', 'kumas', { iki_yuz: true })), 0, 0.54, boy * 0.15));
    return { grup: g, ust: 0.52, yastik: [0, 0.6, -boy / 2 + 0.28], boy, en };
  },
  komodin(o, b) { const g = G(), ah = b.M(o.renk || '#a57a52', 'ahsap'); g.add(yer(kutu(0.45, 0.5, 0.4, ah, 0.02), 0, 0.25, 0)); g.add(yer(kutu(0.04, 0.03, 0.02, b.M('#c9a86a', 'metal')), 0, 0.35, 0.21)); return { grup: g, ust: 0.5 }; },
  masa(o, b) {
    const g = G(), ah = b.M(o.renk || '#9a6b45', 'ahsap'), en = o.en || 1.2, der = o.derinlik || 0.7, h = o.yukseklik || 0.75;
    g.add(yer(kutu(en, 0.04, der, ah, 0.01), 0, h - 0.02, 0));
    for (const x of [-1, 1]) for (const zz of [-1, 1]) g.add(yer(kutu(0.05, h - 0.04, 0.05, ah), x * (en / 2 - 0.05), (h - 0.04) / 2, zz * (der / 2 - 0.05)));
    return { grup: g, ust: h };
  },
  sandalye(o, b) {
    const g = G(), ah = b.M(o.renk || '#8a5f3c', 'ahsap');
    g.add(yer(kutu(0.44, 0.04, 0.42, ah, 0.01), 0, 0.45, 0));
    for (const x of [-1, 1]) for (const zz of [-1, 1]) g.add(yer(kutu(0.04, 0.45, 0.04, ah), x * 0.19, 0.225, zz * 0.18));
    for (const x of [-1, 1]) g.add(yer(kutu(0.04, 0.5, 0.04, ah), x * 0.19, 0.7, -0.19));
    g.add(yer(kutu(0.42, 0.18, 0.03, ah, 0.01), 0, 0.85, -0.19));
    return { grup: g, ust: 0.47 };
  },
  kitaplik(o, b) {
    const g = G(), ah = b.M(o.renk || '#7a5236', 'ahsap'), en = o.en || 1.0, h = o.yukseklik || 1.8, r = mulberry(o.tohum || 12);
    g.add(yer(kutu(en, h, 0.04, ah), 0, h / 2, -0.15)); for (const x of [-1, 1]) g.add(yer(kutu(0.04, h, 0.32, ah), x * en / 2, h / 2, 0));
    const raf = Math.round(h / 0.4);
    for (let i = 0; i <= raf; i++) {
      const y = i * h / raf; g.add(yer(kutu(en, 0.03, 0.32, ah), 0, y, 0));
      if (i === raf) break;
      let x = -en / 2 + 0.04;
      while (x < en / 2 - 0.08) { const w = 0.025 + r() * 0.03, kh = 0.2 + r() * 0.1; const c = new THREE.Color().setHSL(r(), 0.35 + r() * 0.3, 0.3 + r() * 0.25); g.add(yer(kutu(w, kh, 0.2, b.M('#' + c.getHexString(), 'kagit')), x + w / 2, y + 0.015 + kh / 2, 0.02)); x += w + 0.004; }
    }
    return { grup: g };
  },
  hali(o, b) { const m = kutu(o.en || 2, 0.015, o.derinlik || 1.4, b.M(o.renk || '#8a4a4a', 'kumas', { doku_tekrar: 4 }), 0.005); m.position.y = 0.008; m.castShadow = false; const g = G(); g.add(m); return { grup: g }; },
  'oyuncak-ayi'(o, b) {
    const g = G(), k = b.M(o.renk || '#a8784a', 'kumas'), s = o.boy || 0.3;
    g.add(yer(mesh(new THREE.SphereGeometry(s * 0.3, 16, 12).scale(1, 1.15, 0.9), k), 0, s * 0.32, 0));
    g.add(yer(mesh(new THREE.SphereGeometry(s * 0.24, 16, 12), k), 0, s * 0.78, 0));
    for (const x of [-1, 1]) { g.add(yer(mesh(new THREE.SphereGeometry(s * 0.09, 10, 8), k), x * s * 0.17, s * 0.98, 0)); g.add(yer(mesh(new THREE.SphereGeometry(s * 0.1, 10, 8).scale(1, 1.4, 1), k), x * s * 0.3, s * 0.4, s * 0.05)); g.add(yer(mesh(new THREE.SphereGeometry(s * 0.11, 10, 8).scale(1, 0.8, 1.3), k), x * s * 0.15, s * 0.08, s * 0.1)); g.add(yer(mesh(new THREE.SphereGeometry(s * 0.025, 8, 6), b.M('#1a1412', 'plastik'), false), x * s * 0.08, s * 0.82, s * 0.21)); }
    g.add(yer(mesh(new THREE.SphereGeometry(s * 0.09, 10, 8), b.M('#d9b48a', 'kumas')), 0, s * 0.72, s * 0.2));
    return { grup: g };
  },
  top(o, b) { const s = o.yaricap || 0.11, m = mesh(new THREE.SphereGeometry(s, 24, 16), b.M(o.renk || '#d9473b', 'kaucuk')); m.position.y = s; const g = G(); g.add(m); return { grup: g, yaricap: s }; },
  balon(o, b) {
    const g = G(), s = o.boy || 0.3;
    g.add(yer(mesh(new THREE.SphereGeometry(s * 0.5, 20, 16).scale(1, 1.18, 1), b.M(o.renk || '#e0413f', 'plastik', { puruz: 0.25 })), 0, s * 0.6, 0));
    g.add(yer(mesh(new THREE.CylinderGeometry(0.003, 0.003, 1.2, 4), b.M('#eeeeee', 'kumas'), false), 0, -0.6, 0));
    return { grup: g };
  },
  'kagit-tekne'(o, b) {
    // katlanmış kâğıt tekne: iki yan yüz, iki uç üçgeni, orta yelken; boy ≈ 0.3 m
    const s = (o.boy || 0.3) / 0.3, g = G(), M = b.M(o.renk || '#f2ead8', 'kagit', { iki_yuz: true });
    const geo = new THREE.BufferGeometry();
    const v = [
      // gövde yan yüzleri (yamuk): alt kenar kısa, üst kenar uzun
      -0.08, 0, 0.05, 0.08, 0, 0.05, 0.15, 0.06, 0.0, -0.08, 0, 0.05, 0.15, 0.06, 0.0, -0.15, 0.06, 0.0,
      -0.08, 0, -0.05, -0.15, 0.06, 0.0, 0.15, 0.06, 0.0, -0.08, 0, -0.05, 0.15, 0.06, 0.0, 0.08, 0, -0.05,
      // taban
      -0.08, 0, -0.05, 0.08, 0, -0.05, 0.08, 0, 0.05, -0.08, 0, -0.05, 0.08, 0, 0.05, -0.08, 0, 0.05,
      // yelken (orta üçgen, iki yüzlü)
      -0.08, 0.06, 0.0, 0.08, 0.06, 0.0, 0.0, 0.17, 0.0,
      // yan kanatlar (yelkenin iki yanına katlanan üçgenler)
      -0.11, 0.06, 0.012, 0.11, 0.06, 0.012, 0.0, 0.13, 0.004, -0.11, 0.06, -0.012, 0.0, 0.13, -0.004, 0.11, 0.06, -0.012,
    ].map(x => x * s);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M); m.castShadow = true; m.receiveShadow = true; m.rotation.y = Math.PI / 2;   // önü +z
    g.add(m);
    return { grup: g, boyut: { boy: 0.3 * s, en: 0.1 * s, batma: 0.012 * s } };
  },
  araba(o, b) {
    const g = G(), M = b.M, govde = M(o.renk || '#c23b32', 'boya', { puruz: 0.3 });
    g.add(yer(kutu(1.7, 0.55, 3.9, govde, 0.12), 0, 0.6, 0));
    g.add(yer(kutu(1.5, 0.5, 2.0, govde, 0.15), 0, 1.1, -0.2));
    g.add(yer(kutu(1.52, 0.38, 1.6, M('#1d2833', 'cam', { saydam: 0.75 }), 0.1), 0, 1.13, -0.2));
    const tekerler = [];
    for (const x of [-0.8, 0.8]) for (const zz of [-1.25, 1.25]) { const t = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 20).rotateZ(Math.PI / 2), M('#1b1b1d', 'kaucuk')); t.position.set(x, 0.33, zz); g.add(t); tekerler.push(t); }
    for (const x of [-0.55, 0.55]) { const f = mesh(new THREE.SphereGeometry(0.09, 10, 8), M('#fff6dc', 'isik', { guc: o.farlar ? 3 : 0.2 }), false); f.position.set(x, 0.68, 1.95); g.add(f); }
    return { grup: g, tekerler, tekerYaricap: 0.33 };
  },
  // dağ silsilesi: sırt gürültüsüyle yükseklik alanı (tek koni değil); tepeler karlı, etek yeşil/kahve
  dag(o, b) {
    const s = o.boy || 30, W = s * (o.genislik || 3.2), D = s * 1.5, td = (o.tohum || 8) * 13.37;
    const geo = new THREE.PlaneGeometry(W, D, 96, 40).rotateX(-Math.PI / 2), p = geo.attributes.position;
    const kaya = new THREE.Color(o.renk || '#5d6b78'), etek = new THREE.Color(o.etekRenk || '#4c5a3a'), kar = new THREE.Color('#eef2f6'), c = new THREE.Color(), renk = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), u = x / (W / 2), v = z / (D / 2);
      const kenar = clamp(1 - Math.hypot(u * 0.95, v * 1.25));
      let sirt = 0, gen = 1, fr = 1.2 / s;
      for (let k = 0; k < 4; k++) { sirt += gen * (1 - Math.abs(gurultu2(x * fr + td, z * fr - td, k + 3))); gen *= 0.5; fr *= 2.1; }
      const h = s * Math.pow(kenar, 1.3) * (0.25 + 0.75 * Math.pow(sirt / 1.875, 2.2));
      p.setY(i, h);
      const y = h / s, egim = 0;
      c.copy(etek).lerp(kaya, clamp((y - 0.12) * 4 + egim));
      if (o.kar !== false) c.lerp(kar, clamp((y - 0.55) * 7));
      renk.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3));
    geo.computeVertexNormals();
    const mat = b.M('#ffffff', 'tas', { koseli: true }).clone(); mat.vertexColors = true;
    const m = mesh(geo, mat, false); m.position.y = -0.5; m.receiveShadow = false; m.userData.konturYok = true;
    const g = G(); g.add(m); return { grup: g };
  },
  // fon: yapay zekâ görseli ya da fotoğraf → 2.5B kabartmalı arka plan. Derinlik haritası (beyaz = yakın) düzlemi kameraya
  // doğru kabartır; kamera hareket edince paralaks oluşur. Ön plandaki 3B nesneler, ışık ve hava fonun önünde oynar.
  fon(o, b) {
    // Sahneyi saran silindir yüzeyi (panorama): yarıçap = fonun sahne merkezine uzaklığı. Resim kenarlarda ayna yansımasıyla
    // üç kat genişletilir → kamera yana kaysa da dönse de fonun kenarı görünmez. Derinlik silindirin içine doğru kabartır.
    const im = o._resim, asp = im.width / im.height, H = o.yukseklik || 18, W = H * asp, kab = o.kabartma ?? H * 0.45;
    const R = o.yaricap ?? Math.max(8, Math.hypot(o.konum ? o.konum[0] : 0, o.konum ? o.konum[o.konum.length - 1] : 20));
    const sx = 200, sy = Math.max(2, Math.round(200 / asp)), KAT = 3;
    const geo = new THREE.PlaneGeometry(W * KAT, H, sx * KAT, sy);
    let px = null;
    if (o._derinlik) {
      const cv = document.createElement('canvas'); cv.width = sx + 1; cv.height = sy + 1;
      const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(o._derinlik, 0, 0, sx + 1, sy + 1);
      px = cx.getImageData(0, 0, sx + 1, sy + 1).data;
    }
    const p = geo.attributes.position, uv = geo.attributes.uv, n = sx * KAT + 1;
    for (let k = 0; k < p.count; k++) {
      const sut = k % n, sat = Math.floor(k / n);   // PlaneGeometry: satır satır, üstten
      const u = uv.getX(k) * KAT - (KAT - 1) / 2;   // -1…2
      uv.setX(k, u);
      const m = u < 0 ? -u : u > 1 ? 2 - u : u;      // ayna
      const d = px ? Math.pow(px[(sat * (sx + 1) + Math.round(m * sx)) * 4] / 255, o.egri ?? 1.6) * kab : 0;
      const th = p.getX(k) / R, r = R - d;
      p.setX(k, r * Math.sin(th)); p.setZ(k, R - r * Math.cos(th));
    }
    geo.computeVertexNormals();
    const tex = new THREE.Texture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.MirroredRepeatWrapping; tex.anisotropy = 4; tex.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({ map: tex, fog: !!o.sis, side: THREE.DoubleSide, color: new THREE.Color(1, 1, 1).multiplyScalar(o.parlaklik ?? 1) });
    const m = new THREE.Mesh(geo, mat); m.position.y = H / 2 + (o.taban ?? -0.5); m.castShadow = false; m.receiveShadow = false; m.userData.konturYok = true;
    const g = G(); g.add(m); return { grup: g, asili: true };
  },
  bulut(o, b) {
    const g = G(), r = mulberry(o.tohum || 6), s = o.boy || 3, mat = b.M(o.renk || '#ffffff', 'kumas');
    for (let i = 0; i < 6; i++) g.add(yer(mesh(new THREE.SphereGeometry(s * (0.25 + r() * 0.2), 16, 12), mat, false), (i - 2.5) * s * 0.22, r() * s * 0.15, (r() - 0.5) * s * 0.2));
    return { grup: g };
  },
  // ---- Hazır model (Poly Haven CC0 ya da film klasöründeki .glb) ----
  // kaynak: "polyhaven:<id>" (katalog: ortak/varlik/polyhaven.json). Model zemine oturtulur ve ortalanır; ön yüz +z.
  // ust (oturak/tabla yüksekliği) modelin ortasından aşağı ışınla ölçülür: koltukta oturak, masada tabla.
  model(o, b) {
    const m = hazir(modelYolu(o.kaynak)).scene.clone(true);
    m.traverse(c => {
      if (!c.isMesh) return;
      c.castShadow = o.golge !== false; c.receiveShadow = true;
      if (o.renk && c.material) { c.material = c.material.clone(); c.material.color.set(o.renk); }
    });
    const g = G(); g.add(m);
    m.updateMatrixWorld(true);
    let kt = new THREE.Box3().setFromObject(m), sz = kt.getSize(new THREE.Vector3());
    if (o.boy) { m.scale.multiplyScalar(o.boy / Math.max(sz.y, 1e-3)); m.updateMatrixWorld(true); kt = new THREE.Box3().setFromObject(m); sz = kt.getSize(new THREE.Vector3()); }
    const mr = kt.getCenter(new THREE.Vector3());
    m.position.x -= mr.x; m.position.z -= mr.z; m.position.y -= kt.min.y;
    g.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, sz.y + 1, sz.z * 0.12), new THREE.Vector3(0, -1, 0));
    const vur = ray.intersectObject(m, true).find(h => h.object.visible);
    return { grup: g, ust: o.ust ?? (vur ? vur.point.y : sz.y), yukseklik: sz.y, boyut: { boy: Math.max(sz.x, sz.z), en: Math.min(sz.x, sz.z) } };
  },
  // ---- İlkel şekiller (kaçış kapısı) ----
  kutu(o, b) { const [w, h, d] = o.olcu || [1, 1, 1]; const m = kutu(w, h, d, b.M(o.renk || '#bbbbbb', o.malzeme || 'boya'), o.yuvarlak || 0); m.position.y = h / 2; const g = G(); g.add(m); return { grup: g }; },
  kure(o, b) { const r = o.yaricap || 0.5, m = mesh(new THREE.SphereGeometry(r, 32, 24), b.M(o.renk || '#bbbbbb', o.malzeme || 'boya')); m.position.y = r; const g = G(); g.add(m); return { grup: g }; },
  silindir(o, b) { const r = o.yaricap || 0.3, h = o.yukseklik || 1, m = mesh(new THREE.CylinderGeometry(o.ustYaricap ?? r, r, h, 32), b.M(o.renk || '#bbbbbb', o.malzeme || 'boya')); m.position.y = h / 2; const g = G(); g.add(m); return { grup: g }; },
};
export const NESNE_TURLERI = Object.keys(NESNELER);

export function nesneYap(o, baglam) {
  const f = NESNELER[o.tur];
  if (!f) hata(`nesne "${o.ad || '?'}": bilinmeyen tür "${o.tur}". Seçenekler: ${NESNE_TURLERI.join(', ')} (karakterler "karakterler" listesinde tanımlanır)`);
  return f(o, baglam);
}
