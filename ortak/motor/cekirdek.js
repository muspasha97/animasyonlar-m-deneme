// Film motoru · çekirdek: render, son işlem (alan derinliği, parlama, renk düzenleme, vinyet, gren), malzemeler.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mulberry, hata } from './temel.js';

// Görsel modlar. Her değer film tanımındaki `gorunum: {…}` ile ezilebilir.
export const MODLAR = {
  sinematik: {
    ton: 'aces', pozlama: 1.0, golge: 'yumusak', parlama: 0.55, parlamaYaricap: 0.55, parlamaEsik: 0.85,
    alanDerinligi: 0.55, gren: 0.045, vinyet: 0.45, sapma: 0.0012, doygunluk: 1.0, kontrast: 1.06,
    golgeTon: [0.0, 0.012, 0.03], isikTon: [0.03, 0.012, -0.01], sicaklik: 0, kontur: 0, malzeme: 'pbr', lens: 40,
    el: 0.22, sinemaskop: 0, cimen: 1, doku: 1, hava: 1, dolgu: 0.12,
  },
  'cizgi-film': {
    ton: 'notr', pozlama: 1.05, golge: 'sert', parlama: 0.22, parlamaYaricap: 0.35, parlamaEsik: 0.92,
    alanDerinligi: 0, gren: 0, vinyet: 0.16, sapma: 0, doygunluk: 1.12, kontrast: 1.03,
    golgeTon: [0.01, 0.0, 0.03], isikTon: [0.02, 0.01, 0], sicaklik: 0, kontur: 1, malzeme: 'toon', lens: 35,
    el: 0, sinemaskop: 0, cimen: 0.6, doku: 0, hava: 0.8, dolgu: 0.7,
  },
  basit: {
    ton: 'notr', pozlama: 1.0, golge: 'yumusak', parlama: 0, parlamaYaricap: 0, parlamaEsik: 1,
    alanDerinligi: 0, gren: 0, vinyet: 0.08, sapma: 0, doygunluk: 1.0, kontrast: 1.0,
    golgeTon: [0, 0, 0], isikTon: [0, 0, 0], sicaklik: 0, kontur: 0, malzeme: 'duz', lens: 35,
    el: 0, sinemaskop: 0, cimen: 0, doku: 0, hava: 0.6, dolgu: 0.4,
  },
};
const TONLAR = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping, notr: THREE.NeutralToneMapping, yok: THREE.NoToneMapping };

export function modAyari(mod, gorunum = {}, ornek = null) {
  let temel = mod;
  if (mod === 'ornek') temel = (ornek && ornek.temel) || 'sinematik';
  const m = MODLAR[temel] || hata(`bilinmeyen mod "${mod}". Seçenekler: ${Object.keys(MODLAR).join(', ')}, ornek`);
  return { ...m, ...((ornek && ornek.gorunum) || {}), ...gorunum, mod: temel };
}

