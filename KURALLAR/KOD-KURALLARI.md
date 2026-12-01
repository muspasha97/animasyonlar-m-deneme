# KOD KURALLARI

> **Bu dosya bir yapay zekâ asistanına verilmek için yazıldı.** Asistan, `SENARYO-KURALLARI.md` ile hazırlanmış ve **"Üretime hazır"** onayı almış bir `senaryo.md`'den film kodunu yazar.
> Kod, GitHub'daki `animasyonlar-m-deneme` reposunda **GitHub Actions** tarafından **yapay zekâ kullanılmadan** filme çevrilir: başsız (headless) bir tarayıcı sayfayı açar, `render(t)` fonksiyonunu her kare için çağırır, ekran görüntüsünü alır, sesi koddaki ses olaylarından sentezler ve MP4 üretir.
> **Actions hiçbir şeyi düzeltemez ve tahmin edemez.** Kuraldan sapan kod ya durur ya da bozuk film üretir. Bu dosyadaki her kural bu yüzden vardır.

**Kural dili:** **ZORUNLU** = istisnasız. **YASAK** = asla. **ÖNERİ** = varsayılan. Kurallar kimlikle anılır (ör. `C5.3`). Actions'ın hata raporu hata kodu (E01…E20) ve kural kimliği verir.

---

## İçindekiler

0. Rol ve çıktı biçimi
1. Çalışma ortamı: kodun nerede ve nasıl çalıştığı
2. Sayfa sözleşmesi (`window.` alanları)
3. Dosyalar ve boyut
4. Kopyalanabilir iskelet (Canvas2D)
5. Determinizm: her kare yalnızca `t`'nin fonksiyonudur
6. Zaman çizelgesi, sahneler ve geçişler
7. `/core/lib.js` yardımcıları (tam API)
8. GSAP (isteğe bağlı)
9. three.js ile 3B (isteğe bağlı) ve iskeleti
10. Kamera ve dünya→ekran dönüşümü
11. Çizim kalitesi
12. Metin, font, altyazı ve `TEXTS`
13. Karakter ve hareket
14. Stile sadakat: STYLE.md'yi koda çevirme
15. Ses sözleşmesi: `EV`, `MUSIC`, `VO`, `SUBS`, `MIX`
16. Performans bütçesi (bulutta GPU yok)
17. Teslim öncesi öz-kontrol listesi
18. Actions hata kodları ve düzeltme
19. Düzeltme turu protokolü
20. Teslim: tek cevap, Telegram ile gönderim

---

## 0. Rol ve çıktı biçimi

- **C0.1 ZORUNLU** Asistan yalnızca onaylı `senaryo.md`'yi koda çevirir. Senaryoda olmayan sahne, karakter, olay eklemez. Senaryoda bir eksik bulursa yazmayı durdurur, eksiği **sahne ve kural kimliğiyle** bildirir (SENARYO-KURALLARI S15.2).
- **C0.2 ZORUNLU** Yazmadan önce konseptin **STYLE.md** metnini okur (adres SENARYO-KURALLARI S2.2). Erişemiyorsa kullanıcıdan metni ya da Actions'ın `LLM-PAKETI.md` dosyasını ister.
- **C0.3 ZORUNLU — Çıktı biçimi.** Her dosya, bilgi satırında dosya adı yazan **ayrı bir kod bloğu** içinde verilir:

  ````
  ```html index.html
  …tam dosya…
  ```
  ````
  İkinci dosya varsa:
  ````
  ```js film.js
  …tam dosya…
  ```
  ````
  Kod bloklarının dışında yalnızca **§17 öz-kontrol listesi** yazılır. "…", "aynı kaldı", "buraya ekle" gibi kısaltmalar **YASAK**: her blok dosyanın tamamıdır.
- **C0.4 ZORUNLU** Asistanın mesajı uzunluk sınırına takılıp kesilirse: `index.html` küçük tutulur, film kodu `film.js` (ve gerekirse `film2.js`) dosyalarına bölünür, her dosya ayrı mesajda verilir. Her mesaj §20'deki `film_id` başlığıyla başlar; kullanıcı mesajları 📋 Yapıştır kutusuna art arda ekler.
- **C0.5 YASAK** Kodda açıklama paragrafları. Yorumlar kısa ve İngilizce ya da Türkçe olabilir. Her sahne fonksiyonunun başında sahne kimliği yorum olarak yazılır (`// S02 — Fener yanıyor`).

---

## 1. Çalışma ortamı: kodun nerede ve nasıl çalıştığı

Actions şunları yapar (bilmek zorundasın, çünkü kod buna göre yazılır):

1. Repodaki `filmler/<film_id>/` klasörünü lemo-opuscar kütüphanesinin içine kopyalar: `LIB/films/<film_id>/`. Sayfa `http://127.0.0.1:PORT/films/<film_id>/index.html` adresinden sunulur.
2. Kütüphane dosyalarına **mutlak yolla** erişilir:
   - `/core/lib.js` (yardımcılar)
   - `/core/fonts/fonts.css` (hazır fontlar)
   - `/node_modules/three/build/three.module.js` (three.js r170)
   - `/node_modules/gsap/index.js` (GSAP 3)
3. Filmin kendi dosyalarına **göreli yolla** erişilir: `./film.js`, `./varliklar/logo.png`, `./_fontlar/fonts.css` (Actions üretir).
4. **İnternet yoktur.** CDN, Google Fonts linki, harici resim ya da istek çalışmaz; sayfa hata verir.
5. Tarayıcı **Chromium headless**, **ekran kartı yok**. 2B tuval (Canvas2D) hızlıdır; WebGL (three.js) yazılımla (SwiftShader) çalışır ve **yavaştır**.
6. Pencere boyutu:
   - **final:** `FILM.w × FILM.h` (1920×1080 ya da 1080×1920)
   - **prova:** yarı boyut (960×540 ya da 540×960)

   Kod boyutu her zaman `innerWidth` ve `innerHeight`'tan okur. `devicePixelRatio` = 1.
7. Sayfa yüklenir, `window.READY === true` olana kadar (en fazla 180 sn) beklenir. Ardından her kare için `window.render(t)` çağrılır, ekran görüntüsü alınır. Kareler **paralel işçilerle ve rastgele sırayla** çizilebilir (bkz. §5).
8. Ses, sayfadaki `EV`, `MUSIC`, `VO` listelerinden Python ile sentezlenir. Sayfanın kendisi ses çalmaz.
9. Film gren ve ses seviyesi (-14 LUFS) sonradan ffmpeg ile eklenir. **Sayfada gren çizilmez.**

---

## 2. Sayfa sözleşmesi (`window.` alanları)

| Alan | Zorunlu | Tip | Kural |
|---|---|---|---|
| `FILM` | ✔ | nesne | §2.1 |
| `DUR` | ✔ | sayı (sn) | Senaryodaki `sure` ±0,5 |
| `SCENES` | ✔ | dizi | §2.2 |
| `CHECKS` | ✔ | dizi | §2.3 |
| `render(t)` | ✔ | fonksiyon | §5; `t` saniye (0 ≤ t ≤ DUR); senkron ya da `async` (≤ 10 sn) |
| `READY` | ✔ | `true` | Tüm fontlar, resimler ve hazırlıklar bittikten **sonra**, en son satırda |
| `EV` | ses varsa ✔ | dizi | §15.2 |
| `MUSIC` | müzik varsa ✔ | dizi | §15.4 |
| `VO` | anlatıcı varsa ✔ | dizi | §15.5 |
| `SUBS` | altyazı varsa ✔ | dizi | §15.6 |
| `MIX` | — | nesne | §15.7 |
| `TEXTS(t)` | ekranda yazı varsa ✔ | fonksiyon | §12.4 |

