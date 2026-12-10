// Film motoru · temel yardımcılar (saf JS; three.js'ye bağlı değil, node'da da çalışır).
// Her şey belirlenimcidir: rastgelelik yalnızca tohumlu (mulberry, hash).

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => (b === a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const eio = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const sio = t => { t = clamp(t); return -(Math.cos(Math.PI * t) - 1) / 2; };   // sinüs giriş-çıkış (kamera için yumuşak)
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export const ei = t => Math.pow(clamp(t), 3);
export const rad = d => (d * Math.PI) / 180;
export const der = r => (r * 180) / Math.PI;
export const v3 = (x = 0, y = 0, z = 0) => [x, y, z];
export const topla = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const cikar = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const carp = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const uzunluk = a => Math.hypot(a[0], a[1], a[2]);
export const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const normal = a => { const l = uzunluk(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
// yumuşak gürültü, −1…1; tohum farklı eğriler verir
export function gurultu(x, tohum = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + tohum * 101.3), hash(i + 1 + tohum * 101.3), u) * 2 - 1;
}
// birkaç oktav gürültü (el kamerası, rüzgâr, titreme)
export const fbm = (x, tohum = 0) => 0.6 * gurultu(x, tohum) + 0.3 * gurultu(x * 2.13, tohum + 7) + 0.1 * gurultu(x * 4.7, tohum + 13);
// 2B değer gürültüsü (zemin tepeleri)
export function gurultu2(x, z, tohum = 0) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const h = (a, b) => hash(a * 157.31 + b * 311.7 + tohum * 71.7);
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(h(ix, iz), h(ix + 1, iz), ux), lerp(h(ix, iz + 1), h(ix + 1, iz + 1), ux), uz) * 2 - 1;
}

// Eğri adları (senaryo dili → fonksiyon)
export const EGRILER = {
  dogrusal: t => clamp(t), yumusak: eio, sinus: sio, hizlan: ei, yavasla: eo, ss,
  yay: t => { t = clamp(t); return 1 - Math.exp(-6 * t) * Math.cos(9 * t); },
  geri: t => { t = clamp(t) - 1; return 1 + t * t * (2.7 * t + 1.7); },
};
export function egri(ad) {
  if (typeof ad === 'function') return ad;
  const f = EGRILER[ad || 'yumusak'];
  if (!f) throw new Error(`Bilinmeyen eğri "${ad}". Seçenekler: ${Object.keys(EGRILER).join(', ')}`);
  return f;
}

// Monoton kübik ara değer (Fritsch–Carlson): aşma yapmaz
export function monoton(anahtar) {
  const n = anahtar.length, xs = anahtar.map(k => k[0]), ys = anahtar.map(k => k[1]);
  if (n === 1) return () => ys[0];
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i] || 1e-9));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return t => {
    if (t <= xs[0]) return ys[0];
    if (t >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (t > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (t - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

// Anahtar kareler: [[t, değer], …]; değer sayı ya da dizi. Anahtarlar arası `egri` ile geçilir, uçlarda tutulur.
export function anahtarlar(liste, egriAdi = 'yumusak') {
  if (!Array.isArray(liste) || !liste.length) throw new Error('anahtarlar: en az bir [t, değer] gerekli');
  const k = [...liste].sort((a, b) => a[0] - b[0]), e = egri(egriAdi);
  return t => {
    if (t <= k[0][0]) return k[0][1];
    if (t >= k[k.length - 1][0]) return k[k.length - 1][1];
    let i = 0; while (t > k[i + 1][0]) i++;
    const u = e(seg(t, k[i][0], k[i + 1][0])), a = k[i][1], b = k[i + 1][1];
    return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], u)) : (typeof a === 'number' ? lerp(a, b, u) : (u < 0.5 ? a : b));
  };
}

// Basamak: [[t, değer], …] → t anındaki son değer (ifade, durum adı gibi sayı olmayan şeyler)
export function basamak(liste, varsayilan = null) {
  const k = [...(liste || [])].sort((a, b) => a[0] - b[0]);
  return t => { let v = varsayilan; for (const [a, d] of k) if (t >= a) v = d; return v; };
}

// Açıyı −π…π aralığına getirir; iki açı arasında kısa yoldan ara değer
export const aciSar = a => Math.atan2(Math.sin(a), Math.cos(a));
export const aciLerp = (a, b, t) => a + aciSar(b - a) * t;

export function hata(mesaj) { throw new Error('[motor] ' + mesaj); }
