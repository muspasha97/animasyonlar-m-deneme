// Film motoru · fizik (saf JS). Her benzetim KURULUMDA sabit adımla bir kez çalışır, kayıt tutulur;
// render(t) yalnızca kayıttan okur (ara değerle). Böylece kare kare belirlenimci ve geriye sarılabilir.
import { clamp, lerp, aciSar, hata } from './temel.js';

// Genel benzetim: durum0 sayısal alanlardan oluşan bir nesne; adim(durum, t, dt) durumu yerinde günceller.
// Dönen fonksiyon t → durum (kayıtlar arası doğrusal ara değer). Açılar sarılmamış saklanmalı (sürekli).
export function benzet({ sure, dt = 1 / 240, kayit = 1 / 120, durum0, adim, olay }) {
  if (!(sure > 0)) hata('benzet: sure > 0 olmalı');
  const s = { ...durum0 }, anahtar = Object.keys(durum0), kayitlar = [], olaylar = [];
  const kaydet = () => kayitlar.push(anahtar.map(k => s[k]));
  kaydet();
  const n = Math.ceil(sure / dt), her = Math.max(1, Math.round(kayit / dt));
  for (let i = 1; i <= n; i++) {
    adim(s, (i - 1) * dt, dt, olaylar);
    if (i % her === 0) kaydet();
  }
  if (n % her) kaydet();
  const adimS = her * dt;
  const f = t => {
    const x = clamp(t / adimS, 0, kayitlar.length - 1), i = Math.min(Math.floor(x), kayitlar.length - 2), u = x - i;
    const a = kayitlar[Math.max(0, i)], b = kayitlar[Math.max(0, i) + 1] || a, o = {};
    anahtar.forEach((k, j) => { o[k] = lerp(a[j], b[j], u); });
    return o;
  };
  f.olaylar = olaylar;
  return f;
}

// Yüzen cisim (kâğıt tekne, sandal, yaprak, şişe): suyun yüksekliği ve akıntısıyla.
//  su.yukseklik(x, z, t) → y ;  su.akinti(x, z, t) → [vx, vz] (m/sn)
//  Yatay: hız akıntıya doğru sürüklenir (eylemsizlik: surukleme 1/sn). Yön: uzun gövde akıntıya hizalanır.
//  Dikey: gövdenin dört noktasındaki ortalama su yüksekliği; yunuslama ve yalpa dalga eğiminden, yay-sönümle.
//  sinir(x, z) → null ya da { nx, nz, d } (d: duvarın içine taşma, n: içeri bakan normal) → kıyıya çarpıp sekme.
export function yuzen({ su, baslangic = [0, 0], yon0 = 0, sure, boy = 0.3, en = 0.15, batma = 0.02, surukleme = 0.9,
  hizalanma = 2.2, ruzgar = [0, 0], ruzgarEtki = 0.04, sinir = null, dt = 1 / 240 }) {
  if (!su || typeof su.yukseklik !== 'function') hata('yuzen: su.yukseklik(x, z, t) gerekli (su: {...} tanımla)');
  const akinti = su.akinti || (() => [0, 0]);
  const ilk = akinti(baslangic[0], baslangic[1], 0);
  return benzet({
    sure, dt,
    durum0: { x: baslangic[0], z: baslangic[1], vx: ilk[0], vz: ilk[1], yon: yon0, w: 0, y: su.yukseklik(baslangic[0], baslangic[1], 0) - batma, vy: 0, egim: 0, ve: 0, yatma: 0, vyt: 0 },
    adim(s, t, h, olaylar) {
      const [ax, az] = akinti(s.x, s.z, t);
      const hx = ax + ruzgar[0] * ruzgarEtki, hz = az + ruzgar[1] * ruzgarEtki;
      s.vx += (hx - s.vx) * surukleme * h; s.vz += (hz - s.vz) * surukleme * h;
      s.x += s.vx * h; s.z += s.vz * h;
      if (sinir) {
        const c = sinir(s.x, s.z);
        if (c && c.d > 0) {
          s.x += c.nx * c.d; s.z += c.nz * c.d;
          const vn = s.vx * c.nx + s.vz * c.nz;
          if (vn < 0) { s.vx -= 1.3 * vn * c.nx; s.vz -= 1.3 * vn * c.nz; s.w += 3 * vn; if (-vn > 0.08) olaylar.push({ t, tur: 'carpma', hiz: -vn }); }
        }
      }
      // yön: gövde, akıntıya göre bağıl suyun yönüne hizalanır (yon = baş yönü, atan2(dx, dz))
      const sp = Math.hypot(ax, az);
      if (sp > 1e-4) {
        const hedef = Math.atan2(ax, az);
        const fark = aciSar(hedef - s.yon);
        s.w += (hizalanma * fark * Math.min(1, sp * 4) - 1.6 * s.w) * h;
      } else s.w -= 1.6 * s.w * h;
      s.yon += s.w * h;
      // dikey ve eğimler: gövdenin baş, kıç, iskele, sancak noktaları
      const fx = Math.sin(s.yon), fz = Math.cos(s.yon), rx = fz, rz = -fx;
      const yb = su.yukseklik(s.x + fx * boy / 2, s.z + fz * boy / 2, t), yk = su.yukseklik(s.x - fx * boy / 2, s.z - fz * boy / 2, t);
      const yi = su.yukseklik(s.x - rx * en / 2, s.z - rz * en / 2, t), ys = su.yukseklik(s.x + rx * en / 2, s.z + rz * en / 2, t);
      const hedefY = (yb + yk + yi + ys) / 4 - batma;
      s.vy += (60 * (hedefY - s.y) - 11 * s.vy) * h; s.y += s.vy * h;
      const hedefE = Math.atan2(yb - yk, boy), hedefYt = Math.atan2(yi - ys, en);
      s.ve += (45 * (hedefE - s.egim) - 9 * s.ve) * h; s.egim += s.ve * h;
      s.vyt += (45 * (hedefYt - s.yatma) - 7 * s.vyt) * h; s.yatma += s.vyt * h;
    },
  });
}