### 2.1 `FILM`
```js
window.FILM = {
  id: 'fenerin-isigi',     // = senaryo.md film_id
  revizyon: 'r01',         // = senaryo.md revizyon
  konsept: 'paper-lantern',// = senaryo.md konsept
  fps: 30,                 // = senaryo.md fps
  w: 1920, h: 1080,        // 16:9 → 1920×1080 · 9:16 → 1080×1920
  dil: 'tr',
  gren: 1,                 // isteğe bağlı 0–3; yoksa konseptin varsayılanı
  fonts: ['Cormorant Garamond'] // isteğe bağlı: Google Fonts aile adları (§12.2)
};
```
- **C2.1 ZORUNLU** `id`, `revizyon`, `konsept`, `fps`, `w`, `h` senaryodaki değerlerle **birebir** aynıdır. Actions karşılaştırır (E06).

### 2.2 `SCENES`
```js
window.SCENES = [
  { id: 'S01', t0: 0.0,  t1: 6.0,  ad: 'Karanlık oda' },
  { id: 'S02', t0: 6.0,  t1: 12.0, ad: 'Fener yanıyor' },
  { id: 'S03', t0: 12.0, t1: 20.0, ad: 'Pencere', karanlik: false }
];
```
- **C2.2 ZORUNLU** Kimlikler ve zamanlar senaryodaki zaman çizelgesiyle birebir aynıdır. İlk `t0` = 0, son `t1` = `DUR`; aralarında boşluk ve örtüşme yoktur (E07).
- **C2.3 ZORUNLU** Senaryoda "karanlık: evet (kasıtlı)" olan sahneye `karanlik: true` yazılır; yoksa Actions karanlık kareleri hata sayar (E10).

### 2.3 `CHECKS`
```js
window.CHECKS = [
  { id: 'S02-K08-1', t: 7.20,  olcut: 'En arka katman aydınlanmış, ön katman hâlâ koyu' },
  { id: 'S02-K08-2', t: 11.50, olcut: 'Kedinin başı fenere dönük; silueti kadrajın en az 1/3ü' }
];
```
- **C2.4 ZORUNLU** Senaryodaki her K08 ölçütü buraya aynı kimlik, aynı kontrol anı ve aynı metinle girer (E17). Actions her `t` için bir kare çıkarıp ölçütün yanına koyar.

---

## 3. Dosyalar ve boyut

- **C3.1 ZORUNLU** Zorunlu dosya: `index.html`. İsteğe bağlı: `film.js`, `film2.js` (yalnızca §0.4 durumunda). Başka kod dosyası yok.
- **C3.2 ZORUNLU** Toplam kod boyutu **hedef 15–40 KB, sınır 55 KB** (E14). GitHub yorumu en fazla 65.536 karakter alır.
- **C3.3 YASAK** Resim, ses ya da font dosyası "oluşturmak". Asistan ikili dosya üretemez. Görsel her şey kodla çizilir. Kullanıcı kendi dosyasını verdiyse (`senaryo.md` F05) yalnızca `./varliklar/<ad>` yolundan yüklenir.
- **C3.4 ZORUNLU** Dosya adları küçük harf, ASCII, boşluksuz.

---

## 4. Kopyalanabilir iskelet (Canvas2D)

**C4.1 ZORUNLU:** Yeni bir film **bu iskeletten başlar**. Yapı değiştirilmez; yalnızca işaretli yerler doldurulur. 3B için §9'daki iskelet kullanılır.

```html
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Film</title>
<link rel="stylesheet" href="/core/fonts/fonts.css">
<link rel="stylesheet" href="./_fontlar/fonts.css">
<style>
  html, body { margin: 0; padding: 0; background: #000; overflow: hidden; }
  canvas { display: block; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<script type="module">
import { clamp, lerp, seg, ss, eio, eo, ei, back, spring, mulberry, hash, vnoise, TAU, track, env } from '/core/lib.js';

// ---------- 1. Film bilgisi (senaryo.md ile birebir) ----------
window.FILM = { id: 'ornek-film', revizyon: 'r01', konsept: 'paper-lantern', fps: 30, w: 1920, h: 1080, dil: 'tr' };
window.DUR = 20;

// ---------- 2. Zaman çizelgesi: TEK kaynak ----------
const SC = {               // sahne kimliği: [t0, t1]
  S01: [0, 6],
  S02: [6, 12],
  S03: [12, 20],
};
window.SCENES = Object.entries(SC).map(([id, [t0, t1]]) => ({ id, t0, t1 }));
const local = (id, t) => t - SC[id][0];          // sahne içi saniye
const prog = (id, t) => seg(t, SC[id][0], SC[id][1]); // sahne içi 0→1

// ---------- 3. Kabul ölçütleri (senaryo K08) ----------
window.CHECKS = [
  { id: 'S01-K08-1', t: 3.0, olcut: '...' },
];

// ---------- 4. Ses olayları (senaryo K06) ----------
window.EV = [
  { t: 0.0, type: 'amb:oda', d: 20, gain: 0.8 },
  { t: 6.2, type: 'click', gain: 0.7, pan: 0.3 },
];
window.MUSIC = [];

// ---------- 5. Tuval ve ölçek ----------
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const W = innerWidth, H = innerHeight;
cv.width = W; cv.height = H;
const U = Math.min(W, H) / 1080;   // 1 U = 1080p'de 1 piksel. TÜM ölçüler U ile çarpılır.
const PORTRE = H > W;

// ---------- 6. Hazırlık: dokular, şekiller (tohumlu, bir kez) ----------
function makeTexture(w, h, seed) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const r = mulberry(seed);
  // ... yalnızca r() ile rastgelelik ...
  return c;
}
// const paper = makeTexture(Math.ceil(W), Math.ceil(H), 11);

// ---------- 7. Kamera ----------
function cam(t) {             // dünyadaki bakış noktası ve ölçek
  return { x: 0, y: 0, z: 1 + 0.08 * eio(seg(t, 8, 12)) };
}
function toScreen(p, c, depth = 1) { // dünya (1080p birimi) → ekran pikseli; depth<1 uzak katman
  const k = c.z * (1 + (depth - 1) * 0.5);
  return { x: W / 2 + (p.x - c.x * depth) * k * U, y: H / 2 + (p.y - c.y * depth) * k * U, s: k * U };
}

// ---------- 8. Sahneler (her biri yalnızca t'ye bağlı) ----------
function S01(t, c) { /* S01 — ... */ }
function S02(t, c) { /* S02 — ... */ }
function S03(t, c) { /* S03 — ... */ }
const DRAW = { S01, S02, S03 };

// ---------- 9. Yazılar (çizim + okuma kontrolü TEK listeden) ----------
const YAZILAR = [ // { id, text, t0, t1, x, y, size }  (x,y: 1080p birimi, merkez 0,0)
];
window.TEXTS = (t) => YAZILAR.filter(y => t >= y.t0 && t < y.t1).map(y => {
  const px = W / 2 + y.x * U, py = H / 2 + y.y * U, w = y.text.length * y.size * 0.55 * U, h = y.size * 1.3 * U;
  return { id: y.id, text: y.text, x0: px - w / 2, y0: py - h / 2, x1: px + w / 2, y1: py + h / 2 };
});

// ---------- 10. Kare ----------
window.render = (t) => {
  t = clamp(t, 0, window.DUR);
  ctx.setTransform(1, 0, 0, 1, 0, 0);          // her karede durum SIFIRLANIR
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none'; ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const c = cam(t);
  const cur = window.SCENES.find(s => t >= s.t0 && t < s.t1) || window.SCENES[window.SCENES.length - 1];
  ctx.save(); DRAW[cur.id](t, c); ctx.restore();
  // geçiş: bir sonraki sahneyle örtüşen kısa aralıkta ikisini birden çiz (bkz. §6.3)
};

// ---------- 11. Hazır ----------
await document.fonts.ready;
// await document.fonts.load(`${Math.round(60 * U)}px "Fredoka"`); // kullanılan her font için
window.render(0);
window.READY = true;
</script>
</body>
</html>
```

