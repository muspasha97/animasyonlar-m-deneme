// Film motoru · varlık yükleyici: glTF/GLB modeller, dokular, HDRI ve JSON. Nesne/karakter kurucuları eşzamanlıdır;
// bu yüzden film kurulurken gereken her şey ÖNCE yüklenir (onYukle), sonra hazir()'dan eşzamanlı alınır.
// Kaynaklar: /ortak/varlik/insan/ (Quaternius CC0, repoda), /ortak/ph/ (Poly Haven CC0, hat render öncesi indirir).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { hata } from './temel.js';

const sozler = new Map();   // url → Promise
const hazirlar = new Map(); // url → sonuç

const gltfY = new GLTFLoader(), dokuY = new THREE.TextureLoader(), hdrY = new RGBELoader();

function yukle(url, f) {
  if (!sozler.has(url)) sozler.set(url, f().then(s => { hazirlar.set(url, s); return s; }));
  return sozler.get(url);
}
const sozVer = (yukleyici, url, ne) => new Promise((ok, hayir) => yukleyici.load(url, ok, undefined,
  () => hayir(new Error(`[motor] ${ne} yüklenemedi: "${url}"`))));

export const gltfYukle = url => yukle(url, () => sozVer(gltfY, url, 'model'));
export const hdrYukle = url => yukle(url, () => sozVer(hdrY, url, 'HDRI'));
export const jsonYukle = url => yukle(url, () => fetch(url).then(r => { if (!r.ok) throw new Error(`[motor] dosya yüklenemedi: "${url}"`); return r.json(); }));
export function dokuYukle(url, { srgb = true, tekrar = null } = {}) {
  return yukle(url, () => sozVer(dokuY, url, 'doku').then(t => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (tekrar) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = 4;
    return t;
  }));
}
export function hazir(url) {
  if (!hazirlar.has(url)) hata(`varlık önceden yüklenmemiş: "${url}" (motor hatası)`);
  return hazirlar.get(url);
}

// ---------- adlar → yollar ----------
export function modelYolu(kaynak) {
  if (typeof kaynak !== 'string' || !kaynak) hata('model: kaynak gerekli (ör. "polyhaven:sofa_02")');
  const m = kaynak.match(/^polyhaven:([a-z0-9_]+)$/i);
  if (m) return `/ortak/ph/${m[1]}/${m[1]}_1k.gltf`;
  if (/^[\w./-]+\.(glb|gltf)$/i.test(kaynak)) return kaynak;   // film klasöründeki dosya
  hata(`model: kaynak "${kaynak}" anlaşılmadı. Biçim: "polyhaven:<id>" (katalog: ortak/varlik/polyhaven.json) ya da "dosya.glb"`);
}
export const hdriYolu = id => ({ hdr: `/ortak/ph/hdri/${id}_1k.hdr`, jpg: `/ortak/ph/hdri/${id}.jpg` });
export const dokuYolu = id => ({ diff: `/ortak/ph/doku/${id}/diff.jpg`, nor: `/ortak/ph/doku/${id}/nor_gl.jpg`, arm: `/ortak/ph/doku/${id}/arm.jpg` });

// ---------- Poly Haven yüzey dokusu → malzeme ----------
// arm = ambient occlusion (r) + roughness (g) + metalness (b)
export function dokuMalzeme(id, tekrar = [1, 1], ek = {}) {
  const y = dokuYolu(id);
  const kopya = (t, srgb) => { const k = t.clone(); k.wrapS = k.wrapT = THREE.RepeatWrapping; k.repeat.set(tekrar[0], tekrar[1]); k.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; k.needsUpdate = true; return k; };
  const arm = kopya(hazir(y.arm), false);
  return new THREE.MeshStandardMaterial({ map: kopya(hazir(y.diff), true), normalMap: kopya(hazir(y.nor), false), aoMap: arm, roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 1, ...ek });
}

// ---------- film tanımından gereken her şeyi önceden yükle ----------
// S.nesneler (tur:'model', oda zeminDoku/duvarDoku/tavanDoku, herhangi bir *Doku alanı), S.gok.hdri, S.karakterler (model alanı olan)
export async function onYukle(S, insanListesi) {
  const isler = [];
  for (const o of S.nesneler || []) {
    if (o.tur === 'model') isler.push(gltfYukle(modelYolu(o.kaynak)));
    for (const [k, v] of Object.entries(o)) if (/doku$/i.test(k) && typeof v === 'string' && /^[a-z0-9_]+$/.test(v)) {
      const y = dokuYolu(v); isler.push(dokuYukle(y.diff), dokuYukle(y.nor, { srgb: false }), dokuYukle(y.arm, { srgb: false }));
    }
  }
  if (S.gok && S.gok.hdri) { const y = hdriYolu(S.gok.hdri); isler.push(hdrYukle(y.hdr)); if (S.gok.arkaplan !== false) isler.push(dokuYukle(y.jpg)); }
  for (const u of insanListesi || []) isler.push(u.endsWith('.json') ? jsonYukle(u) : u.endsWith('.jpg') ? dokuYukle(u) : gltfYukle(u));
  await Promise.all(isler);
}