// Düşen ve seken cisim (top, kutu, elma): yerçekimi, sekme katsayısı, yuvarlanma sürtünmesi.
//  zemin(x, z) → y. Dönen fonksiyonun .olaylar listesi: { t, tur: 'temas', hiz } → otomatik ses.
export function duser({ p0 = [0, 1, 0], v0 = [0, 0, 0], g = 9.81, zemin = () => 0, yaricap = 0.1, sekme = 0.45, surtunme = 0.5, sure, dt = 1 / 480 }) {
  return benzet({
    sure, dt,
    durum0: { x: p0[0], y: p0[1], z: p0[2], vx: v0[0], vy: v0[1], vz: v0[2], don: 0 },
    adim(s, t, h, olaylar) {
      s.vy -= g * h;
      s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
      const zy = zemin(s.x, s.z) + yaricap;
      if (s.y < zy) {
        s.y = zy;
        if (s.vy < 0) {
          if (-s.vy > 0.25) olaylar.push({ t: t + h, tur: 'temas', hiz: -s.vy });
          s.vy = -s.vy * sekme;
          if (s.vy < 0.15) s.vy = 0;
        }
        const k = Math.max(0, 1 - surtunme * h * 3);
        s.vx *= k; s.vz *= k;
      }
      s.don += Math.hypot(s.vx, s.vz) / Math.max(yaricap, 1e-3) * h;   // yuvarlanma açısı
    },
  });
}

// Yay-sönüm izleyici: hedef(t) sayısını eylemsizlikle izler (saç, kuyruk, sarkan lamba, gecikmeli kamera).
export function yayIzle(hedef, { k = 40, c = 9, sure, dt = 1 / 240 }) {
  const y0 = hedef(0);
  return benzet({ sure, dt, durum0: { y: y0, v: 0 }, adim(s, t, h) { s.v += (k * (hedef(t) - s.y) - c * s.v) * h; s.y += s.v * h; } });
}