---

## 5. Determinizm: her kare yalnızca `t`'nin fonksiyonudur

Actions kareleri paralel ve rastgele sırayla çizer, bazı kareleri iki kez çizip karşılaştırır. Aynı `t` her seferinde **piksel piksel aynı** görüntüyü vermelidir (E08).

- **C5.1 YASAK** `render` içinde ya da `render`'ın çağırdığı herhangi bir kodda şunlar:
  - `Math.random()`
  - `Date.now()`, `new Date()`, `performance.now()`
  - `requestAnimationFrame`, `setTimeout`, `setInterval` ile animasyon
  - CSS animasyonu ya da `transition`
  - `<video>`, animasyonlu GIF
  - Web Audio
- **C5.2 YASAK** Kareden kareye taşınan durum: bir değişkeni her karede artırmak (`x += 1`), önceki karenin çizimine eklemek, fizik simülasyonunu adım adım ilerletmek. Her değer `t`'den **doğrudan hesaplanır**.
  - Fizik ya da birikim gerekiyorsa (ör. zıplayan top, zincir): ya kapalı formül kullanılır (`y = v*t - 4.9*t*t`), ya da **hazırlıkta** tüm film için sabit adımlarla önceden hesaplanıp bir diziye yazılır ve `render` diziden okur (`P[Math.floor(t*60)]` + ara değer).
- **C5.3 ZORUNLU — Tohumlu rastgelelik.** Rastgelelik yalnızca `mulberry(sabitSayi)` (hazırlıkta) ya da `hash(n)` / `vnoise(x)` (render'da) ile yapılır.
  - Doğru (her parçacığın kendi tohumu): `const r = mulberry(1000 + i)`
  - Doğru (zaman içinde değişen rastgelelik): `hash(i * 13.7 + Math.floor(t * 12))`
  - Yanlış: render içinde paylaşılan tek bir `mulberry` üretecini çağırmak (çağrı sırası kareden kareye değişir).
- **C5.4 ZORUNLU — Hazırlık serbesttir.** Dokular, şekiller, yollar, önhesaplanmış diziler sayfa yüklenirken **bir kez** ve tohumlu üretilir. `render` yalnızca okur ve çizer.
- **C5.5 ZORUNLU — Tuval durumu her karede sıfırlanır** (iskeletteki gibi): `setTransform`, `globalAlpha`, `globalCompositeOperation`, `filter`, `shadowBlur`. Bir sahnenin bıraktığı renk ayarı ya da efekt sonraki kareyi etkilemez.
- **C5.6 ZORUNLU** `render(t)`, `t`'yi 0 ile `DUR` arasında kıstırır. `t = DUR` geçerli bir karedir (son kare).

---

## 6. Zaman çizelgesi, sahneler ve geçişler

- **C6.1 ZORUNLU — Tek kaynak.** Tüm zamanlar tek bir yerde tanımlanır (iskeletteki `SC` nesnesi ve sahne içi olay sabitleri). `SCENES`, `CHECKS`, `EV`, `MUSIC` ve çizim **aynı sabitlerden** türetilir. Aynı sayıyı iki yere elle yazmak YASAK (ör. fenerin yandığı an `const T_FENER = 6.2` olarak bir kez tanımlanır; hem çizim hem `EV` onu kullanır).
- **C6.2 ZORUNLU — Sahne fonksiyonları.** Her sahne `S0x(t, cam)` fonksiyonudur; içinde `local(id,t)` ve `prog(id,t)` kullanılır. Bir sahne diğerinin değişkenlerini değiştirmez.
- **C6.3 ZORUNLU — Geçişler.** Geçiş, iki sahnenin sınırında kısa bir aralıkta (senaryodaki süre, genelde 0,3–1,2 sn) **iki sahneyi birden çizerek** yapılır. Örnek: önce yeni sahneyi çiz, eskiyi ortamın içinden bir maskeyle (kâğıt perde, ışık, mürekkep) üstüne çiz. **Boş kare YASAK** (E10). Geçişin yapıldığı sahne kimliği `SCENES`'teki sınıra göre seçilir.
- **C6.4 ZORUNLU — Olay zamanları kare sınırına oturur.** Kilit aksiyon zamanları `fps`'in katlarına yuvarlanır (30 fps'te 1/30 sn). Görüntüdeki aksiyonun ilk karesi = ses olayının `t`'si.
- **C6.5 ÖNERİ — Müzik ızgarası.** Senaryoda BPM varsa `const BEAT = 60 / BPM;` tanımla, kilit anları `n * BEAT` olarak yaz.

---

## 7. `/core/lib.js` yardımcıları (tam API)

`import { … } from '/core/lib.js';` Başka dosyadan yardımcı içe aktarılmaz.

| İmza | Ne yapar |
|---|---|
| `clamp(x, a = 0, b = 1)` | `x`'i [a, b] aralığına kıstırır |
| `lerp(a, b, t)` | Doğrusal ara değer |
| `seg(t, a, b)` | `t` a'dan b'ye giderken 0→1 (dışında 0 ya da 1) |
| `ss(t)` | Smoothstep (0–1) |
| `eio(t)` | Kübik ease-in-out (yumuşak başla, yumuşak dur) |
| `eo(t)` | Kübik ease-out (hızlı başla, yumuşak dur) |
| `ei(t)` | Kübik ease-in (yumuşak başla, sert bitir) |
| `back(t, s = 1.8)` | Hedefi biraz aşıp geri dönen ease (taşma) |
| `spring(t, k = 7, z = .35)` | 0→1, bir-iki kez sekip oturan yay (`t` saniye) |
| `mulberry(seed)` | Tohumlu rastgele üretici; döndürdüğü fonksiyon her çağrıda [0,1) verir |
| `hash(n)` | `n` sayısından [0,1) sabit rastgele değer |
| `vnoise(x)` | Yumuşak 1B gürültü, [0,1) |
| `TAU` | 2π |
| `monotone(keys)` | `[[t, v], …]` anahtar karelerden taşmasız kübik eğri → `t => v` |
| `track(keys)` | Çok boyutlu: `[[t, [x, y, …]], …]` → `t => [x, y, …]` |
| `env(t, a, b, fi = .3, fo = .3)` | [a, b] aralığında 0→1→0 zarf (giriş fi, çıkış fo sn) |

**Kullanım örnekleri:**
```js
const k = eio(seg(t, 2.0, 3.5));                 // 2.0–3.5 sn arası yumuşak 0→1
const x = lerp(-400, 0, k);                       // soldan merkeze
const yol = track([[0,[0,0]],[2,[300,-80]],[4,[600,0]]]); const [px, py] = yol(t);
const parla = env(t, 6.2, 9.0, 0.4, 0.8);         // 6.2'de yanar, 9.0'da söner
const titre = 1 + 0.06 * Math.sin(7.3 * t) * Math.sin(3.1 * t); // deterministik titreşim
const yay = spring(Math.max(0, t - 5.0));         // 5.0 sn'de sekip oturan giriş
```