// ---------- Son işlem: renk düzenleme + vinyet + gren + renk sapması + sinemaskop + kararma ----------
const SON_SHADER = {
  uniforms: {
    tDiffuse: { value: null }, zaman: { value: 0 }, gren: { value: 0 }, vinyet: { value: 0 }, sapma: { value: 0 },
    doygunluk: { value: 1 }, kontrast: { value: 1 }, sicaklik: { value: 0 }, golgeTon: { value: new THREE.Vector3() },
    isikTon: { value: new THREE.Vector3() }, bant: { value: 0 }, karartma: { value: 0 }, karartmaRenk: { value: new THREE.Vector3() },
    cozunurluk: { value: new THREE.Vector2(1920, 1080) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float zaman, gren, vinyet, sapma, doygunluk, kontrast, sicaklik, bant, karartma;
    uniform vec3 golgeTon, isikTon, karartmaRenk; uniform vec2 cozunurluk; varying vec2 vUv;
    float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec2 d = vUv - 0.5; float r = length(d * vec2(cozunurluk.x / cozunurluk.y, 1.0)) ;
      vec3 c;
      if (sapma > 0.0) { c.r = texture2D(tDiffuse, vUv - d * sapma * 2.0).r; c.g = texture2D(tDiffuse, vUv).g; c.b = texture2D(tDiffuse, vUv + d * sapma * 2.0).b; }
      else c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, doygunluk);
      c = (c - 0.5) * kontrast + 0.5;
      c += golgeTon * (1.0 - smoothstep(0.0, 0.55, l)) + isikTon * smoothstep(0.45, 1.0, l);
      c *= vec3(1.0 + sicaklik * 0.08, 1.0 + sicaklik * 0.01, 1.0 - sicaklik * 0.08);
      c *= 1.0 - vinyet * smoothstep(0.35, 1.05, r);
      if (gren > 0.0) { vec2 p = floor(vUv * cozunurluk); float g = h12(p + fract(zaman * 7.13) * 917.0) + h12(p * 1.7 + fract(zaman * 3.71) * 431.0) - 1.0; c += g * gren * (1.0 - 0.6 * l); }
      if (vUv.y < bant || vUv.y > 1.0 - bant) c = vec3(0.0);
      c = mix(c, karartmaRenk, clamp(karartma, 0.0, 1.0));
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

export function cekirdekKur({ tuval, w, h, ayar, sahne, kamera }) {
  const renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = TONLAR[ayar.ton] ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = ayar.pozlama;
  renderer.shadowMap.enabled = ayar.golge !== 'yok';
  renderer.shadowMap.type = ayar.golge === 'sert' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  composer.setSize(w, h);
  composer.addPass(new RenderPass(sahne, kamera));
  // temizleme: yazılım GPU'sunda (SwiftShader) çok parlak/düşük pürüzlü yüzeyler tek pikselde NaN/Inf üretebilir;
  // bloom ve bulanıklık o pikseli ekranın yarısını kaplayan beyaz bir lekeye yayar (E23). Son işlemlerden önce sınırla.
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
        gl_FragColor = vec4(clamp(c.rgb, 0.0, 64.0), clamp(c.a, 0.0, 1.0)); }`,
  }));
  let bokeh = null, bloom = null;
  if (ayar.alanDerinligi > 0) {
    bokeh = new BokehPass(sahne, kamera, { focus: 5, aperture: 0.0002, maxblur: 0.006 });
    // BokehPass odak için sahneyi derinlik malzemesiyle yeniden çizer. Noktalar (yaprak, kar, toz) bu malzemede
    // gl_PointSize almaz → SwiftShader'da tanımsız boyut, her çizimde farklı piksel (E08). Noktalar, çizgiler ve
    // saydam nesneler (ışık hüzmesi, yağmur) derinliğe yazılmamalı: bu geçişte gizlenir, renkleri RenderPass'ten gelir.
    const bokehRender = bokeh.render.bind(bokeh), gizli = [];
    bokeh.render = (...a) => {
      sahne.traverse(o => { if (o.visible && (o.isPoints || o.isLine || (o.isMesh && o.material && o.material.transparent))) { o.visible = false; gizli.push(o); } });
      try { bokehRender(...a); } finally { for (const o of gizli) o.visible = true; gizli.length = 0; }
    };
    composer.addPass(bokeh);
  }
  if (ayar.parlama > 0) {
    bloom = new UnrealBloomPass(new THREE.Vector2(w, h), ayar.parlama, ayar.parlamaYaricap, ayar.parlamaEsik);
    composer.addPass(bloom);
  }
  composer.addPass(new OutputPass());
  const son = new ShaderPass(SON_SHADER);
  const U = son.uniforms;
  U.gren.value = ayar.gren; U.vinyet.value = ayar.vinyet; U.sapma.value = ayar.sapma;
  U.doygunluk.value = ayar.doygunluk; U.kontrast.value = ayar.kontrast; U.sicaklik.value = ayar.sicaklik;
  U.golgeTon.value.fromArray(ayar.golgeTon); U.isikTon.value.fromArray(ayar.isikTon);
  U.cozunurluk.value.set(w, h);
  U.bant.value = ayar.sinemaskop ? Math.max(0, (1 - (w / h) / 2.39) / 2) : 0;
  composer.addPass(son);

  return {
    renderer, composer,
    // her karede: odak (m), kararma, zaman
    ciz({ t, odak, karartma = 0, karartmaRenk = [0, 0, 0], alanDerinligi = ayar.alanDerinligi }) {
      U.zaman.value = t;
      U.karartma.value = karartma;
      U.karartmaRenk.value.fromArray(karartmaRenk);
      if (bokeh) {
        bokeh.uniforms.focus.value = Math.max(0.2, odak);
        // açıklık: odak uzaklığına göre ölçeklenir → yakın çekimde arka plan daha çok bulanır
        bokeh.uniforms.aperture.value = alanDerinligi * 0.00055 / Math.max(0.6, Math.sqrt(odak));
        bokeh.uniforms.maxblur.value = 0.003 + 0.0025 * alanDerinligi;
        bokeh.enabled = alanDerinligi > 0;
      }
      composer.render(0);   // deltaTime açıkça verilir: aksi hâlde composer saat (performance.now) okur
    },
  };
}

// ---------- Prosedürel dokular (tohumlu, kurulumda bir kez) ----------
function dokuTuvali(tur, boyut = 256) {
  const c = document.createElement('canvas'); c.width = c.height = boyut;
  const g = c.getContext('2d'), r = mulberry({ ahsap: 11, kumas: 23, kagit: 37, tas: 51, sıva: 67 }[tur] || 79);
  const img = g.createImageData(boyut, boyut), d = img.data;
  const deger = (x, y) => {
    if (tur === 'ahsap') { const k = Math.sin((x * 0.06 + Math.sin(y * 0.02) * 3 + Math.sin(y * 0.11) * 0.6) * 2.4); return 0.86 + 0.08 * k + 0.05 * (r() - 0.5); }
    if (tur === 'kumas') return 0.9 + 0.05 * Math.sin(x * 1.6) * Math.sin(y * 1.6) + 0.06 * (r() - 0.5);
    if (tur === 'kagit') return 0.93 + 0.07 * (r() - 0.5);
    return 0.84 + 0.16 * (r() - 0.5);   // taş, sıva, toprak
  };
  for (let y = 0; y < boyut; y++) for (let x = 0; x < boyut; x++) {
    const v = Math.max(0, Math.min(1, deger(x, y))) * 255, i = (y * boyut + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (tur === 'tas' || tur === 'siva') {   // birkaç yumuşak leke
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.04})`; g.beginPath(); g.arc(r() * boyut, r() * boyut, 6 + r() * 26, 0, 6.3); g.fill(); }
  }
  return c;
}
const dokuOnbellek = {};
function doku(tur, tekrar = 2) {
  const k = tur + tekrar;
  if (!dokuOnbellek[k]) {
    const t = new THREE.CanvasTexture(dokuTuvali(tur));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(tekrar, tekrar); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    dokuOnbellek[k] = t;
  }
  return dokuOnbellek[k];
}