// Sarkaç (salıncak, avize, asılı lamba): açı (rad), uzunluk (m), sönüm, dış itme fonksiyonu (rad/sn²)
export function sarkac({ aci0 = 0.3, uzunluk = 1, sonum = 0.15, g = 9.81, itme = () => 0, sure, dt = 1 / 480 }) {
  return benzet({ sure, dt, durum0: { a: aci0, w: 0 }, adim(s, t, h) { s.w += (-(g / uzunluk) * Math.sin(s.a) - sonum * s.w + itme(t)) * h; s.a += s.w * h; } });
}

// Yol üzerinde hareket (yürüyüş, araba, kuş): noktalar [[x, z], …], zaman [t0, t1].
// Hız profili: hızlanma → sabit → yavaşlama (oran: hizlanma). Dönüş: x, z, yon (baş yönü), hiz (m/sn), mesafe (m).
// mesafe adım fazını belirler: ayak kayması olmaz.
export function yolHareketi(noktalar, t0, t1, { hizlanma = 0.2, kapali = false } = {}) {
  if (!Array.isArray(noktalar) || noktalar.length < 2) hata('yol: en az iki nokta gerekli: [[x, z], [x, z]]');
  if (!(t1 > t0)) hata(`yol: zaman aralığı geçersiz [${t0}, ${t1}]`);
  // Catmull-Rom ile yumuşat, yay uzunluğu tablosu
  const P = noktalar.map(p => [p[0], p[p.length === 3 ? 2 : 1]]);
  const al = i => P[clamp(i, 0, P.length - 1)];
  const cr = (a, b, c, d, u) => {
    const u2 = u * u, u3 = u2 * u;
    return [0, 1].map(j => 0.5 * (2 * b[j] + (-a[j] + c[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * u3));
  };
  const ornek = [];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 40; k++) ornek.push(cr(al(i - 1), al(i), al(i + 1), al(i + 2), k / 40));
  ornek.push(P[P.length - 1]);
  const s = [0];
  for (let i = 1; i < ornek.length; i++) s.push(s[i - 1] + Math.hypot(ornek[i][0] - ornek[i - 1][0], ornek[i][1] - ornek[i - 1][1]));
  const L = s[s.length - 1];
  const noktaAl = d => {
    d = clamp(d, 0, L);
    let lo = 0, hi = s.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m] <= d) lo = m; else hi = m; }
    const u = (d - s[lo]) / (s[hi] - s[lo] || 1);
    return [lerp(ornek[lo][0], ornek[hi][0], u), lerp(ornek[lo][1], ornek[hi][1], u)];
  };
  // trapez hız profili: alan = L
  const T = t1 - t0, a = clamp(hizlanma, 0, 0.5) * T, vmax = L / (T - a || 1e-9);
  const mesafe = t => {
    const u = clamp(t - t0, 0, T);
    if (a <= 1e-9) return vmax * u;
    if (u < a) return 0.5 * vmax / a * u * u;
    if (u > T - a) { const r = T - u; return L - 0.5 * vmax / a * r * r; }
    return 0.5 * vmax * a + vmax * (u - a);
  };
  const hizAl = t => { const u = t - t0; if (u <= 0 || u >= T) return 0; if (a > 1e-9 && u < a) return vmax * u / a; if (a > 1e-9 && u > T - a) return vmax * (T - u) / a; return vmax; };
  const yonAl = d => {
    const e = Math.min(0.05, L / 50 || 0.01);
    const p = noktaAl(Math.max(0, d - e)), q = noktaAl(Math.min(L, d + e));
    return Math.atan2(q[0] - p[0], q[1] - p[1]);
  };
  const f = t => {
    const d = mesafe(t), [x, z] = noktaAl(d);
    return { x, z, yon: yonAl(d), hiz: hizAl(t), mesafe: d };
  };
  f.uzunluk = L; f.t0 = t0; f.t1 = t1;
  return f;
}