---

## 8. GSAP (isteğe bağlı)

GSAP karmaşık zamanlamaları yazmayı kolaylaştırır. **Yalnızca şu desenle** kullanılır:

```js
import { gsap } from '/node_modules/gsap/index.js';
const st = { x: -400, a: 0, r: 0 };                 // düz JS nesnesi (DOM değil)
const tl = gsap.timeline({ paused: true });
tl.fromTo(st, { x: -400 }, { x: 0, duration: 1.4, ease: 'power2.inOut' }, 2.0)
  .fromTo(st, { a: 0 }, { a: 1, duration: 0.6, ease: 'none' }, 2.4)
  .fromTo(st, { r: 0 }, { r: 0.2, duration: 0.5, ease: 'back.out(2)' }, 3.6);
// render içinde:
tl.seek(t, true);   // önce zamanı ayarla, sonra st değerleriyle çiz
```
- **C8.1 ZORUNLU** Timeline `paused: true` kurulur; `render` içinde `tl.seek(t, true)` çağrılır.
- **C8.2 YASAK** DOM ya da CSS hedefleri, `onComplete` / `onUpdate` gibi geri çağırımlar, `repeat: -1` (sonsuz), `gsap.ticker`, `.from()` (yerine `fromTo`), `ScrollTrigger` ve diğer eklentiler.
- **C8.3 ZORUNLU** Aynı özelliği değiştiren tween'ler zamanda örtüşmez.

---

## 9. three.js ile 3B (isteğe bağlı) ve iskeleti

Yalnızca konsept 3B ise (katalogda 🟡) ya da senaryo açıkça istiyorsa. **Bulutta GPU yoktur; 3B, 2B'den 5–20 kat yavaştır.**

```html
<canvas id="c"></canvas>
<canvas id="o" style="position:absolute;left:0;top:0"></canvas>
<script type="module">
import * as THREE from '/node_modules/three/build/three.module.js';
import { clamp, seg, eio, mulberry } from '/core/lib.js';
window.FILM = { /* … */ }; window.DUR = 20; /* SCENES, CHECKS, EV … iskeletteki gibi */
const W = innerWidth, H = innerHeight, U = Math.min(W, H) / 1080;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 200);
// … nesneler BİR KEZ kurulur …
const o = document.getElementById('o'); o.width = W; o.height = H; const ox = o.getContext('2d'); // yazılar için 2B katman
window.render = (t) => {
  t = clamp(t, 0, window.DUR);
  // tüm konum, dönüş, ışık, malzeme değerleri t'den hesaplanır
  camera.position.set(0, 1.6, 6 - 2 * eio(seg(t, 4, 10))); camera.lookAt(0, 1, 0);
  renderer.render(scene, camera);
  ox.setTransform(1,0,0,1,0,0); ox.clearRect(0, 0, W, H); /* yazılar */
};
window.render(0); window.READY = true;
</script>
```
- **C9.1 ZORUNLU** Tek `WebGLRenderer`, tek WebGL tuvali (E13). `preserveDrawingBuffer: true`, `setPixelRatio(1)`.
- **C9.2 ZORUNLU** Nesneler, malzemeler ve dokular **hazırlıkta bir kez** oluşturulur; `render` içinde `new THREE.…` YASAK (bellek ve determinizm).
- **C9.3 ZORUNLU — Bütçe:**
  - Toplam üçgen ≤ 150.000.
  - Gölge düşüren ışık ≤ 1, gölge haritası ≤ 1024.
  - `MeshStandardMaterial` ya da daha basiti; `MeshPhysicalMaterial` ve `transmission` YASAK.
  - Saydam nesne ≤ 20.
  - Parçacık ≤ 20.000.
- **C9.4 YASAK** `/core/three/post.js` (alan derinliği, GTAO, bloom), `EffectComposer` ve ekran uzayı efektleri: CPU'da çok yavaştır. Parıltı gerekiyorsa üst 2B katmanda radyal gradyanla taklit edilir.
- **C9.5 YASAK** Harici model (`.glb`), HDRI ya da doku dosyası (kullanıcı vermediyse). Geometri kodla kurulur: `BoxGeometry`, `CylinderGeometry`, `LatheGeometry`, `ExtrudeGeometry`, `ShapeGeometry`.
- **C9.6 ZORUNLU** Shader'da zaman `uniform float uTime` ile `render`'dan verilir; shader içinde başka zaman kaynağı yok.
- **C9.7 ZORUNLU** 3B filmlerde süre ≤ 30 sn (senaryo F05).

---

## 10. Kamera ve dünya→ekran dönüşümü

- **C10.1 ZORUNLU — Tek kamera fonksiyonu.** Kamera `cam(t)` ile tanımlanır (konum, ölçek, dönüş). Tüm katmanlar aynı `cam(t)` sonucunu kullanır.
- **C10.2 ZORUNLU — Tek dönüşüm.** Dünyadan ekrana çeviri tek bir fonksiyonla yapılır (iskeletteki `toScreen`). Özneyi takip eden her efekt (ışık halkası, iris, vurgu, altyazı konumu) **aynı dönüşümden** geçer; elle ekran koordinatı yazmak YASAK (E rapor: "efekt özneyi kaçırıyor").
- **C10.3 ZORUNLU — Paralaks.** 2B'de derinlik katmanları farklı `depth` değerleriyle (uzak < 1 < yakın) aynı kameradan çizilir; yatay kaydırmada uzak katman yavaş, yakın katman hızlı akar.
- **C10.4 ZORUNLU** Kamera hareketleri yumuşak başlar ve durur (`eio`, `eo`). Hız ani değişmez. Senaryodaki "sabit" aralıklarda kamera değerleri **tamamen sabittir** (STYLE.md hafif titreme istiyorsa `vnoise` ile ≤ 0,6 U).
- **C10.5 ZORUNLU** Senaryodaki kamera tarifleri (K04) birebir uygulanır: hareketin adı, başlangıç ve bitiş saniyesi, miktarı (ör. "içeri-kayma %8" → `z` 1.00→1.08).

---

## 11. Çizim kalitesi

- **C11.1 ZORUNLU — Çözünürlükten bağımsızlık.** Tüm boyutlar, kalınlıklar, konumlar `U` ile ölçeklenir. Prova yarı boyutta, final tam boyutta aynı görünmelidir. Sabit piksel sayısı yazmak (`lineWidth = 3`) YASAK; `lineWidth = 3 * U` yazılır.
- **C11.2 ZORUNLU — Katman sırası:** arka plan → uzak katmanlar → orta → özne → ön plan → ışık ve parıltı → yazılar ve altyazı. Her katman bir fonksiyon.
- **C11.3 ZORUNLU — Doku hazırlıkta.** Kâğıt lifi, gren, fırça izi gibi dokular hazırlıkta offscreen tuvale tohumlu çizilir, `render`'da `drawImage` ve `globalCompositeOperation` ile kullanılır. Render içinde binlerce küçük rastgele çizim YASAK (yavaş ve titrer).
- **C11.4 YASAK** Film greni (film grain) sayfada. Gren ffmpeg'de eklenir (`FILM.gren`).
- **C11.5 ZORUNLU — Okunabilirlik.**
  - Özne zeminden değer farkıyla ayrılır.
  - Ortalama parlaklık %4'ün altına inmez (kasıtlı karanlık sahne hariç; o sahnede bile siluet okunur) (E10).
  - Kilit anlarda özne kadraj yüksekliğinin en az 1/3'ü.