// ---------- Malzemeler ----------
export const MALZEME_TURLERI = {
  boya: { p: 0.62, m: 0 }, plastik: { p: 0.35, m: 0 }, metal: { p: 0.32, m: 1 }, krom: { p: 0.12, m: 1 },
  ahsap: { p: 0.72, m: 0, doku: 'ahsap' }, kumas: { p: 0.95, m: 0, doku: 'kumas' }, kagit: { p: 0.88, m: 0, doku: 'kagit' },
  tas: { p: 0.9, m: 0, doku: 'tas' }, siva: { p: 0.92, m: 0, doku: 'tas' }, toprak: { p: 1, m: 0, doku: 'tas' }, cim: { p: 0.9, m: 0 },
  yaprak: { p: 0.75, m: 0 }, cilt: { p: 0.55, m: 0 }, sac: { p: 0.5, m: 0 }, cam: { p: 0.04, m: 0, saydam: 0.28 },
  seramik: { p: 0.22, m: 0 }, kaucuk: { p: 0.85, m: 0 }, kar: { p: 0.75, m: 0 }, su: { p: 0.05, m: 0 }, isik: { isik: true },
};
let toonGrad = null;
function toonGradyan() {
  if (!toonGrad) {
    const veri = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
    toonGrad = new THREE.DataTexture(veri, 3, 1, THREE.RGBAFormat);
    toonGrad.minFilter = toonGrad.magFilter = THREE.NearestFilter; toonGrad.needsUpdate = true;
  }
  return toonGrad;
}