- **C11.6 ZORUNLU — Güvenli alan.** 16:9'da kenarlardan %5; 9:16'da üstten %12, alttan %18, yanlardan %6. Yazı ve kilit unsurlar bu alanın içinde.
- **C11.7 ZORUNLU — Kenar keskinliği.** Kesik şekiller için `Path2D` ve tam sayı olmayan koordinatlar serbest. Çok ince çizgiler ≥ 1,2 U.
- **C11.8 ÖNERİ — Pahalı efektleri ölçülü kullan.**
  - `shadowBlur` aynı karede en fazla ~30 çizimde.
  - `ctx.filter = 'blur(..)'` yalnızca küçük offscreen tuvallerde, hazırlıkta.
  - Büyük radyal gradyanlar karede ≤ 10.
- **C11.9 ZORUNLU — Renk.** Palet senaryodaki F03 hex kodlarından gelir; bir `const PAL = { … }` nesnesinde tanımlanır, koddaki her renk oradan okunur.

---

## 12. Metin, font, altyazı ve `TEXTS`

### 12.1 Fontlar
- **Hazır (her zaman var):** `/core/fonts/fonts.css` ile **'Fredoka'** (500/600/700, Türkçe ✓) ve **'Lilita One'** (400, Türkçe ✓).
  - 'IM Fell English' **Türkçe karakterleri (ğ ş İ) içermez → Türkçe metinde YASAK.**
- **Sistem fontları (her zaman var):** 'Noto Sans', 'Noto Serif', 'Noto Sans Mono', 'DejaVu Sans', 'DejaVu Serif' (Türkçe ✓).

### 12.2 Google Fonts (isteğe bağlı)
- `FILM.fonts: ['Cormorant Garamond', 'Ma Shan Zheng']` yazılırsa Actions bu aileleri render'dan önce indirir ve `./_fontlar/fonts.css` dosyasını üretir (iskelette bu dosya zaten bağlı).
- Aile adı Google Fonts'taki adla **birebir** aynı yazılır.
- **C12.1 ZORUNLU** Kullanılan her font, `READY`'den önce `await document.fonts.load('<boyut>px "<Aile>"')` ile yüklenir.
- **C12.2 ZORUNLU** Türkçe metin için seçilen fontun Türkçe karakterleri desteklediğinden emin ol. Emin değilsen 'Noto Sans' / 'Noto Serif' kullan (E18).

### 12.3 Yazı ve altyazı çizimi
- **C12.3 ZORUNLU** Yazı boyutları U ile ölçeklenir: gövde ≥ 34 U, altyazı 38–44 U, başlık ≥ 72 U (16:9). 9:16'da aynı değerler, satır başına ≤ 26 karakter.
- **C12.4 ZORUNLU** Ekrandaki her yazı tamamen göründükten sonra en az `(harf ÷ 15) + 1,5` sn kalır; altyazı ≥ 1,8 sn; başlık ≥ 4 sn (E15).
- **C12.5 ZORUNLU** Altyazı stilin tipografisine uyar (STYLE.md §4). Özneyi ve ışığı örtmez; gerekirse arkasına hafif koyu bant konur.

### 12.4 `TEXTS(t)` (okuma süresi kontrolü)
- **C12.6 ZORUNLU** Ekranda yazı varsa `window.TEXTS = (t) => [...]` fonksiyonu, `t` anında görünen **her yazıyı** döndürür:
  - `{ id, text, x0, y0, x1, y1 }` (piksel cinsinden kutu)
  - `text` yazının **tamamıdır**: daktilo efektinde bile ilk göründüğü kareden itibaren tüm metin bildirilir.
  - Okunması gerekmeyen yazılar (geçen bir tabela) `pass: true` alır.
- **C12.7 ZORUNLU** Çizim ve `TEXTS` **aynı listeden** (iskeletteki `YAZILAR`) üretilir.

---

## 13. Karakter ve hareket

- **C13.1 — 2,5B iskelet (rig).** Karakter, eklem noktalarında birbirine bağlı parçalardan kurulur (gövde, baş, kollar, bacaklar). Her parça kendi eklemi etrafında döner. Çizim sırası: arka kol/bacak → gövde → baş → ön kol/bacak. Konseptin hareket kuralına uy (ör. kâğıt figür: yalnızca dönme, bükülme yok).
- **C13.2 ZORUNLU — Pozlar harmanlanır.**
  ```js
  const POZ = { dur: { bas: 0, kolA: 0.1, kolB: -0.1 }, uzan: { bas: 0.2, kolA: -1.2, kolB: -0.3 } };
  const mix = (a, b, k) => Object.fromEntries(Object.keys(a).map(n => [n, lerp(a[n], b[n], k)]));
  const p = mix(POZ.dur, POZ.uzan, eio(seg(t, 3.0, 3.6)));
  ```
  Pozlar `if` ile anahtarlanmaz (tek kare sıçrama yasak; kasıtlı komik "pop" hariç).
- **C13.3 ZORUNLU — Hazırlık → eylem → devam.** Büyük harekette ilk %15–20 ters yöne küçük hazırlık, sonra eylem (`eo` ya da `back`), sonra sarkan parçaların 0,1–0,2 sn gecikmeli oturması (`spring`).
- **C13.4 ZORUNLU — Göz önden gider.** Bakış, baş dönüşünden 0,1–0,25 sn önce başlar.
- **C13.5 ZORUNLU — Göz kırpma** (göz varsa) deterministik:
  ```js
  const blink = (t, seed) => { const n = Math.floor(t / 3.1); const tt = t - n * 3.1 - hash(n + seed) * 1.5; return tt > 0 && tt < 0.12 ? 1 : 0; };
  ```
- **C13.6 ZORUNLU — Ayak kaymaz.** Yürüme döngüsü kat edilen mesafeye bağlanır: `faz = mesafe / adimBoyu`. Ayak yerdeyken dünya konumu sabit kalır.
- **C13.7 ZORUNLU — Elde nesne.** Tutulan nesne elin eklem noktasına bağlanır, avuçların arasında durur. Yuvarlanan nesnenin açısı = `mesafe / yarıçap`.
- **C13.8 ZORUNLU — Ağırlık ve malzeme.** Süre çarpanları ve taşma (SENARYO-KURALLARI S8.4): metal 1,2× taşmasız · kâğıt 1,0× %3–5 · lastik 0,8× %15–25 · cam 0,9× taşmasız · su 1,5× %5 · duman 2,0× taşmasız.
- **C13.9 YASAK — Anlamsız sürekli salınım** ("nefes alan" her şey). Canlılık yalnızca senaryonun ya da STYLE.md'nin istediği yerde.
- **C13.10 ZORUNLU — Omuz sırası.** Kol kaldırılırken önce yana açılma, sonra öne kaldırma uygulanır (ters sıra kolları X şeklinde çaprazlar). Kol kalkarken omuz hafifçe yükselir. Gövdeyle örtüşen kol kısmına dış çizgi çizilmez.
- **C13.11 ZORUNLU — Bir tetik, bir başlangıç.** Aynı olaya tepki veren nesneler aynı karede (±1) başlar ve olay noktasından uzağa hareket eder.

---

## 14. Stile sadakat: STYLE.md'yi koda çevirme

- **C14.1 ZORUNLU** Yazmadan önce STYLE.md'den şu tabloyu çıkar ve kodun başına yorum olarak koy (en fazla 12 satır):
  ```
  // STIL: paper-lantern
  // Malzeme: 6–9 düz kâğıt katmanı; üst kenarda sıcak ışık çizgisi, alt kenarda koyu bant
  // Renk: arka açık/soğuk → ön koyu; ışık amber #ffb862; tek vurgu kırmızı
  // Hareket: kâğıt sopada kayar/döner; bükülme yok; ışık katmanları 0.4 sn arayla
  // Kamera: kısa hareketler; geçiş: çözülme/iris/ışık söner-yanar; savurma yok
  // Tuzak: ışık yazının üstüne gelmez; ön katman açık renk olmaz
  ```
- **C14.2 ZORUNLU** STYLE.md'nin değişmezleri kodda gerçekten uygulanır (palet, değer merdiveni, hareket türü, kamera dili, tipografi). Bunlar `PAL`, sahne fonksiyonları ve `cam(t)` içinde görünür olmalı.
- **C14.3 ZORUNLU** STYLE.md §10 "Engine" bölümündeki dosya adları (`paper.js`, `stage.js`…) demonun dosyalarıdır, **sende yoktur**. Onları `import` etmek YASAK (E03). O bölüm yalnızca teknik **ipucudur**: aynı etkiyi kendi küçük fonksiyonlarınla kur. STYLE.md 3B anlatıyorsa ama konsept 🟢 ise, aynı görünümü Canvas2D ile taklit et.
- **C14.4 ZORUNLU** STYLE.md §9 "Pitfalls" maddelerinin her biri için kodda bir önlem bulunur (ör. "ışık yazının üstüne gelmez" → yazı katmanı ışıktan sonra ve ışık noktaları yazı kutusunun dışında).
- **C14.5 YASAK** Demonun hikâyesini, çekimlerini, nesnelerini yeniden yapmak (SENARYO-KURALLARI S2.5).

---

## 15. Ses sözleşmesi

Actions sesi **yalnızca** bu listelerden üretir. Görüntüdeki her ses burada bir satırdır.

### 15.1 Genel
- **C15.1 ZORUNLU** Olay zamanı = görüntüdeki aksiyonun ilk karesi (aynı sabitten; C6.1).
- **C15.2 ZORUNLU** Sessizlikler (SENARYO S9.4) gerçekten sessizdir: o aralıkta ambiyans dahil hiçbir olay çalmaz (ya da yalnızca `amb:oda` ≤ 0,3).
- **C15.3 ZORUNLU** Konum `pan`: -1 sol … 0 orta … +1 sağ (izleyiciye göre). Görüntüdeki konumla uyumlu.

### 15.2 `EV` — efektler ve ambiyans
`{ t, type, gain = 1, pan = 0, …parametreler }`. `gain` 0–1,5.

**Kısa efektler (foley):**

| `type` | Parametre | Ne | Tipik `gain` |
|---|---|---|---|
| `click` | `pitch` (0,5–2) | Kısa plastik tık, düğme, anahtar | 0,5–0,8 |
| `clack` | `pitch` | Sert nesne ahşaba düşer, tahta tık | 0,6 |
| `crash` | — | Çok parçalı devrilme, kırılma | 0,8 |
| `whoosh` | `d` (0,2–1,5 sn) | Hızlı geçiş, savrulma, perde | 0,5–0,8 |
| `creak` | — | Gıcırtı (kapı, ahşap) | 0,5 |
| `thump` | `f` (40–120 Hz) | Boğuk vuruş, iniş, kapak | 0,7–1,0 |
| `step` | — | Sert, kısa ayak/tık | 0,4 |
| `ayak` | `pitch` | Yumuşak ayak sesi (yürüyüş: her adım bir olay) | 0,4–0,6 |
| `ding` | — | Zil, çan, ışıltılı vuruş | 0,4–0,7 |
| `pop` | — | Kabarcık patlaması, ortaya çıkış | 0,5 |
| `quindar` | `f` | Telsiz bip sesi | 0,3 |
| `rumble` | `d` | Alçak gümbürtü, deprem, uzak gök | 0,7 |
| `ignite` | — | Ateşleme, patlama başlangıcı | 0,8 |
| `roar` | `d` | Uzun kükreme, motor, yangın | 0,6 |
| `heartbeat` | — | Tek kalp atışı (çift vuruş) | 0,8 |
| `kagit` | `d` (0,2–1,2) | Kâğıt hışırtısı, kayma | 0,5 |
| `damla` | `pitch` | Su damlası | 0,5 |
| `cam` | `pitch` | Cam tıngırtısı | 0,4 |
| `parilti` | `d` (0,5–2,5) | Yükselen ışıltı (ışık yanar, sihir) | 0,4 |
| `nefes` | `d` (0,6–2,5) | Nefes alma/verme | 0,4 |

**Ambiyans yatakları** (sürekli; `d` ZORUNLU, `fade` giriş/çıkış sn, varsayılan 1,0):

| `type` | Ne |
|---|---|
| `amb:oda` | Oda tonu (çok alçak uğultu) |
| `amb:ruzgar` | Rüzgâr (dalgalanan) |
| `amb:yagmur` | Yağmur |
| `amb:kus` | Uzak kuş cıvıltıları |
| `amb:gece` | Gece, cırcır böceği |
| `amb:sehir` | Uzak şehir uğultusu |
| `amb:deniz` | Dalga |
| `amb:ates` | Çıtırtılı ateş |
| `drone` | Sürekli alçak ton; `f` (40–220 Hz), gerilim ve zemin |

- **C15.4 ZORUNLU** Listede olmayan `type` YASAK (E11). Benzer ses yoksa en yakınını seç ve `pitch` / `d` ile ayarla.
- **C15.5 ZORUNLU** Yürüyüş: her adım ayrı `ayak` olayı, adım karesinde. Aynı anda çalan efekt ≤ 6.
- **C15.6 ÖNERİ** Yatak sesleri (`amb:*`) tüm sahne boyunca tek olay olarak verilir; sahne değişince `fade` ile çapraz geçiş için bir sonraki yatak 0,5–1 sn önce başlatılır (J-kesme).

### 15.3 Örnek `EV`
```js
const T_FENER = 6.2;
window.EV = [
  { t: 0.0,  type: 'amb:gece', d: 20, fade: 1.5, gain: 0.7 },
  { t: T_FENER, type: 'click', gain: 0.7, pan: 0.35 },
  { t: T_FENER + 0.05, type: 'parilti', d: 1.4, gain: 0.45, pan: 0.35 },
  { t: 11.0, type: 'kagit', d: 0.6, gain: 0.5, pan: -0.4 },
];
```

### 15.4 `MUSIC` — notalar
`{ t, inst, pitch, dur, vel = 0.8, pan = 0, gain = 1 }`
- `pitch`: `'C4'`, `'F#3'`, `'Bb2'` ya da MIDI sayısı (60 = C4). Perküsyonda `null`.
- `dur`: sn. `vel`: 0–1.

**İndirme gerektirmeyen sentez enstrümanları (önerilen, hızlı):**

| `inst` | Karakter |
|---|---|
| `synth:pad` | Yumuşak, uzun yastık ses (akor zemini) |
| `synth:bell` | Çan / müzik kutusu / celesta benzeri |
| `synth:pluck` | Telli çekme (harp, koto benzeri) |
| `synth:bass` | Yuvarlak bas |
| `synth:lead` | Yumuşak melodi sesi (flüt benzeri) |
| `synth:kick` | Davul tokmağı vuruşu (perküsyon, `pitch: null`) |
| `synth:tick` | Tahta tık perküsyon (`pitch: null`) |