// M(renk, tür, ek) → mod'a uygun malzeme (önbellekli). ek: { guc (ışık), saydam, puruz, metal, iki_yuz, doku_tekrar }
export function malzemeFabrikasi(ayar) {
  const onbellek = new Map();
  return function M(renk = '#cccccc', tur = 'boya', ek = {}) {
    const T = MALZEME_TURLERI[tur] || hata(`bilinmeyen malzeme türü "${tur}". Seçenekler: ${Object.keys(MALZEME_TURLERI).join(', ')}`);
    const anahtar = JSON.stringify([renk, tur, ek]);
    if (onbellek.has(anahtar)) return onbellek.get(anahtar);
    const renkO = new THREE.Color(renk);
    const yan = ek.iki_yuz ? THREE.DoubleSide : THREE.FrontSide;
    let m;
    if (T.isik) {
      const guc = ek.guc ?? 4;
      if (ayar.malzeme === 'duz') m = new THREE.MeshBasicMaterial({ color: renkO.clone().multiplyScalar(Math.min(guc, 1.5)), side: yan });
      else m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: renkO, emissiveIntensity: guc, roughness: 1, side: yan });
    } else if (ayar.malzeme === 'toon') {
      m = new THREE.MeshToonMaterial({ color: renkO, gradientMap: toonGradyan(), side: yan });
    } else if (ayar.malzeme === 'duz') {
      m = new THREE.MeshLambertMaterial({ color: renkO, flatShading: !!ek.koseli, side: yan });
    } else {
      m = new THREE.MeshStandardMaterial({ color: renkO, roughness: ek.puruz ?? T.p, metalness: ek.metal ?? T.m, side: yan, flatShading: !!ek.koseli });
      if (T.doku && ayar.doku) {
        m.map = doku(T.doku, ek.doku_tekrar || 2);
        m.bumpMap = m.map; m.bumpScale = tur === 'kumas' ? 0.6 : tur === 'ahsap' ? 0.8 : 1.2;
      }
    }
    const saydam = ek.saydam ?? T.saydam;
    if (saydam !== undefined) { m.transparent = true; m.opacity = saydam; m.depthWrite = false; }
    m.userData.tur = tur;
    onbellek.set(anahtar, m);
    return m;
  };
}

// ---------- Çizgi film konturu: ters gövde (ekranda sabit kalınlık) ----------
export function konturMalzemesi(renk = '#1c1a24', kalinlik = 0.0021) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(renk), side: THREE.BackSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.kalinlik = { value: kalinlik };
    sh.vertexShader = 'uniform float kalinlik;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
      vec3 nV = normalize(normalMatrix * objectNormal);
      mvPosition.xyz += nV * kalinlik * max(0.5, -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return m;
}
export function konturEkle(kok, malzeme) {
  const ekle = [];
  kok.traverse(o => {
    if (!o.isMesh || o.userData.konturYok || o.userData.kontur) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || mat.transparent || mat.userData?.tur === 'isik' || mat.isMeshBasicMaterial) return;
    ekle.push(o);
  });
  for (const o of ekle) {
    const k = new THREE.Mesh(o.geometry, malzeme);
    k.userData.kontur = true; k.castShadow = false; k.receiveShadow = false; k.raycast = () => {};
    o.add(k);
  }
}