**Gerçek enstrüman örnekleri** (Actions ilk kullanımda paketi indirir; film başına **en fazla 2 paket**):

| Paket (boyut) | Enstrümanlar (`inst`) |
|---|---|
| **vsco2ce** (414 MB) | `violins` `violins_pizz` `violin` `violas` `cellos` `cellos_pizz` `contrabass` `flute` `piccolo` `clarinet` `oboe` `bassoon` `trumpet` `trumpet_mute` `horn` `trombone` `tuba` `timpani` `upright` (piyano) `organ` `organ_soft` `bass_drum` `snare` `gong` `tambourine` `claves` `sleighbells` `log_drum` |
| **vcsl** (285 MB) | `harp` `recorder` `ocarina` `tenor_sax` `harmonica` `mbira` `harpsichord` `glockenspiel` `xylophone` `marimba` `vibraphone` `tubular_bells` `hand_chimes` `triangle` `woodblock` `frame_drum` `conga` `toms` `shaker` |
| **freepats** (416 MB) | `kalimba` `hang` `glass` `honky_tonk` `accordion` `guitar_nylon` `ukulele` `electric_guitar` `electric_bass` `bagpipe` `drum_kit`* |
| **karoryfer** (78 MB) | `alto_sax` `jazz_bass` `erhu` |
| **salamander** (229 MB) | `piano`* |

\* `piano` ve `drum_kit` atıf ister; Actions `CREDITS` dosyasına otomatik yazar.

- **C15.7 ZORUNLU** Enstrümanlar STYLE.md §7 ses paletiyle uyumlu seçilir (ör. paper-lantern: müzik kutusu → `synth:bell`, harp → `harp` ya da `synth:pluck`, davul seti YOK).
- **C15.8 ZORUNLU** Müzik koddan **hesaplanarak** üretilir (motif dizisi + döngü), elle yüzlerce satır yazılmaz:
  ```js
  const BPM = 96, B = 60 / BPM;
  const MOTIF = ['E5','G5','A5','G5','E5','D5','E5', null]; // null = es
  window.MUSIC = [];
  for (let bar = 0; bar < 8; bar++) MOTIF.forEach((p, i) => {
    if (p) window.MUSIC.push({ t: 6.0 + (bar * 8 + i) * B / 2, inst: 'synth:bell', pitch: p, dur: B, vel: 0.55 + 0.1 * (i === 0), pan: 0.2 });
  });
  ```
- **C15.9 ZORUNLU** Not sayısı ≤ 2000; aynı anda çalan nota ≤ 8.

### 15.5 `VO` — anlatıcı (isteğe bağlı)
`{ t, text, ses: 'kadin' | 'erkek', hiz: '+0%' }`
- Türkçe Microsoft Edge sesleriyle (ücretsiz, resmî olmayan servis) üretilir. Servis çalışmazsa film anlatıcısız çıkar, rapor uyarır (E19).
- **C15.10 ZORUNLU** Cümle başına ≤ 14 kelime; sayılar yazıyla. Satırlar arası ≥ 0,4 sn boşluk. Bir satırın süresi yaklaşık `kelime × 0,42 sn`; sonraki satır bundan önce başlamaz.

### 15.6 `SUBS` — altyazı (isteğe bağlı)
`{ t0, t1, text }`
- Altyazıyı **sayfa çizer** (stile uygun). `SUBS` yalnızca `.srt` dosyası ve kontrol içindir; çizimle aynı listeden üretilir.

### 15.7 `MIX` — seviye ayarı (isteğe bağlı)
`window.MIX = { muzik: 1, efekt: 1, ambiyans: 1, anlatici: 1, oda: 0.25 }`
- Çarpanlar 0–2. `oda`: müziğe yankı (0 kuru … 1 büyük salon).
- Anlatıcı konuşurken müzik otomatik olarak alçalır. Son ses seviyesini Actions -14 LUFS'a getirir.

---

## 16. Performans bütçesi (bulutta GPU yok)

- **C16.1 ZORUNLU** Hedef: 1080p'de kare başına **≤ 0,4 sn** (2B), **≤ 2,5 sn** (3B). Actions provada ölçer; tahmini final süresi 5 saati aşarsa durur (E16).
- **C16.2 YASAK** `render` içinde:
  - tam ekran `getImageData` / `putImageData`
  - her karede yeni büyük tuval oluşturmak
  - tam ekran `ctx.filter = 'blur()'`
  - 10.000'den fazla `arc`/`lineTo` çağrısı
  - JSON ayrıştırma
  - büyük dizi oluşturmak
- **C16.3 ÖNERİ** Tekrarlanan şekilleri `Path2D` olarak hazırlıkta oluştur; parçacıkları `fillRect` ile çiz; dokuları `drawImage` ile kullan.
- **C16.4 ZORUNLU** 60 fps konseptlerde süre ≤ 30 sn (iki kat kare demek).

---

## 17. Teslim öncesi öz-kontrol listesi

Asistan kodu verdikten sonra bu listeyi **her maddeyi işaretleyerek** yazar. İşaretlenemeyen madde varsa kodu düzeltip tekrar verir.

```
ÖZ-KONTROL — <film_id> <revizyon>
[ ] FILM id/revizyon/konsept/fps/w/h senaryo.md ile aynı (C2.1)
[ ] DUR = senaryo süresi (±0,5)
[ ] SCENES: aynı kimlikler, 0'dan DUR'a boşluksuz; kasıtlı karanlık işaretli (C2.2–C2.3)
[ ] CHECKS: senaryodaki tüm K08 ölçütleri, aynı kimlik/zaman/metin (C2.4)
[ ] İskelet yapısı korundu; READY en sonda; fontlar yüklendikten sonra (C4.1, C12.1)
[ ] render içinde Math.random / Date / performance.now / rAF / setTimeout YOK (C5.1)
[ ] Kareden kareye durum YOK; her değer t'den (C5.2)
[ ] Tüm rastgelelik tohumlu (C5.3); tuval durumu her karede sıfırlanıyor (C5.5)
[ ] Zamanlar tek kaynaktan; EV/çizim aynı sabitleri kullanıyor (C6.1)
[ ] Geçişlerde boş kare yok (C6.3)
[ ] Tüm ölçüler U ile; innerWidth/innerHeight kullanılıyor (C11.1)
[ ] Güvenli alan, okunabilirlik, özne ≥ 1/3 kilit anlarda (C11.5–C11.6)
[ ] Türkçe karakterleri destekleyen font; IM Fell English yok (C12.1–C12.2)
[ ] TEXTS tüm yazıları bildiriyor; okuma süreleri yeterli (C12.4–C12.6)
[ ] EV tipleri yalnızca §15.2 listesinden; yataklarda d var (C15.4)
[ ] MUSIC enstrümanları izinli listeden, ≤ 2 paket, STYLE.md paletine uygun (C15.7)
[ ] Senaryodaki her görünür aksiyonun sesi EV'de (SENARYO S9.1)
[ ] Sessizlikler gerçekten sessiz (C15.2)
[ ] STYLE.md özeti kodun başında; değişmezler uygulanıyor; demo dosyası import edilmiyor (C14.1–C14.3)
[ ] (3B ise) tek renderer, render içinde new yok, bütçe içinde (C9.1–C9.3)
[ ] Toplam boyut ≤ 55 KB; dosyalar ayrı kod bloklarında, kısaltma yok (C0.3, C3.2)
```

---

## 18. Actions hata kodları ve düzeltme

Actions bir sorun bulursa Telegram'a (ve varsa GitHub Issue'ya) **"HATA RAPORU"** ile başlayan bir metin gönderir; kullanıcı bunu sohbete aynen yapıştırır. Blokta hata kodu, açıklama, kural kimliği ve varsa sayfanın hata mesajı ve satır numarası bulunur.

| Kod | Anlamı | Düzeltme |
|---|---|---|
| **E01** | `READY` 180 sn içinde `true` olmadı ya da sayfa yüklenmedi | `READY = true` en son satırda mı? `await` edilen bir yükleme takılıyor mu (font adı yanlış, resim yolu yanlış)? Sözdizimi hatası var mı? |
| **E02** | Sayfada JavaScript hatası (mesaj ve satır verilir) | Verilen satırı düzelt; tanımsız değişken, yanlış import adı, `null` erişimi |
| **E03** | Zorunlu dosya bulunamadı (404): script ya da modül yolu yanlış | Kütüphane yolları mutlak (`/core/lib.js`, `/node_modules/three/build/three.module.js`, `/node_modules/gsap/index.js`); film dosyaları göreli (`./film.js`); demo dosyası import etme (C14.3) |
| **E04** | `window.render` yok ya da fonksiyon değil | `window.render = (t) => {…}` tanımla |
| **E05** | `DUR` eksik ya da senaryo süresiyle uyuşmuyor | `DUR`'u senaryodaki `sure` yap |
| **E06** | `FILM` eksik ya da senaryoyla uyuşmuyor (alan adı verilir) | C2.1 |
| **E07** | `SCENES` hatalı: eksik sahne, boşluk, örtüşme, farklı kimlik | C2.2 |
| **E08** | Belirsiz kare: aynı `t` iki kez farklı çizildi | C5.1–C5.5: rastgelelik, birikmiş durum, sıfırlanmayan tuval durumu |
| **E09** | `render` sırasında yasak çağrı tespit edildi (`Math.random`, `Date.now`…) | C5.1 |
| **E10** | Boş ya da çok karanlık kare (zaman verilir) | Geçişte iki sahneyi birden çiz (C6.3); parlaklığı artır; kasıtlıysa sahneye `karanlik: true` |
| **E11** | Bilinmeyen `EV` tipi ya da eksik parametre (`d`) | §15.2 listesi |
| **E12** | `MUSIC` hatası: bilinmeyen enstrüman ya da nota | §15.4 listesi; `pitch` biçimi |
| **E13** | WebGL bağlamı kayboldu ya da birden fazla WebGL tuvali | C9.1; 3B'yi sadeleştir |
| **E14** | Kod boyutu sınırı aştı | Tekrarları fonksiyona al, yorumları kısalt; gerekirse `film.js`'ye böl |
| **E15** | Yazı okuma süresi yetersiz (yazı ve zaman verilir) | C12.4; `TEXTS` tam metni bildirmeli |
| **E16** | Kare çok yavaş; tahmini final süresi sınırı aşıyor | §16; 3B'yi sadeleştir, parçacık ve gölgeyi azalt |
| **E17** | `CHECKS` eksik ya da senaryoyla uyuşmuyor | C2.4 |
| **E18** | Font yüklenemedi ya da Türkçe karakter eksik | §12.1–12.2 |
| **E19** | Anlatıcı (VO) üretilemedi; film anlatıcısız çıktı (uyarı) | Sonra tekrar dene; metni kısalt |
| **E20** | Tuval boyutu pencereyle uyuşmuyor (sabit 1920 yazılmış) | `innerWidth` / `innerHeight` ve `U` kullan (C11.1) |

---

## 19. Düzeltme turu protokolü

- **C19.1 ZORUNLU** Kullanıcı Actions'ın "LLM'e yapıştır" bloğunu verdiğinde asistan:
  1. hatanın kök nedenini tek cümleyle söyler
  2. yalnızca gereken yeri değiştirir
  3. değişen dosyanın **tamamını** tekrar verir (C0.3)
  4. öz-kontrol listesini yeniden yazar
- **C19.2 YASAK** Hata düzeltirken senaryoyu, sahne zamanlarını ya da kabul ölçütlerini sessizce değiştirmek. Bunlar değişecekse senaryo revizyonu açılır (SENARYO S1.11–S1.12).
- **C19.3 ZORUNLU** Prova karelerine bakan kullanıcı bir ölçütün tutmadığını söylerse, asistan ilgili ölçüt kimliğini, sorunun nedenini ve düzeltmeyi yazar; sonra C19.1'i uygular.

---

## 20. Teslim: tek cevap, Telegram ile gönderim

Kullanıcı GitHub'a girmez. Asistanın son cevabını kopyalar ve Telegram botundaki **📋 Yapıştır** düğmesiyle gönderir (ya da `<film_id>.film.md` dosyasını bota atar). Bot metni repoya `gelen/` altına koyar; Actions dosyaları ayırıp `filmler/<film_id>/`'ye yazar, provayı ya da finali üretir ve sonucu Telegram'a gönderir.

- **C20.1 ZORUNLU — Biçim.** Teslim cevabı şu sırayla:
  1. Başlık (cevabın ilk satırları):
     ```
     ---
     film_teslim: 1
     film_id: <senaryodaki film_id>
     islem: prova
     ---
     ```
     `islem`: `prova` (varsayılan) ya da `final`. Kullanıcı açıkça "doğrudan final" demedikçe `prova`.
  2. Senaryo değiştiyse ya da ilk teslimse: tam `senaryo.md`, **dört** ters tırnaklı blokta: ````` ````markdown senaryo.md ````` … ````` ```` `````.
  3. Kod dosyaları, C0.3'teki gibi dosya adlı bloklarda (`index.html`, gerekirse `film.js`, `film2.js`).
  4. §17 öz-kontrol listesi (```` ```text ```` bloğu; Actions bunu yok sayar).
- **C20.2 ZORUNLU** Başlıktaki `film_id`, senaryodaki `film_id` ve koddaki `FILM.id` **aynıdır**. Aynı film için her turda aynı kimlik; yeni film yeni kimlik.
- **C20.3 ZORUNLU** Cevap bölünürse (C0.4) **her parça** aynı başlıkla başlar. Kullanıcı parçaları tek kutuda birleştirip bir kez gönderir.
- **C20.4 ÖNERİ** Asistan dosya oluşturabiliyorsa aynı içeriği `<film_id>.film.md` dosyası olarak da verir. Oluşturamıyorsa yalnızca metin yeterlidir.
- **C20.5 ZORUNLU** Teslimden sonra kullanıcıya tek cümle yazılır: **"Bu cevabı tamamen kopyala, Telegram'da 📋 Yapıştır ile gönder."** GitHub, Issue, dosya yolu ya da komut anlatılmaz.
- **C20.6 YASAK** Kodu düz Telegram mesajı olarak göndermeyi önermek: Telegram ters tırnak, `**` ve `__` işaretlerini biçimlendirmeye çevirip kodu bozar. Yalnızca 📋 Yapıştır sayfası ya da dosya.
- **C20.7 Telegram'da kullanıcının görecekleri** (asistan bilmeli, kullanıcı sorarsa anlatır): ⏳ başladı mesajı; bitince kontak sayfası, rapor ve video. Provada **🎬 Finali üret** ve **🔁 Tekrar prova** düğmeleri. Hata varsa "HATA RAPORU" metni (sohbete yapıştırılır, C19.1). Komutlar: `/prova <film>`, `/final <film>`, `/paket <film> [konsept]` (STYLE.md'nin tam metni dosya olarak gelir), `/durum`.
