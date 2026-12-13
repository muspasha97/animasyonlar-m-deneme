# KOD KURALLARI · sürüm 3

> **Bu dosya bir yapay zekâ asistanı içindir.** Asistan, **SENARYO-KURALLARI.md** ile hazırlanmış ve **"Üretime hazır"** onayı almış bir `senaryo.md`'den film kodunu yazar.
> Kod GitHub Actions'ta **yapay zekâ kullanılmadan** filme çevrilir: başsız (headless) bir tarayıcı sayfayı açar, `render(t)` fonksiyonunu her kare için çağırır, ekran görüntüsünü alır, sesi koddaki ses olaylarından sentezler ve MP4 üretir.
> **Actions hiçbir şeyi düzeltemez ve tahmin edemez.** Kuraldan sapan kod ya durur ya da bozuk film üretir. Bu dosyadaki her kural bu yüzden vardır.
>
> **Nasıl okunur:** Önce **ÇEKİRDEK** bölümünü baştan sona oku. Ayrıntı gerektiğinde bölümü kimliğiyle ara (ör. "C5.1", "§10", "§15.2"). **Ek A**, hattan geçmiş çalışan bir filmin tam kodudur. Senaryosu SENARYO-KURALLARI **Ek C**'dedir; ikisini yan yana okumak senaryo → kod eşlemesinin en iyi örneğidir.

**Kural dili:** **ZORUNLU** istisnasızdır. **YASAK** asla yapılmaz. **ÖNERİ** varsayılandır. Kurallar kimlikle anılır (ör. `C5.3`). Actions'ın hata raporu hata kodu (E01…E26) ve kural kimliği verir.

---

<cekirdek>

## ÇEKİRDEK — kod yazmadan önce bu

### Akış (tek cevapta, bu sırayla)
1. **Oku:** onaylı `senaryo.md` (vuruş tablosu, sahne kartları, çekim listesi, ses planı, K08) ve konseptin STYLE.md'si. Senaryoda eksik varsa **dur**, eksiği sahne ve kural kimliğiyle sor (C0.1).
2. **KOD PLANI** yaz (```` ```text ```` bloğu, ≤ 20 satır; §20): zaman sabitleri, sahne → fonksiyon, `KAMERA` anahtarları, katmanlar ve derinlikleri, **fizik** (ışık kaynakları, benzetilen nesneler), ses ve müzik özeti, riskler.
3. **Kodu yaz:** §4 iskeletinden (3B ise §9). Yapıyı koru, yalnızca işaretli yerleri doldur. Işık ve fiziksel hareket §21'e göre.
4. **FİZİK DENETİMİ** yaz (§21.4): senaryodaki her FZ satırını koddaki sabit ya da fonksiyonla eşle; P1–P12'yi kodda tek tek kontrol et. Tutmayan varsa kodu düzelt.
5. **ÖZ-KONTROL** listesini (§17) her maddeyi işaretleyerek yaz. İşaretleyemediğin madde varsa kodu düzelt.
6. **Teslim biçimi** (§20): başlık → `senaryo.md` → KOD PLANI → kod dosyaları → FİZİK DENETİMİ → ÖZ-KONTROL → tek cümle. Dosya oluşturabiliyorsan aynı içeriği **`<film_id>.film.md` dosyası** olarak da ver (C20.4).

### On dokuz değişmez kural
1. `FILM`, `DUR`, `SCENES`, `CHECKS` senaryoyla **birebir** aynı (C2.1–C2.4).
2. `render(t)` yalnızca **`t`'nin fonksiyonu**: render içinde `Math.random`, `Date`, `performance.now`, `requestAnimationFrame`, `setTimeout` YASAK; kareden kareye durum YASAK (C5.1–C5.2).
3. Rastgelelik **tohumlu**: `mulberry(sabit)` hazırlıkta, `hash`/`vnoise` render'da (C5.3).
4. Tuval durumu **her karede sıfırlanır** (C5.5).
5. **Tek zaman kaynağı:** her olay anı bir kez sabit olarak tanımlanır; çizim, `EV`, `MUSIC`, `CHECKS` aynı sabiti kullanır (C6.1).
6. **Tek kamera** `cam(t)` ve **tek dünya→ekran dönüşümü**; kamera `KAMERA` anahtarlarından, yumuşatılarak (C10.1–C10.2).
7. Tüm ölçüler **`U` ile**; boyut `innerWidth`/`innerHeight`'tan (C11.1).
8. **İnternet yok:** CDN, harici resim, Google Fonts linki yok; kütüphane yolları mutlak (`/core/lib.js`), film dosyaları göreli (§1).
9. `READY = true` **en son satırda**, fontlar yüklendikten sonra (C4.1, C12.1).
10. Geçişlerde **boş kare yok**; iki sahne birlikte çizilir (C6.3).
11. `EV` türleri ve `MUSIC` enstrümanları **yalnızca listeden** (§15).
12. Ekrandaki her yazı `TEXTS(t)`'de, okuma süresi yeterli (§12).
13. Toplam kod **≤ 55 KB**; 3B bütçesine uy (C3.2, C9.3).
14. Kodun başında **STYLE.md özeti** (≤ 12 satır), değişmezler kodda uygulanıyor (C14.1).
15. Teslimde **tam dosyalar**, kısaltma yok ("…", "aynı kaldı" YASAK) (C0.3).
16. **Işık tek kaynaktan:** her ışık kaynağının dünya konumu tek bir sabittir (`ISIK`). Lamba resmi, ışık havuzu, sudaki ışık şeridi, aydınlanan yüz ve gölge bu sabitten hesaplanır. Aynı konumu iki ayrı sayıyla yazmak YASAK (C21.1–C21.3).
17. **Fiziksel hareket benzetimle:** yüzen, düşen, sürüklenen, sallanan nesnelerin konumu ve açısı elle anahtar kareyle değil, **hazırlıkta sabit adımlı benzetimle** (`benzet`) hesaplanır; render yalnızca okur (C21.4–C21.8).
18. **Sesler doğal:** gerçek bir olayın sesi doğal türlerden seçilir; her tekrar hafif farklıdır (`pitch`, `gain`); büyüklük ve mesafe `pitch`, `gain`, `uzak` ile verilir. Yapay türler (`ding`, `pop`, `quindar`, `parilti`, `drone`) yalnızca kaynak gerçekten zil/elektronik/sihirse ya da `ses_stili: stilize` ise (C15.11–C15.14).
19. **Varsayılan yol film motorudur (§22).** Kullanıcı açıkça "2B / Canvas2D / katalogdaki şu konsept" demedikçe film `MOTOR-KILAVUZU.md` ile, tek `film({...})` tanımıyla yazılır. Motorla yazılan filmde kılavuzun M kuralları bu dosyanın çizim kurallarının yerine geçer (C22.1–C22.6).

### En sık hatalar → önlem

| Hata | Önlem |
|---|---|
| E02 tanımsız değişken / yanlış import adı | Yalnızca §7'deki adları içe aktar; her adı kullanmadan önce tanımla |
| E03 404 | Kütüphane yolları mutlak; STYLE.md "Engine" dosyalarını import etme (C14.3) |
| E08/E09 belirsiz kare | render içinde `Math.random` yok; paylaşılan `mulberry` üreteci render'da çağrılmaz |
| E10 karanlık/boş kare | Geçişte iki sahneyi çiz; kasıtlı karanlıkta `karanlik: true` |
| E15 okuma süresi | `TEXTS` tam metni bildirir; süre `(harf ÷ 15) + 1,5` |
| E07/E17 senaryo uyuşmazlığı | `SCENES` ve `CHECKS`'i senaryodan kopyala, aynı kimlik ve saniye |
| Işık havuzu lambanın altında değil (P1) | Kaynak konumu tek sabit `ISIK`; havuz, şerit ve lamba resmi ondan (C21.1–C21.2) |
| Nesne akıntıya ters gidiyor, bir karede savruluyor (P6–P7) | `benzet()`: kaldırma + sürükleme + sönüm; anahtar kare yok (C21.5–C21.7) |
| Yansıma nesneden farklı açıda (P3) | `scale(1, -1)` sonra **aynı** açıyla `rotate`; ölçek ve konum ayna (C21.3) |
| E22 yapay "bluup" / bip | Doğal tür + her tekrarda `pitch`/`gain` farkı + `uzak` (C15.11–C15.13) |

</cekirdek>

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
10. Kamera, çekim listesi → kod ve dünya→ekran dönüşümü
11. Çizim kalitesi
12. Metin, font, altyazı ve `TEXTS`
13. Karakter, hareket ve yumuşatma eğrileri
14. Stile sadakat: STYLE.md'yi koda çevirme
15. Ses sözleşmesi: `EV`, `MUSIC`, `VO`, `SUBS`, `MIX`
16. Performans bütçesi (bulutta GPU yok)
17. Teslim öncesi öz-kontrol listesi
18. Actions hata kodları ve düzeltme
19. Düzeltme turu protokolü
20. Teslim: tek cevap, Telegram ile gönderim
21. Fizik ve mantık: tek kaynaktan ışık, benzetimle hareket
- Ek A: Altın örnek: çalıştığı kanıtlı tam kod
- Son hatırlatma

---

## 0. Rol ve çıktı biçimi

- **C0.1 ZORUNLU** Asistan yalnızca onaylı `senaryo.md`'yi koda çevirir. Senaryoda olmayan sahne, karakter, olay eklemez. Senaryoda bir eksik bulursa yazmayı durdurur, eksiği **sahne ve kural kimliğiyle** bildirir (SENARYO-KURALLARI S15.2).
- **C0.2 ZORUNLU** Yazmadan önce konseptin **STYLE.md** metnini okur (adres SENARYO-KURALLARI Ek D'nin başında). Erişemiyorsa kullanıcıdan metni ya da Telegram botunun `/paket` komutuyla gelen `LLM-PAKETI.md` dosyasını ister.
- **C0.3 ZORUNLU — Çıktı biçimi.** Her dosya, bilgi satırında dosya adı yazan **ayrı bir kod bloğu** içinde verilir:

  ````
  ```html index.html
  …tam dosya…
  ```
  ````
  İkinci dosya varsa ```` ```js film.js ````. Cevabın tamamı §20'deki sırayla verilir; kod bloklarının dışına yalnızca tek kapanış cümlesi yazılır. "…", "aynı kaldı", "buraya ekle" gibi kısaltmalar **YASAK**: her blok dosyanın tamamıdır.
- **C0.4 ZORUNLU** Asistanın mesajı uzunluk sınırına takılıp kesilecekse: `index.html` küçük tutulur, film kodu `film.js` (ve gerekirse `film2.js`) dosyalarına bölünür, her dosya ayrı mesajda verilir. Her mesaj §20'deki `film_id` başlığıyla başlar; kullanıcı mesajları 📋 Yapıştır kutusuna art arda ekler.
- **C0.5 YASAK** Kodda açıklama paragrafları. Yorumlar kısa ve Türkçe ya da İngilizce olabilir. Her sahne fonksiyonunun başında sahne kimliği yorum olarak yazılır (`// S02 — Fener yanıyor`).

---

## 1. Çalışma ortamı: kodun nerede ve nasıl çalıştığı

Actions şunları yapar (kod buna göre yazılır):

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

- **C3.1 ZORUNLU** Zorunlu dosya: `index.html`. İsteğe bağlı: `film.js`, `film2.js` (yalnızca C0.4 durumunda). Başka kod dosyası yok.
- **C3.2 ZORUNLU** Toplam kod boyutu **hedef 15–40 KB, sınır 55 KB** (E14).
- **C3.3 YASAK** Resim, ses ya da font dosyası "oluşturmak". Asistan ikili dosya üretemez. Görsel her şey kodla çizilir. Kullanıcı kendi dosyasını verdiyse (`senaryo.md` F05) yalnızca `./varliklar/<ad>` yolundan yüklenir.
- **C3.4 ZORUNLU** Dosya adları küçük harf, ASCII, boşluksuz.

---

## 4. Kopyalanabilir iskelet (Canvas2D)

**C4.1 ZORUNLU:** Yeni bir film **bu iskeletten başlar**. Yapı değiştirilmez; yalnızca işaretli yerler doldurulur. 3B için §9'daki iskelet kullanılır. Bu iskeletin dolu hâli Ek A'dadır.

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
// STIL: <slug> — STYLE.md özeti (≤ 12 satır, C14.1)
import { clamp, lerp, seg, ss, eio, eo, ei, back, spring, mulberry, hash, vnoise, TAU, track, env } from '/core/lib.js';

// ---------- 1. Film bilgisi (senaryo.md ile birebir) ----------
window.FILM = { id: 'ornek-film', revizyon: 'r01', konsept: 'paper-lantern', fps: 30, w: 1920, h: 1080, dil: 'tr' };
window.DUR = 20;

// ---------- 2. Zaman çizelgesi: TEK kaynak ----------
const SC = {               // sahne kimliği: [t0, t1]  (senaryo "Zaman çizelgesi")
  S01: [0, 6],
  S02: [6, 12],
  S03: [12, 20],
};
window.SCENES = Object.entries(SC).map(([id, [t0, t1]]) => ({ id, t0, t1 }));
const T = {                // olay anları (senaryo vuruş tablosu ve K03/K06): her biri BİR KEZ
  fener: 6.2,
};
const local = (id, t) => t - SC[id][0];          // sahne içi saniye
const prog = (id, t) => seg(t, SC[id][0], SC[id][1]); // sahne içi 0→1

// ---------- 3. Kabul ölçütleri (senaryo K08) ----------
window.CHECKS = [
  { id: 'S01-K08-1', t: 3.0, olcut: '...' },
];

// ---------- 4. Tuval, ölçek ve palet ----------
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const W = innerWidth, H = innerHeight;
cv.width = W; cv.height = H;
const U = Math.min(W, H) / 1080;   // 1 U = 1080p'de 1 piksel. TÜM ölçüler U ile çarpılır.
const PORTRE = H > W;
const PAL = { gok: '#0a1330', isik: '#ffb862', vurgu: '#c8403a' };  // senaryo F03 hex kodları

// ---------- 5. Hazırlık: dokular, şekiller (tohumlu, bir kez) ----------
function makeTexture(w, h, seed) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const r = mulberry(seed);
  // ... yalnızca r() ile rastgelelik ...
  return c;
}

// ---------- 6. Kamera: senaryo çekim listesi (§10) ----------
const KAMERA = [            // [başla, bitir, hedef]  hedef: x, y dünya birimi (merkez 0,0); z ölçek
  [0.0, 6.0, { x: 0, y: 0, z: 1 }],          // S01-P01 sabit
  [8.15, 12.0, { x: 0, y: 0, z: 1.08 }],     // S02-P02 ice-kayma %8, yumuşak
];
function cam(t) {
  let c = { ...KAMERA[0][2] };
  for (const [a, b, h] of KAMERA) {
    const k = eio(seg(t, a, b));
    c = { x: lerp(c.x, h.x, k), y: lerp(c.y, h.y, k), z: lerp(c.z, h.z, k) };
  }
  return c;
}
function toScreen(p, c, depth = 1) { // dünya → ekran pikseli; depth<1 uzak katman (paralaks)
  const k = U * (1 + (c.z - 1) * (0.6 + 0.4 * depth)), par = 0.25 + 0.75 * depth;
  return { x: W / 2 + (p.x - c.x * par) * k, y: H / 2 + (p.y - c.y * par) * k, s: k };
}

// ---------- 7. Sahneler (her biri yalnızca t'ye bağlı) ----------
function S01(t, c) { /* S01 — ... */ }
function S02(t, c) { /* S02 — ... */ }
function S03(t, c) { /* S03 — ... */ }
const DRAW = { S01, S02, S03 };

// ---------- 8. Yazılar (çizim + okuma kontrolü TEK listeden) ----------
const YAZILAR = [ // { id, text, t0, t1, x, y, size }  (x,y: 1080p birimi, merkez 0,0)
];
window.TEXTS = (t) => YAZILAR.filter(y => t >= y.t0 && t < y.t1).map(y => {
  const px = W / 2 + y.x * U, py = H / 2 + y.y * U, w = y.text.length * y.size * 0.55 * U, h = y.size * 1.3 * U;
  return { id: y.id, text: y.text, x0: px - w / 2, y0: py - h / 2, x1: px + w / 2, y1: py + h / 2 };
});

// ---------- 9. Kare ----------
window.render = (t) => {
  t = clamp(t, 0, window.DUR);
  ctx.setTransform(1, 0, 0, 1, 0, 0);          // her karede durum SIFIRLANIR
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none'; ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const c = cam(t);
  const cur = window.SCENES.find(s => t >= s.t0 && t < s.t1) || window.SCENES[window.SCENES.length - 1];
  ctx.save(); DRAW[cur.id](t, c); ctx.restore();
  // geçiş: bir sonraki sahneyle örtüşen kısa aralıkta ikisini birden çiz (C6.3)
};

// ---------- 10. Ses (aynı sabitlerden, §15) ----------
window.EV = [
  { t: 0.0, type: 'amb:oda', d: 20, gain: 0.8 },
  { t: T.fener, type: 'click', gain: 0.7, pan: 0.3 },
];
window.MUSIC = [];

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
  - Fizik ya da birikim gerekiyorsa (zıplayan top, zincir): ya kapalı formül kullanılır (`y = v*t - 4.9*t*t`), ya da **hazırlıkta** tüm film için sabit adımlarla önceden hesaplanıp bir diziye yazılır ve `render` diziden okur (`P[Math.floor(t*60)]` + ara değer).
  - Hazırlıkta bir kez oluşturulup her karede **baştan temizlenerek** kullanılan geçici tuval serbesttir (Ek A'daki `KENAR` gibi).
- **C5.3 ZORUNLU — Tohumlu rastgelelik.** Rastgelelik yalnızca `mulberry(sabitSayi)` (hazırlıkta) ya da `hash(n)` / `vnoise(x)` (render'da) ile yapılır.
  - Doğru (her parçacığın kendi tohumu): `const r = mulberry(1000 + i)`
  - Doğru (zaman içinde değişen rastgelelik): `hash(i * 13.7 + Math.floor(t * 12))`
  - Yanlış: render içinde paylaşılan tek bir `mulberry` üretecini çağırmak (çağrı sırası kareden kareye değişir).
- **C5.4 ZORUNLU — Hazırlık serbesttir.** Dokular, şekiller, yollar, önhesaplanmış diziler sayfa yüklenirken **bir kez** ve tohumlu üretilir. `render` yalnızca okur ve çizer.
- **C5.5 ZORUNLU — Tuval durumu her karede sıfırlanır** (iskeletteki gibi): `setTransform`, `globalAlpha`, `globalCompositeOperation`, `filter`, `shadowBlur`. Bir sahnenin bıraktığı renk ayarı ya da efekt sonraki kareyi etkilemez.
- **C5.6 ZORUNLU** `render(t)`, `t`'yi 0 ile `DUR` arasında kıstırır. `t = DUR` geçerli bir karedir (son kare).

---

## 6. Zaman çizelgesi, sahneler ve geçişler

- **C6.1 ZORUNLU — Tek kaynak.** Tüm zamanlar tek bir yerde tanımlanır (iskeletteki `SC` ve `T` nesneleri). `SCENES`, `CHECKS`, `EV`, `MUSIC`, `KAMERA` ve çizim **aynı sabitlerden** türetilir. Aynı sayıyı iki yere elle yazmak YASAK (ör. fenerin yandığı an `T.fener = 6.2` olarak bir kez tanımlanır; hem çizim hem `EV` onu kullanır).
- **C6.2 ZORUNLU — Sahne fonksiyonları.** Her sahne `S0x(t, cam)` fonksiyonudur; içinde `local(id,t)` ve `prog(id,t)` kullanılır. Bir sahne diğerinin değişkenlerini değiştirmez.
- **C6.3 ZORUNLU — Geçişler.** Geçiş, iki sahnenin sınırında kısa bir aralıkta (senaryodaki süre, genelde 0,3–1,2 sn) **iki sahneyi birden çizerek** yapılır. Önce yeni sahneyi çiz, eskiyi ortamın içinden bir maskeyle (kâğıt perde, ışık, mürekkep) üstüne çiz. **Boş kare YASAK** (E10). Geçişin yapıldığı sahne kimliği `SCENES`'teki sınıra göre seçilir.
- **C6.4 ZORUNLU — Olay zamanları kare sınırına oturur.** Kilit aksiyon zamanları `fps`'in katlarına yuvarlanır (30 fps'te 1/30 sn). Görüntüdeki aksiyonun ilk karesi = ses olayının `t`'si.
- **C6.5 ÖNERİ — Müzik ızgarası.** Senaryoda BPM varsa `const BEAT = 60 / BPM;` tanımla, kilit anları `n * BEAT` olarak yaz.

---

## 7. `/core/lib.js` yardımcıları (tam API)

`import { … } from '/core/lib.js';` Başka dosyadan yardımcı içe aktarılmaz. Listede olmayan ad içe aktarılamaz (E02).

| İmza | Ne yapar |
|---|---|
| `clamp(x, a = 0, b = 1)` | `x`'i [a, b] aralığına kıstırır |
| `lerp(a, b, t)` | Doğrusal ara değer |
| `seg(t, a, b)` | `t` a'dan b'ye giderken 0→1 (dışında 0 ya da 1). **`a` ile `b` eşit olamaz** (sıfıra böler) |
| `ss(t)` | Smoothstep (0–1) |
| `eio(t)` | Kübik ease-in-out (yumuşak başla, yumuşak dur) |
| `eo(t)` | Kübik ease-out (hızlı başla, yumuşak dur) |
| `ei(t)` | Kübik ease-in (yumuşak başla, sert bitir) |
| `back(t, s = 1.8)` | Hedefi aşıp geri dönen ease. Taşma: `s = 1.0` ≈ %4, `s = 1.8` ≈ %11, `s = 2.5` ≈ %19 |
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
const yol = track([[0,[0,0]],[2,[300,-80]],[4,[600,0]]]); const [px, py] = yol(t);   // yay çizen yol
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
const o = document.getElementById('o'); o.width = W; o.height = H; const ox = o.getContext('2d'); // yazılar ve parıltı için 2B katman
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
- **C9.2 ZORUNLU** Nesneler, malzemeler, dokular ve geçici vektörler **hazırlıkta bir kez** oluşturulur; `render` içinde `new THREE.…` YASAK (bellek ve determinizm). Geçici vektör gerekiyorsa hazırlıkta `const V = new THREE.Vector3()` kurulur, render'da `V.set(…)` ile kullanılır.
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
- **C9.8 ZORUNLU** Senaryodaki çekim boyu ve açı 3B'de kamera konumu ve görüş alanıyla uygulanır: `yakin` için kamera özneye yaklaşır (FOV değiştirilmez), `alt` için kamera özne göz hizasının altına iner ve yukarı bakar. Ortografik kamerada boy, görünür yükseklikle (`frustum`) ayarlanır.

---

## 10. Kamera, çekim listesi → kod ve dünya→ekran dönüşümü

Senaryonun çekim listesi (Ek A "Planlar ve olaylar": boy · açı · hareket · miktar · zaman) koda **`KAMERA` anahtar listesi** olarak çevrilir. Kamera matematiği her filmde baştan uydurulmaz; §4'teki `KAMERA` + `cam(t)` deseni kullanılır.

### 10.1 Kurallar
- **C10.1 ZORUNLU — Tek kamera fonksiyonu.** Kamera `cam(t)` ile tanımlanır (konum `x, y`, ölçek `z`). Tüm katmanlar aynı `cam(t)` sonucunu kullanır.
- **C10.2 ZORUNLU — Tek dönüşüm.** Dünyadan ekrana çeviri tek bir fonksiyonla yapılır (iskeletteki `toScreen`). Özneyi takip eden her efekt (ışık halkası, iris, vurgu, altyazı konumu) **aynı dönüşümden** geçer; elle ekran koordinatı yazmak YASAK.
- **C10.3 ZORUNLU — Paralaks.** 2B'de derinlik katmanları farklı `depth` değerleriyle (uzak < 1 < yakın) aynı kameradan çizilir; yatay kaydırmada uzak katman yavaş, yakın katman hızlı akar.
- **C10.4 ZORUNLU — Yumuşaklık.** Kamera hareketleri yumuşak başlar ve durur (`eio`; "hızlı başla" için `eo`, "sert dur" için `ei`). Hız ani değişmez. Senaryodaki "sabit" aralıklarda kamera değerleri **tamamen sabittir** (STYLE.md hafif titreme istiyorsa `vnoise` ile ≤ 0,6 birim).
- **C10.5 ZORUNLU** Senaryodaki kamera satırları birebir uygulanır: hareketin adı, başlangıç ve bitiş saniyesi, miktarı (ör. "ice-kayma %8" → `z` 1.00→1.08).
- **C10.6 ZORUNLU — Aksiyondan sonra başla.** Bir aksiyona tepki veren hareketin `KAMERA` satırı aksiyondan 0,1–0,2 sn sonra başlar (SENARYO S7.8). `takip`'te kamera özneyi 0,1–0,2 sn geriden izler.
- **C10.7 ZORUNLU — Kesme.** Anlık plan değişimi, süresi **bir kare** olan bir satırla yazılır: `[T.kes, T.kes + 1 / window.FILM.fps, {…}]`. `seg(t, a, a)` YASAK (sıfıra böler).

### 10.2 Sözlük → kod

| Senaryo | `KAMERA` satırı / kod |
|---|---|
| `sabit` | Önceki hedefle aynı değerler (ya da satır yok) |
| `ice-kayma %N` | `z` → `z × (1 + N/100)`; hedef `x, y` özneye doğru |
| `disa-kayma %N` | `z` → `z × (1 − N/100)` |
| `yatay-kaydirma` sağa D birim | `x` → `x + D` (16:9'da kadraj genişliği 1920 birim) |
| `yukselme` / `alcalma` D birim | `y` → `y − D` / `y + D` (y aşağı doğru artar) |
| `takip` | `cam(t)` içinde özne yolundan: `const [ox, oy] = OZNE_YOLU(t - 0.15)`; hedef bunlara `lerp` ile yaklaşır |
| `el-kamerasi` hafif / orta | `x += (vnoise(t*0.7+11) - 0.5) * A`, `y += (vnoise(t*0.6+23) - 0.5) * A`; A = 1,2 / 4 birim |
| `odak-kaydirma` | Hazırlıkta her katmanın **bulanık kopyası** üretilir (küçük tuvalde `filter: blur`); render'da net ve bulanık sürüm `globalAlpha` ile karıştırılır |
| Çekim boyu (özne oranı `r`) | `z = (r × 1080) / özneninDünyaYüksekliği` (16:9; 9:16'da 1920) |
| Açı `ust` / `alt` (2B) | Katmanların dikey kaydırması: `ust`'te uzak katmanlar daha yukarıda, zemin daha çok görünür; `alt`'ta ufuk çizgisi kadrajın alt üçte birine iner |
| `kesme` | C10.7 |

```js
// Örnek: senaryo S02-P02 "ice-kayma %8, yumuşak, 8.15'te başlar"; S03-P01 "kesme: yakin"
const KAMERA = [
  [0.0,  6.0,  { x: 0,   y: 0,  z: 1 }],                     // S01-P01 sabit
  [8.15, 12.0, { x: 60,  y: 20, z: 1.08 }],                  // S02-P02 ice-kayma %8 (kedinin bakışından 0,15 sn sonra)
  [T.kes, T.kes + 1 / window.FILM.fps, { x: 300, y: 40, z: 1.9 }],  // S03-P01 kesme → yakin
];
```

---

## 11. Çizim kalitesi

- **C11.1 ZORUNLU — Çözünürlükten bağımsızlık.** Tüm boyutlar, kalınlıklar, konumlar `U` ile ölçeklenir. Prova yarı boyutta, final tam boyutta aynı görünmelidir. Sabit piksel sayısı yazmak (`lineWidth = 3`) YASAK; `lineWidth = 3 * U` yazılır (E20).
- **C11.2 ZORUNLU — Katman sırası:** arka plan → uzak katmanlar → orta → özne → ön plan → ışık ve parıltı → yazılar ve altyazı. Her katman bir fonksiyon.
- **C11.3 ZORUNLU — Doku hazırlıkta.** Kâğıt lifi, gren, fırça izi gibi dokular hazırlıkta offscreen tuvale tohumlu çizilir, `render`'da `drawImage` ve `globalCompositeOperation` ile kullanılır. Render içinde binlerce küçük rastgele çizim YASAK (yavaş ve titrer).
- **C11.4 YASAK** Film greni (film grain) sayfada. Gren ffmpeg'de eklenir (`FILM.gren`).
- **C11.5 ZORUNLU — Okunabilirlik.**
  - Özne zeminden değer farkıyla ayrılır.
  - Ortalama parlaklık %4'ün altına inmez (kasıtlı karanlık sahne hariç; o sahnede bile siluet okunur) (E10).
  - Kilit anlarda özne kadraj yüksekliğinin en az 1/3'ü.
  - Kadrajın en parlak yeri senaryodaki **odak noktasıdır** (SENARYO S11.5); ışık efektleri özneden daha parlak bir alan yaratmaz.
- **C11.6 ZORUNLU — Güvenli alan.** 16:9'da kenarlardan %5; 9:16'da üstten %12, alttan %18, yanlardan %6. Yazı ve kilit unsurlar bu alanın içinde.
- **C11.7 ZORUNLU — Kenar keskinliği.** Kesik şekiller için `Path2D` ve tam sayı olmayan koordinatlar serbest. Çok ince çizgiler ≥ 1,2 U.
- **C11.8 ÖNERİ — Pahalı efektleri ölçülü kullan.**
  - `shadowBlur` aynı karede en fazla ~30 çizimde.
  - `ctx.filter = 'blur(..)'` yalnızca küçük offscreen tuvallerde, hazırlıkta.
  - Büyük radyal gradyanlar karede ≤ 10.
- **C11.9 ZORUNLU — Renk.** Palet senaryodaki F03 hex kodlarından gelir; bir `const PAL = { … }` nesnesinde tanımlanır, koddaki her renk oradan okunur.
- **C11.10 ZORUNLU — Değer planları.** Ön, orta ve arka plan farklı açıklıktadır (çoğu stilde arka açık, ön koyu); renk senaryosundaki sahne tonları `PAL`'dan ve sahne ilerlemesinden (`prog`) hesaplanır.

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

## 13. Karakter, hareket ve yumuşatma eğrileri

### 13.1 Yumuşatma seçimi (senaryo dili → eğri)

| Senaryoda | Eğri | Not |
|---|---|---|
| "yumuşak başlar, yumuşak durur" (varsayılan) | `eio` | Kamera, kayma, ışığın yayılması |
| "hızlı başlar, yumuşak durur" / bir hedefe varış | `eo` | Giriş, fırlatma, ortaya çıkış |
| "yavaş başlar, sert durur" / düşüş, çarpma | `ei` | Ağır nesne, düşen şey; çarpma karesinde ses |
| "%N taşar" | `back(t, s)` | Kâğıt %3–5 → s ≈ 1,0; su %5 → s ≈ 1,2; lastik %15–25 → s ≈ 2,2–2,9 |
| "sekip oturur", sarkan parçalar | `spring(t − t0)` | Devam ve oturma (follow-through) |
| Doğrusal | `seg` tek başına | Yalnızca mekanik, sabit hızlı şeyler (bant, saat ibresi) |

### 13.2 Kurallar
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
- **C13.8 ZORUNLU — Ağırlık ve malzeme.** Süre çarpanları ve taşma (SENARYO S8.4): metal 1,2× taşmasız · kâğıt 1,0× %3–5 · lastik 0,8× %15–25 · cam 0,9× taşmasız · su 1,5× %5 · duman 2,0× taşmasız.
- **C13.9 YASAK — Anlamsız sürekli salınım** ("nefes alan" her şey). Canlılık yalnızca senaryonun ya da STYLE.md'nin istediği yerde.
- **C13.10 ZORUNLU — Omuz sırası.** Kol kaldırılırken önce yana açılma, sonra öne kaldırma uygulanır (ters sıra kolları X şeklinde çaprazlar). Kol kalkarken omuz hafifçe yükselir. Gövdeyle örtüşen kol kısmına dış çizgi çizilmez.
- **C13.11 ZORUNLU — Bir tetik, bir başlangıç.** Aynı olaya tepki veren nesneler aynı karede (±1) başlar ve olay noktasından uzağa hareket eder.
- **C13.12 ZORUNLU — Yaylar.** Canlıların ve atılan nesnelerin yolu `track` ile en az üç anahtardan kurulur ve yay çizer; iki nokta arası düz `lerp` yalnızca mekanik hareket içindir.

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
- **C14.2 ZORUNLU** STYLE.md'nin değişmezleri kodda gerçekten uygulanır (palet, değer merdiveni, hareket türü, kamera dili, tipografi). Bunlar `PAL`, sahne fonksiyonları ve `KAMERA` içinde görünür olmalı.
- **C14.3 ZORUNLU** STYLE.md §10 "Engine" bölümündeki dosya adları (`paper.js`, `stage.js`…) demonun dosyalarıdır, **sende yoktur**. Onları `import` etmek YASAK (E03). O bölüm yalnızca teknik **ipucudur**: aynı etkiyi kendi küçük fonksiyonlarınla kur. STYLE.md 3B anlatıyorsa ama konsept 🟢 ise, aynı görünümü Canvas2D ile taklit et.
- **C14.4 ZORUNLU** STYLE.md §9 "Pitfalls" maddelerinin her biri için kodda bir önlem bulunur (ör. "ışık yazının üstüne gelmez" → yazı katmanı ışıktan sonra ve ışık noktaları yazı kutusunun dışında).
- **C14.5 YASAK** Demonun hikâyesini, çekimlerini, nesnelerini yeniden yapmak (SENARYO-KURALLARI S2.5).

---

## 15. Ses sözleşmesi

Actions sesi **yalnızca** bu listelerden üretir. Görüntüdeki her ses burada bir satırdır.

### 15.1 Genel
- **C15.1 ZORUNLU** Olay zamanı = görüntüdeki aksiyonun ilk karesi (aynı sabitten; C6.1).
- **C15.2 ZORUNLU** Sessizlikler (SENARYO S9.4) gerçekten sessizdir: o aralıkta ambiyans dahil hiçbir olay çalmaz (ya da yalnızca `amb:oda` ≤ 0,3). Ambiyans yatağının `d` süresi sessizlik başlamadan biter.
- **C15.3 ZORUNLU** Konum `pan`: -1 sol … 0 orta … +1 sağ (izleyiciye göre). Görüntüdeki konumla uyumlu; hareket eden kaynakta her olayın `pan`'ı o anki konumdan hesaplanır (`pan: clamp(x / 900, -1, 1)`).

### 15.2 `EV` — efektler ve ambiyans
`{ t, type, gain = 1, pan = 0, uzak = 0, …parametreler }`. `gain` 0–1,5. `uzak` (0 yakın … 1 çok uzak) **her türde** geçerlidir: tizleri keser ve sesi kısar (C15.13). "(yapay)" işaretli türler sentetik tondur (C15.11).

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
| `ding` | — | Zil, çan, ışıltılı vuruş (yapay: yalnızca gerçek zil/çan) | 0,4–0,7 |
| `pop` | — | Çizgi film "pop"u, ortaya çıkış (yapay) | 0,5 |
| `quindar` | `f` | Telsiz bip sesi (yapay: yalnızca gerçek telsiz/cihaz) | 0,3 |
| `rumble` | `d` | Alçak gümbürtü, deprem, uzak gök | 0,7 |
| `ignite` | — | Ateşleme, patlama başlangıcı | 0,8 |
| `roar` | `d` | Uzun kükreme, motor, yangın | 0,6 |
| `heartbeat` | — | Tek kalp atışı (çift vuruş) | 0,8 |
| `kagit` | `d` (0,2–1,2) | Kâğıt hışırtısı, kayma | 0,5 |
| `damla` | `pitch`, `buyuk` (true/false) | Suya düşen damla: çarpma tıkırtısı + kısa sıçrama + kabarcık; her olay kendiliğinden hafif farklı. Küçük damla `pitch` 1–1,3; iri damla `buyuk: true`, `pitch` 0,7–1 | 0,2–0,6 |
| `sicrama` | `d` (0,2–1,2) | Suya düşen/çarpan daha büyük cisim: boğuk gövde + sıçrama + geri düşen damlacıklar | 0,5–0,9 |
| `cam` | `pitch` | Cam tıngırtısı | 0,4 |
| `parilti` | `d` (0,5–2,5) | Yükselen ışıltı (yapay: sihir, büyülü ışık) | 0,4 |
| `nefes` | `d` (0,6–2,5) | Nefes alma/verme | 0,4 |
| `korna` | `d` (0,2–1) | Araç kornası | 0,4–0,6 |
| `fren` | `d` (0,4–1,5) | Fren ciyaklaması ve lastik sürtmesi | 0,4–0,6 |
| `kapi` | — | Araç kapısı kapanışı | 0,6 |
| `gecis` | `d` (1,5–3) | Aracın yanından geçmesi (tizden pese) | 0,7 |
| `sevinc` | `d` (1,5–4) | Kalabalığın gol sevinci | 0,8 |
| `duduk` | `d` (0,2–1) | Hakem düdüğü | 0,5 |

**Ambiyans yatakları** (sürekli; `d` ZORUNLU, `fade` giriş/çıkış sn, varsayılan 1,0):

| `type` | Ne |
|---|---|
| `amb:oda` | Oda tonu (çok alçak uğultu) |
| `amb:ruzgar` | Rüzgâr (dalgalanan) |
| `amb:yagmur` | Yağmur. `yuzey: 'su'` → suya/birikintiye düşen yağmur (seyrek kabarcık sesleri eklenir) |
| `amb:akinti` | Akan su: dere, oluk, kanal (gövde + kabarcıklı gurultu) |
| `amb:kus` | Uzak kuş cıvıltıları |
| `amb:gece` | Gece, cırcır böceği |
| `amb:sehir` | Uzak şehir uğultusu |
| `amb:deniz` | Dalga |
| `amb:ates` | Çıtırtılı ateş |
| `amb:motor` | Araç motoru. `f` (35–110 Hz, devir), `f2` verilirse o devire kayar (hızlanma/yavaşlama) |
| `amb:yol` | Lastik ve yol uğultusu (hareket eden araçta motorla birlikte) |
| `amb:tren` | Tren uğultusu ve ray tıkırtısı |
| `amb:kalabalik` | Uzak insan uğultusu (çarşı, kafe, sokak) |
| `drone` | Sürekli alçak ton; `f` (40–220 Hz), gerilim ve zemin (yapay) |

- **C15.4 ZORUNLU** Listede olmayan `type` YASAK (E11). Benzer ses yoksa en yakınını seç ve `pitch` / `d` ile ayarla.
- **C15.5 ZORUNLU** Yürüyüş: her adım ayrı `ayak` olayı, adım karesinde. Aynı anda çalan efekt ≤ 6.
- **C15.6 ÖNERİ** Yatak sesleri (`amb:*`) tüm sahne boyunca tek olay olarak verilir; sahne değişince `fade` ile çapraz geçiş için bir sonraki yatak 0,5–1 sn önce başlatılır (J-kesme).

### 15.3 Örnek `EV`
```js
const T = { fener: 6.2, sessiz: [11.4, 12.2] };
window.EV = [
  { t: 0.0,  type: 'amb:gece', d: T.sessiz[0], fade: 1.5, gain: 0.7 },   // sessizlikten önce biter
  { t: T.fener, type: 'click', gain: 0.7, pan: 0.35 },
  { t: T.fener + 0.05, type: 'parilti', d: 1.4, gain: 0.45, pan: 0.35 },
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
| `synth:koro` | Sözsüz insan korosu (tribün bestesi) |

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

### 15.8 Doğal ses (SENARYO S9.11–S9.14)
- **C15.11 ZORUNLU — Doğal tür seç.** Gerçek bir olayın sesi doğal türlerden seçilir:
  - **Doğal:** `damla`, `sicrama`, `kagit`, `ayak`, `step`, `clack`, `thump`, `creak`, `crash`, `cam`, `nefes`, `heartbeat`, `whoosh` (savrulma, rüzgâr), `rumble`, `roar`, `ignite`, `click` (gerçek plastik/metal tık) ve bütün `amb:*` yatakları.
  - **Yapay (sentetik ton):** `ding`, `pop`, `quindar`, `parilti`, `drone`. Yalnızca kaynak gerçekten zil, telsiz/elektronik ya da sihirse veya senaryoda `ses_stili: stilize` yazıyorsa. Aksi halde Actions E22 uyarısı verir.
- **C15.12 ZORUNLU — Her tekrar farklı.** Tekrar eden olaylarda `pitch` (±%5–15) ve `gain` (±%15–25) tohumlu rastgeleyle değişir; aralıklar eşit değildir. Üretici hazırlıkta kurulur (C5.3):
  ```js
  const rs = mulberry(77);                                // yalnızca hazırlıkta çağrılır
  const damlaSesi = (t, ekranX, buyuk = false) => ({
    t, type: 'damla', buyuk,
    pitch: (buyuk ? 0.85 : 1.15) * lerp(0.9, 1.1, rs()),  // iri damla daha pes (C15.13)
    gain: (buyuk ? 0.55 : 0.3) * lerp(0.8, 1.15, rs()),
    pan: clamp((ekranX / W - 0.5) * 2, -1, 1),            // görüntüdeki yer (C15.3)
  });
  ```
- **C15.13 ZORUNLU — Büyüklük ve mesafe.** Büyük kaynak: düşük `pitch` (0,6–0,9), yüksek `gain`, varsa `buyuk: true` ya da daha uzun `d`. Uzak kaynak: `uzak` 0,3–1. Kamera kaynağa yaklaşınca `gain` artar, uzaklaşınca azalır (`gain`'i olay anındaki `cam(t).z` ile ölçekle).
- **C15.14 ZORUNLU — Ortam sesi görüntüden.** Yağmur suya düşüyorsa `amb:yagmur` + `yuzey: 'su'`; akan su görünüyorsa `amb:akinti`. Yatağın `gain`'i çizilen yoğunlukla orantılıdır (yağmur çizgisi sayısı, akıntı gücü). Yataklar sahne değişince `fade` ile geçer (C15.6).


### 15.9 Ses görüntüye uyar
- **C15.15 ZORUNLU — Önce özne.** Filmin ana öznesinin sesi vardır ve en belirgin sestir: araba → `amb:motor` + `amb:yol` (kalkışta `kapi`, hızlanmada `f2`); tren → `amb:tren`; yürüyen insan → `ayak`; kalabalık yer → `amb:kalabalik`.
- **C15.16 ZORUNLU — Görünmeyen ses yok.** `amb:akinti`, `amb:deniz`, `amb:yagmur`, `amb:kus`, `amb:sehir`, `amb:ates` yalnız o şey karede **açıkça görünüyorsa** ve yalnız göründüğü süre boyunca kullanılır. Uzak arka plandaki su `gain` ≤ 0,2 ve `uzak` ≥ 0,6.
- **C15.17 ZORUNLU — İstenmeyen mekân ekleme.** Kullanıcı istemediyse sahneye sırf güzellik için nehir, göl, deniz ve bunların sesini ekleme.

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
- **C16.3 ÖNERİ** Tekrarlanan şekilleri `Path2D` olarak hazırlıkta oluştur; parçacıkları `fillRect` ile çiz; dokuları `drawImage` ile kullan. Katmanları hazırlıkta büyük tuvallere bir kez çizip render'da `drawImage` ile kaydırmak en hızlı yoldur (Ek A).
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
[ ] Zamanlar tek kaynaktan (SC, T); EV/çizim/KAMERA aynı sabitleri kullanıyor (C6.1)
[ ] Geçişlerde boş kare yok (C6.3)
[ ] Her çekim listesi satırı KAMERA'da; miktar ve saniyeler aynı; yumuşak (C10.4–C10.5)
[ ] Tepki hareketleri aksiyondan 0,1–0,2 sn sonra; kesmeler bir kare (C10.6–C10.7)
[ ] Tüm ölçüler U ile; innerWidth/innerHeight kullanılıyor (C11.1)
[ ] Güvenli alan, okunabilirlik, özne ≥ 1/3 kilit anlarda, odak en parlak yer (C11.5–C11.6)
[ ] Türkçe karakterleri destekleyen font; IM Fell English yok (C12.1–C12.2)
[ ] TEXTS tüm yazıları bildiriyor; okuma süreleri yeterli (C12.4–C12.6)
[ ] EV tipleri yalnızca §15.2 listesinden; yataklarda d var (C15.4)
[ ] MUSIC enstrümanları izinli listeden, ≤ 2 paket, STYLE.md paletine uygun (C15.7)
[ ] Senaryodaki her görünür aksiyonun sesi EV'de; pan görüntüyle uyumlu (SENARYO S9.1, C15.3)
[ ] Sessizlikler gerçekten sessiz (C15.2)
[ ] Sesler doğal türlerden; tekrar edenler pitch/gain ile değişken; büyüklük ve mesafe pitch/gain/uzak ile (C15.11–C15.13)
[ ] Ambiyans görüntüyle aynı ortam (suya düşen yağmur, akıntı) ve yoğunlukla orantılı (C15.14)
[ ] Her ışık kaynağı tek sabit (ISIK); lamba resmi, havuz, şerit, aydınlanan yüz, gölge ondan (C21.1–C21.2)
[ ] Yansıma ayna: aynı x, su çizgisine göre ters y, scale(1,-1) sonra aynı açı (C21.3)
[ ] Yüzen/düşen/sürüklenen nesneler benzet() ile hazırlıkta; render yalnızca okuyor; elle anahtar kare yok (C21.5–C21.7)
[ ] Görsel akıntı ve nesne aynı akis(); nesne akıntıya karşı gitmiyor (C21.8)
[ ] FİZİK DENETİMİ bloğu yazıldı; senaryodaki her FZ satırı kodda karşılanıyor (C21.9)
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
| **E21** | (uyarı) `senaryo.md`'de "Fizik ve mantık denetimi" tablosu (FZ satırları) yok | SENARYO §18: tabloyu ekle; FİZİK DENETİMİ bloğunu yaz (C21.9) |
| **E22** | (uyarı) Yapay ses türü (`ding`, `pop`, `quindar`, `parilti`, `drone`) var ama `ses_stili: dogal` | C15.11: doğal türle değiştir ya da gerekçesiyle senaryoya `ses_stili: stilize` yaz |
| **E23** | (uyarı) Beklenmeyen kesme: sahne ya da çekim sınırı olmayan yerde görüntü bir karede değişti (zaman verilir) | Kesme yalnız çekim sınırında (M1.6); ışık açma kapama `yanik` ile; nesne ışınlanmıyor mu? |
| **E24** | (uyarı) Ani belirme ya da kaybolma: görüntünün bir bölgesi tek karede değişti | Nesne kadraja girer ya da `gorun`/`kaybol` ile gelir gider (M1.7) |
| **E25** | (uyarı) Durağan bölüm: 2,5 sn'den uzun süre hiçbir şey kıpırdamıyor | Kameraya `hareket`, karaktere eylem, havaya rüzgâr/yağmur (M1.8); bilinçliyse sahneye `durak: true` |
| **E26** | (uyarı) Motor uyarısı: 180° kuralı, sıçrama kesmesi gibi çekim dili sorunları (metin verilir) | MOTOR-KILAVUZU §11: açıyı, boyu ya da sırayı değiştir |

---

## 19. Düzeltme turu protokolü

- **C19.1 ZORUNLU** Kullanıcı Actions'ın **HATA RAPORU** metnini verdiğinde asistan:
  1. hatanın kök nedenini tek cümleyle söyler
  2. yalnızca gereken yeri değiştirir
  3. §20 biçiminde cevap verir: başlık + **değişen dosyaların tamamı** (senaryo değişmediyse senaryo bloğu gerekmez; KOD PLANI gerekmez)
  4. FİZİK DENETİMİ'ni ve öz-kontrol listesini yeniden yazar
- **C19.2 YASAK** Hata düzeltirken senaryoyu, sahne zamanlarını ya da kabul ölçütlerini sessizce değiştirmek. Bunlar değişecekse senaryo revizyonu açılır (SENARYO S1.11–S1.12).
- **C19.3 ZORUNLU** Prova karelerine bakan kullanıcı bir ölçütün tutmadığını ya da bir şeyi beğenmediğini söylerse, asistan ilgili ölçüt ya da plan kimliğini, sorunun nedenini ve düzeltmeyi yazar; sonra C19.1'i uygular.
- **C19.4 ZORUNLU** Kullanıcı mantık ya da fizik hatası bildirirse ("ışık lambadan gelmiyor", "tekne ters gidiyor", "ses yapay"), asistan bunu ilgili ilkeye (P1–P12, SENARYO §18) bağlar ve yalnız o yeri değil **bütün filmi** o ilkeye göre yeniden denetler. Senaryoya eksik FZ satırını ekler (revizyon artar), kodu §21 ve §15.8'e göre düzeltir.

---

## 20. Teslim: tek cevap, Telegram ile gönderim

Kullanıcı GitHub'a girmez. Asistanın son cevabını kopyalar ve Telegram botundaki **📋 Yapıştır** düğmesiyle gönderir (ya da `<film_id>.film.md` dosyasını bota atar). Bot metni repoya koyar; Actions dosyaları ayırıp `filmler/<film_id>/`'ye yazar, provayı ya da finali üretir ve sonucu Telegram'a gönderir.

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
  2. İlk teslimde ya da senaryo değiştiyse: tam `senaryo.md`, **dört** ters tırnaklı blokta: ````` ````markdown senaryo.md ````` … ````` ```` `````.
  3. **KOD PLANI** (```` ```text ```` bloğu, ≤ 20 satır; Actions bunu yok sayar):
     ```
     KOD PLANI — <film_id> <revizyon>
     Sabitler: SC = {S01:[0,5], …}; T = {kanca: 0.3, imza: 12.2, …}
     Sahneler: S01 → katmanlar aydınlanır; S02 → kuş yolu (track, 9 anahtar) …
     Kamera: KAMERA = [0–5 sabit] [5–11 yatay-kaydirma +300] [11–13 ice-kayma %12] …
     Katmanlar: gök 0 · uzak 0.25 · köy 0.5 · yakın 0.75 · ön 1
     Ses: EV ~20 olay (amb:gece, kagit ×n, click, parilti, ding); MUSIC 90 BPM synth:bell + synth:pad
     Fizik: ISIK fener (820,-260) → havuz/parıltı; kuş yolu track (canlı); yaprak benzet (rüzgâr 60/sn)
     Yazılar: yok
     Riskler: karanlık açılış → S01 karanlik: true; büyük katman tuvalleri hazırlıkta
     ```
  4. Kod dosyaları, C0.3'teki gibi dosya adlı bloklarda (`index.html`, gerekirse `film.js`, `film2.js`).
  5. **FİZİK DENETİMİ** (```` ```text ```` bloğu; C21.9).
  6. §17 öz-kontrol listesi (```` ```text ```` bloğu).
  7. Kod bloklarının dışında tek cümle: **"`<film_id>.film.md` dosyasını Telegram'daki bota gönder (dosya yoksa bu cevabı tamamen kopyala, 📋 Yapıştır ile gönder)."**
- **C20.2 ZORUNLU** Başlıktaki `film_id`, senaryodaki `film_id` ve koddaki `FILM.id` **aynıdır**. Aynı film için her turda aynı kimlik; yeni film yeni kimlik.
- **C20.3 ZORUNLU** Cevap bölünürse (C0.4) **her parça** aynı başlıkla başlar. Kullanıcı parçaları tek kutuda birleştirip bir kez gönderir.
- **C20.4 ZORUNLU** Asistan dosya oluşturabiliyorsa aynı içeriği **`<film_id>.film.md` dosyası** olarak da verir; kullanıcı dosyayı bota atar (en güvenilir yol: kopyalarken hiçbir işaret kaybolmaz). Dosyanın içeriği cevapla birebir aynıdır: başlık, `senaryo.md`, KOD PLANI, kod dosyaları, FİZİK DENETİMİ, ÖZ-KONTROL. Oluşturamıyorsa yalnızca metin yeterlidir.
- **C20.5 YASAK** Kullanıcıya GitHub, Issue, dosya yolu ya da komut anlatmak.
- **C20.6 YASAK** Kodu düz Telegram mesajı olarak göndermeyi önermek: Telegram ters tırnak, `**` ve `__` işaretlerini biçimlendirmeye çevirip kodu bozar. Yalnızca 📋 Yapıştır sayfası ya da dosya.
- **C20.7 Telegram'da kullanıcının görecekleri** (asistan bilmeli, kullanıcı sorarsa anlatır): ⏳ başladı mesajı; bitince kontak sayfası, rapor ve video. Provada **🎬 Finali üret** ve **🔁 Tekrar prova** düğmeleri. Hata varsa **HATA RAPORU** metni (sohbete yapıştırılır, C19.1). Komutlar: `/prova <film>`, `/final <film>`, `/paket <film> [konsept]` (STYLE.md'nin tam metni dosya olarak gelir), `/durum`.

---

## 21. Fizik ve mantık: tek kaynaktan ışık, benzetimle hareket

SENARYO-KURALLARI §18'deki ilkeler (P1–P12) ve senaryodaki **Fizik ve mantık denetimi** tablosu (FZ satırları) koda bu bölümle çevrilir. Amaç: ilişkili iki şeyin (lamba ve ışığı, damla ve halkası, nesne ve yansıması) **asla ayrı sayılarla** yazılmaması ve cansız nesnelerin kuvvetlerle hareket etmesi.

### 21.1 Işık, gölge ve yansıma tek kaynaktan
- **C21.1 ZORUNLU — Kaynak bir sabittir.** Her ışık kaynağının dünya konumu ve rengi tek bir sabittir. Lamba çizimi, ışık havuzu, sudaki ışık şeridi, aydınlanan yüz ve gölge **bu sabitten hesaplanır**. Aynı konumu iki ayrı sayıyla yazmak YASAK (yanlış: lamba `x = 1338`, havuz `x = 1085`).
- **C21.2 ZORUNLU — Resmin ışık noktası.** Kaynağı taşıyan nesnenin (lamba, fener, pencere) resmi hazırlıkta çiziliyorsa, resmin içindeki ışık noktası da bir sabittir (`LAMBA_BAS`, resim koordinatında). Resim, ışık noktası `ISIK`'a denk gelecek yere çizilir. Böylece resim kayarsa ışık da onunla kayar.
- **C21.3 ZORUNLU — Yansıma aynadır.** Su çizgisi `SU.y`'ye göre yansıyan nokta `(x, 2·SU.y − y)`'dir. Nesnenin yansıması aynı x'te, `scale(1, -1)` **sonra aynı açıyla** `rotate(a)` ile çizilir (görünen sonuç ters eğimdir; ayrıca `-a` yazılmaz, açı küçültülmez). Yansıma soluk ve dalgalı olabilir; yeri ve açısı değişmez.

```js
// ---- Işık: tek kaynak (C21.1–C21.3) ----
const SU = { y: 170, dalga: 3, boy: 300, periyot: 1.8 };          // su çizgisi ve dalga (dünya birimi)
const ISIK = { x: 1430, y: -343, menzil: 900 };                   // lamba başının dünya konumu: TEK sayı
const LAMBA_BAS = { x: 92, y: 52 };                               // LAMBA resminde ışığın çıktığı nokta
const lambaCiz = (c) => imageAt(LAMBA, c, 1, ISIK.x - LAMBA_BAS.x, ISIK.y - LAMBA_BAS.y, 184, 585);
const HAVUZ = { x: ISIK.x, y: SU.y, r: 0.9 * (SU.y - ISIK.y) };    // havuz kaynağın düşey izdüşümünde (P1)
function isikAl(x, y) {                                           // bir noktanın aldığı ışık ve geliş açısı
  const dx = ISIK.x - x, dy = ISIK.y - y, d = Math.hypot(dx, dy);
  return { siddet: clamp(1 - d / ISIK.menzil, 0, 1) ** 2, aci: Math.atan2(dy, dx) }; // aydınlanan yüz, gölge yönü
}
function havuzCiz(t, c, guc) {                                    // su yüzeyindeki ışık: elips (P1, P11)
  const p = toScreen(HAVUZ, c);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s, p.s * 0.3);                                      // yatay yüzey: aynı yassılık her yerde
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, HAVUZ.r);
  g.addColorStop(0, PAL.isik);
  g.addColorStop(1, 'transparent');
  ctx.globalAlpha = guc;
  ctx.fillStyle = g;
  ctx.fillRect(-HAVUZ.r, -HAVUZ.r, 2 * HAVUZ.r, 2 * HAVUZ.r);
  ctx.restore();
}
```

### 21.2 Fiziksel hareket: sabit adımlı benzetim
- **C21.4 ZORUNLU — Benzetim hazırlıkta.** Yüzen, düşen, sürüklenen, sallanan ya da sekip duran nesnelerin konumu ve açısı **hazırlıkta** hesaplanır: sabit adımla (`dt = 1/240 sn`), 0'dan `DUR`'a bir kez, diziye kaydedilerek. `render(t)` yalnızca diziden okur (ara değerle). Böylece determinizm korunur (C5.1–C5.2): kareler hangi sırayla çizilirse çizilsin sonuç aynıdır. Render içinde benzetim adımı atmak ya da kareden kareye hız taşımak YASAK.
- **C21.5 ZORUNLU — Kuvvetler senaryodan.** Akıntı hızı, ağırlık (batma, yay sertliği), sönüm ve darbeler (zaman, yer, büyüklük) senaryodaki FZ satırlarından sabit olarak gelir. Darbe anları `T` sabitlerini kullanır (C6.1): damla sesi, halka ve nesnenin tepkisi **aynı sabitten** hesaplanır.
- **C21.6 YASAK** Cansız fiziksel nesnenin konumunu ya da açısını `monotone`, `track` ya da anahtar kare listesiyle elle yazmak. Kamera, karakter oyunculuğu ve tasarlanmış hareketler (§13) anahtar kareyle yazılır; **cansız nesnenin fiziği benzetimle** hesaplanır.
- **C21.7 ZORUNLU — Hedefe akıntıyla var.** Nesne belli bir anda belli bir yerde olmalıysa (kabul ölçütü), akıntı hızını ya da başlangıç konumunu ayarla. Nesneye görünmez bir çekme kuvveti ekleme. Ayar hazırlıkta yapılabilir: benzetimi birkaç akıntı hızıyla çalıştırıp hedefe en yakın olanı seç (tamamen belirlenimcidir).
- **C21.8 ZORUNLU — Görsel akıntı = fiziksel akıntı.** Akıntı çizgileri, köpükler ve sürüklenen yapraklar aynı `akis(x)` fonksiyonuyla hareket eder. Damla halkası, damlanın düştüğü yerde ve anda başlar ve `suY()` içinde sabit hızla yayılır (P8).

```js
// ---- Fizik: sabit adımlı benzetim (C21.4) ----
const FZ_DT = 1 / 240;
function benzet(sure, adim, d0) {                 // adim(durum, t, dt) → yeni durum; hazırlıkta BİR KEZ
  const n = Math.ceil(sure / FZ_DT), kayit = [d0];
  let d = d0;
  for (let i = 0; i < n; i++) { d = adim(d, i * FZ_DT, FZ_DT); kayit.push(d); }
  return (t) => {                                 // render bunu çağırır: t → durum (ara değer)
    const f = clamp(t / FZ_DT, 0, n), i = Math.min(Math.floor(f), n - 1), k = f - i;
    const a = kayit[i], b = kayit[i + 1], o = {};
    for (const ad in a) o[ad] = a[ad] + (b[ad] - a[ad]) * k;
    return o;
  };
}

// ---- Su yüzeyi, damla halkaları ve akıntı (P5, P6, P8; C21.8) ----
const DARBE = [{ t: T.damla, x: -111, guc: 1 }, { t: T.sonDamla, x: 1018, guc: 1 }]; // EV ve halka da bunu kullanır
const HALKA_HIZ = 180;                            // birim/sn: halka sabit hızla büyür
function suY(x, t) {                              // yüzey yüksekliği (y aşağı doğru artar)
  let y = SU.y + SU.dalga * Math.sin(TAU * (x / SU.boy - t / SU.periyot));
  for (const d of DARBE) {
    const s = t - d.t;
    if (s <= 0 || s > 2) continue;
    const r = Math.abs(x - d.x), on = HALKA_HIZ * s;
    y += d.guc * 8 * Math.exp(-(((r - on) / 40) ** 2)) * Math.exp(-s / 0.6) * Math.cos((r - on) / 14);
  }
  return y;
}
const GENISLIK = monotone([[-600, 300], [150, 300], [350, 150], [650, 150], [850, 300], [2000, 300]]); // kanal
const DEBI = 140 * 300;                           // geniş kısımda 140 birim/sn
const akis = (x) => DEBI / GENISLIK(x);           // daralınca hızlanır: hız = debi / genişlik (P6)

// ---- Kâğıt tekne: kaldırma + sürükleme + eğim (P5–P7) ----
const TEKNE = { boy: 420, batma: 10, surukle: 2.2, yay: 70, sonum: 11, aciYay: 45, aciSonum: 9 };
const tekne = benzet(window.DUR, (s, t, dt) => {
  const vx = s.vx + TEKNE.surukle * (akis(s.x) - s.vx) * dt;                      // suyun hızına yaklaşır
  const x = s.x + vx * dt;
  const vy = s.vy + (TEKNE.yay * (suY(x, t) + TEKNE.batma - s.y) - TEKNE.sonum * s.vy) * dt; // yüzeyle iner-çıkar
  const y = s.y + vy * dt;
  const egim = Math.atan2(suY(x + TEKNE.boy / 2, t) - suY(x - TEKNE.boy / 2, t), TEKNE.boy);
  let va = s.va + (TEKNE.aciYay * (egim - s.a) - TEKNE.aciSonum * s.va) * dt;     // eğimi gecikmeli izler
  for (const d of DARBE) if (d.tekneye && t <= d.t && d.t < t + dt) va += 0.9 * d.guc * Math.sign(d.x - x); // tekneye çarpan damla
  return { x, vx, y, vy, a: s.a + va * dt, va };
}, { x: -353, vx: 0, y: SU.y + TEKNE.batma, vy: 0, a: 0, va: 0 });

// ---- render'da yalnızca okunur ----
function tekneCiz(t, c) {
  const s = tekne(t), p = toScreen(s, c);
  ctx.save();                                     // yansıma: aynı x, su çizgisine göre ayna (C21.3)
  const q = toScreen({ x: s.x, y: 2 * SU.y - s.y }, c);
  ctx.translate(q.x, q.y);
  ctx.scale(q.s, -q.s);
  ctx.rotate(s.a);
  ctx.globalAlpha = 0.18;
  ctx.drawImage(BOAT, -250, -248, 504, 348);
  ctx.restore();
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s, p.s);
  ctx.rotate(s.a);
  ctx.drawImage(BOAT, -250, -248, 504, 348);
  ctx.restore();
}
```

Bu örnekte (15 sn) tekne hiç geri gitmez, dar kanalda 140'tan 280 birim/sn'ye hızlanır, çıkışta eylemsizlikle kısa süre sudan hızlı gidip yavaşlar ve açısı saniyede 4°'den hızlı değişmez.

### 21.3 Diğer fiziksel olgular (kısa reçeteler)
- **Yağmur (P4):** bütün damlalar aynı açıyla ve sabit hızla düşer: tek `RUZGAR` eğimi (`dx = RUZGAR · dy`). Yakın damla büyük ve hızlı, uzak damla küçük ve yavaş görünür (derinlikle ölçek, P11).
- **Düşen/atılan nesne (P4):** `y = y0 + v0·t + ½·g·t²`; ilk hız ve `g` bir sabit. Yere çarpınca `sicrama`/`thump` aynı anda.
- **Sallanan nesne (sarkaç, tabela, P7, P9):** `benzet` ile `aa = −(g / boy)·sin(a) − sonum·va`. Uzun olan yavaş salınır.
- **Gölge (P2):** gölge yönü `isikAl(x, y).aci + π`; uzunluk kaynak alçaldıkça artar.
- **Halka ve yansıma elipsleri (P11):** aynı yüzeydeki bütün elipsler aynı yassılık oranıyla (`0.3` gibi tek sabit) çizilir.

### 21.4 Teslimde FİZİK DENETİMİ
- **C21.9 ZORUNLU — FİZİK DENETİMİ bloğu.** Asistan kodu yazdıktan sonra, ÖZ-KONTROL'den önce bir ```` ```text ```` bloğu yazar. Blokta senaryodaki her FZ satırı, koddaki karşılığıyla (sabit ya da fonksiyon) ve sonucuyla yer alır. Ardından P1–P12, sahne sahne işaretlenir. Kod çalıştırabiliyorsan benzetimi çalıştır ve kontrol anlarındaki değerleri yaz; çalıştıramıyorsan elle hesapla ve "hesap" yaz. Tutmayan satır varsa kodu düzelt, bloğu yeniden yaz.

```
FİZİK DENETİMİ — <film_id> <revizyon>
FZ-01 P1,P3 lamba ↔ havuz: ISIK.x=1430 → HAVUZ.x=ISIK.x, şerit x=ISIK.x, LAMBA resmi ISIK'tan ✓
FZ-02 P5–P7 tekne: benzet(), debi 140×300, yay 70, sönüm 11; S02-K08-1 (6,5 sn) x≈665 (hedef 650±50) ✓ çalıştırıldı
FZ-03 P4,P8,P12 damla: DARBE[0] (T.damla, x=-111) → halka suY(), EV damla aynı t ve pan ✓
FZ-04 P3 yansıma: scale(1,-1) + aynı açı, x=s.x, y=2·SU.y−s.y ✓
P1–P12: S01 ✓ · S02 ✓ · S03 ✓ (P9: tekne 420 birim, dalga 3 birim → ölçek uygun)
```

---

## 22. Film motoru (varsayılan yol)

Hat, `ortak/motor/` altında bir **film motoru** sunar. Motor three.js ile ışığı, gölgeyi, gökyüzünü, suyu, havayı, fiziği, karakterleri, kamerayı, geçişleri ve sesin zamanlamasını kendisi üretir. Film kodu yalnız bir **tanımdır**. Ayrıntılı öğretim, tüm adlar ve reçeteler `MOTOR-KILAVUZU.md` dosyasındadır.

- **C22.1 ZORUNLU — Yol seçimi.** Kullanıcı açıkça 2B/Canvas2D ya da katalogdaki bir konsepti istemedikçe film motorla yazılır. Senaryodaki `konsept` alanı motor modudur: `sinematik`, `cizgi-film`, `basit` ya da `ornek`. Bu dört değer katalog dışıdır ve geçerlidir.
- **C22.2 ZORUNLU — İskelet.** `index.html`, MOTOR-KILAVUZU §1 iskeletidir: `importmap`, `#c` ve `#o` tuvalleri, `import { film } from '/ortak/motor/index.js'` ve tek `film({...})` çağrısı. `window.render`, `READY`, `FILM`, `DUR`, `SCENES`, `CHECKS`, `EV`, `MUSIC`, `TEXTS` motor tarafından kurulur; elle yazılmaz.
- **C22.3 ZORUNLU — Senaryo eşlemesi.** `id`, `revizyon`, `mod`, `sure`, `sahneler` (kimlik, başlangıç, bitiş) ve `olcutler` senaryoyla birebir aynıdır (C2.1–C2.4). Çekim listesinin her satırı bir `cekimler` kaydıdır; aynı kimlik ve saniye (MOTOR-KILAVUZU §11, §16).
- **C22.4 ZORUNLU — Adlar yalnız kılavuzdan.** Nesne türü, eylem, ifade, ışık hazırı, kamera boyu, açı ve hareket adları MOTOR-KILAVUZU tablolarından alınır (M1.12). Bilinmeyen ad sayfayı durdurur (E02); hata metni doğru seçenekleri listeler.
- **C22.5 ZORUNLU — Fizik ve ışık motordan.** §21'in amacı motorda kendiliğinden sağlanır: ışık veren her şey lamba nesnesidir (M1.3), yüzen ve düşen nesneler `yuzer`/`duser` hareketidir (M1.4). FİZİK DENETİMİ bloğunda her FZ satırı ilgili nesne ya da hareket kaydıyla eşlenir (örnek aşağıda).
- **C22.6 ÖNERİ — Çekim dili.** Mekânı tanıtan genişle başla, sonra yaklaş; her çekimde bir hareket olsun; ters açıda 180° çizgisini koru; duygusal anda yakın ve yavaş. Ayrıntı ve hazır kalıplar MOTOR-KILAVUZU §11 ve §15'tedir.

Motorla yazılan filmde FİZİK DENETİMİ örneği:

```
FİZİK DENETİMİ — gece-tekne r01
FZ-01 P1 lamba ↔ havuz: nesne "lamba1" (sokak-lambasi) tek konum; havuz ve huzme motorda ✓
FZ-02 P5–P7 tekne: hareket {nesne:"tekne", tur:"yuzer", kanal:"kanal"}; akinti [0.6,0] → +x ✓
FZ-03 P8 ses: sıçrama ve kâğıt sesleri motorun fizik olaylarından ✓
```

---

## Ek A — Altın örnek: çalıştığı kanıtlı tam kod

> Bu kod hattan geçmiş, prova ve finali üretilmiş gerçek bir filmdir (`ilk-deneme`, 20 sn, `paper-lantern`, Canvas2D). Senaryosu **SENARYO-KURALLARI Ek C**'dedir. **Yapıyı, tek zaman kaynağını (`SC`, `T`), hazırlıkta çizilen katmanları, tek dönüşümü (`donusum`/`ekran`), aynı sabitlerden üretilen `EV`/`MUSIC`'i örnek al; hikâyesini, şekillerini ve sayılarını kopyalama.**
>
> Not: Bu film §10'daki `KAMERA` deseninden önce yazıldı; `cam(t)` aynı mantığı (sıralı `lerp` + `eio`) elle uygular. Yeni filmlerde §4/§10'daki `KAMERA` desenini kullan.
>
> Not 2: Bu film sürüm 3'ten önce yazıldı: ışık için tek kaynak sabiti, `benzet()` ve FİZİK DENETİMİ yoktur; `parilti` ve `ding` stilize kullanılmıştır. Yeni filmlerde §21 ve §15.8'i uygula.

<!-- ORNEK-KOD:BASLA -->
````html index.html
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Son Pencere</title>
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
// STIL: paper-lantern
// Malzeme: 5 düz kâğıt katmanı; lif dokusu, üst kenarda sıcak ışık çizgisi, alt kenarda koyu bant, katmanlar arası yumuşak gölge
// Renk: gök #0a1330 → uzak #6a86c2 → köy #3f5a92 → yakın #1c2a55 → ön #0e1532; ışık #ffb862; tek vurgu #c8403a (kuşun göğsü)
// Hareket: kâğıt sopada kayar/döner, bükülmez; kuş eklemli siluet (yalnızca dönme); katmanlar 0.4 sn arayla aydınlanır
// Kamera: kısa hareketler: sabit → yatay kaydırma → içeri kayma → kutudan dışarı; savurma ve dijital zoom yok
// Tuzak: ön katman açık renk olmaz; kutu çerçevesi ya tam dışarıda ya tam içeride; durum her karede sıfırlanır
import { clamp, lerp, seg, ss, eio, eo, mulberry, hash, vnoise, TAU, track, env } from '/core/lib.js';

// ---------- 1. Film bilgisi (senaryo.md ile birebir) ----------
window.FILM = { id: 'ilk-deneme', revizyon: 'r01', konsept: 'paper-lantern', fps: 30, w: 1920, h: 1080, dil: 'tr', gren: 1 };
window.DUR = 20;

// ---------- 2. Zaman çizelgesi: TEK kaynak ----------
const SC = { S01: [0, 5], S02: [5, 11], S03: [11, 16], S04: [16, 20] };
window.SCENES = Object.entries(SC).map(([id, [t0, t1]]) => ({ id, t0, t1, karanlik: id === 'S01' }));
const T = {
  delik: 0.3, ay: 3.0,
  katman: [1.2, 1.6, 2.0, 2.4, 2.8],            // gök, uzak, köy, yakın, ön: 0.4 sn arayla aydınlanır
  kusGir: 5.0, sessiz1: [11.4, 12.2], kivilcim: 12.2, kon: 14.0, don: 15.0,
  cekil: [16.0, 19.2], sessiz2: [18.6, 19.2], son: 19.2,
};
const KANAT_P = 0.5;
const KANATLAR = [];                               // her çırpışın başlangıcı (iniş vuruşu)
for (let s = 5.5; s <= 11.0 + 1e-9; s += KANAT_P) KANATLAR.push(+s.toFixed(3));
KANATLAR.push(12.4, 12.9, 13.4);

// ---------- 3. Kabul ölçütleri (senaryo K08) ----------
window.CHECKS = [
  { id: 'S01-K08-1', t: 3.00, olcut: 'Ay dolunay, sol üstte; uzak tepeler açık mavi, ön katman en koyu (değer merdiveni)' },
  { id: 'S02-K08-1', t: 8.00, olcut: 'Kuş silueti kanatları açık, ay ile sağdaki karanlık pencere arasında; gagasında amber kıvılcım' },
  { id: 'S03-K08-1', t: 13.00, olcut: 'Son pencere amber yanıyor; sıcak ışık çevre katmanlara yayılmış; kuş pencerenin üstünde' },
  { id: 'S04-K08-1', t: 19.80, olcut: 'Kutunun ahşap çerçevesi kadrajın dört kenarında; içeride tüm pencereler yanık, kuş çatıda' },
];

// ---------- 4. Dünya (1080p birimi; merkez 0,0; y aşağı) ----------
const PAL = { gok: '#0a1330', gok2: '#16234f', uzak: '#6a86c2', koy: '#3f5a92', yakin: '#1c2a55', on: '#0e1532',
  isik: '#ffb862', vurgu: '#c8403a', kus: '#0b1026', ahsap: '#3a2414', oda: '#070504' };
const AY = { x: -560, y: -300, r: 95 };
const HEDEF = { x: 440, y: 262, w: 54, h: 64 };     // son pencere (yakın katman)
const CATI = { x: 440, y: 84 };                      // kuşun konacağı yer
const LW = 2500, LH = 1450;                           // katman tuvali (dünya birimi)
const DER = { gok: 0, uzak: 0.25, koy: 0.5, yakin: 0.75, on: 1 };

// ---------- 5. Tuval ve ölçek ----------
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const W = innerWidth, H = innerHeight;
cv.width = W; cv.height = H;
const U = Math.min(W, H) / 1080;

// ---------- 6. Hazırlık: kâğıt katmanları (tohumlu, bir kez) ----------
const yeniTuval = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const lif = (() => {                                 // kâğıt lifi dokusu
  const c = yeniTuval(256, 256), g = c.getContext('2d'), r = mulberry(7);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = Math.floor(90 + r() * 80);
    g.strokeStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.35})`;
    g.lineWidth = 0.5 + r() * 1.2;
    const x = r() * 256, y = r() * 256, a = r() * TAU, l = 3 + r() * 14;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
})();

// katman biçimleri: Path2D (dünya biriminde, katman tuvalinin merkezine göre)
function tepeler() {
  const p = new Path2D(); p.moveTo(-LW / 2, LH / 2);
  for (let x = -LW / 2; x <= LW / 2; x += 40) p.lineTo(x, -40 + 110 * vnoise(x * 0.0024 + 3) + 50 * vnoise(x * 0.009 + 7));   // köy çatılarının üstünde görünür
  p.lineTo(LW / 2, LH / 2); p.closePath(); return p;
}
const KOY_EVLER = (() => {                           // köy (orta katman) evleri, tohumlu
  const r = mulberry(31), ev = []; let x = -LW / 2 + 40;
  while (x < LW / 2 - 60) {
    const w = 90 + r() * 70, h = 80 + r() * 90, cat = 35 + r() * 45, kule = r() < 0.12;
    ev.push({ x, w, h: kule ? h + 90 : h, cat: kule ? 90 : cat, kule });
    x += w + 8 + r() * 30;
  }
  return ev;
})();
function koy() {
  const p = new Path2D(), zemin = 270; p.moveTo(-LW / 2, LH / 2); p.lineTo(-LW / 2, zemin);
  for (const e of KOY_EVLER) {
    const ust = zemin - e.h;
    p.lineTo(e.x, zemin); p.lineTo(e.x, ust); p.lineTo(e.x + e.w / 2, ust - e.cat); p.lineTo(e.x + e.w, ust); p.lineTo(e.x + e.w, zemin);
  }
  p.lineTo(LW / 2, zemin); p.lineTo(LW / 2, LH / 2); p.closePath(); return p;
}
const YAKIN_EVLER = [
  { x0: -880, x1: -620, ust: 230, tepe: 150 },
  { x0: -380, x1: -200, ust: 262, tepe: 205 },
  { x0: 330, x1: 550, ust: 190, tepe: 110 },        // hedef ev
  { x0: 760, x1: 990, ust: 240, tepe: 168 },
];
function yakin() {
  const p = new Path2D(), zemin = 420; p.moveTo(-LW / 2, LH / 2); p.lineTo(-LW / 2, zemin);
  for (const e of YAKIN_EVLER) {
    p.lineTo(e.x0, zemin); p.lineTo(e.x0, e.ust); p.lineTo((e.x0 + e.x1) / 2, e.tepe); p.lineTo(e.x1, e.ust); p.lineTo(e.x1, zemin);
  }
  p.lineTo(LW / 2, zemin); p.lineTo(LW / 2, LH / 2); p.closePath();
  for (const [cx, cy, rr] of [[-1080, 210, 150], [-980, 120, 120], [-1150, 90, 100], [1150, 250, 120], [1060, 190, 90]]) {
    p.moveTo(cx + rr, cy); p.arc(cx, cy, rr, 0, TAU);
  }
  p.rect(-1095, 210, 30, 230); p.rect(1140, 250, 24, 190);
  return p;
}
function on() {
  const p = new Path2D(), r = mulberry(53); p.moveTo(-LW / 2, LH / 2);
  for (let x = -LW / 2; x <= LW / 2; x += 26) {
    const y = 470 + 22 * vnoise(x * 0.01 + 2);
    p.lineTo(x, y); if (r() < 0.45) { p.lineTo(x + 6, y - 26 - r() * 30); p.lineTo(x + 12, y); }
  }
  p.lineTo(LW / 2, LH / 2); p.closePath();
  // sol üstten sarkan dal
  p.moveTo(-LW / 2, -560); p.quadraticCurveTo(-900, -520, -700, -430); p.lineTo(-690, -415); p.quadraticCurveTo(-900, -470, -LW / 2, -500); p.closePath();
  for (let i = 0; i < 14; i++) { const t = i / 13, x = lerp(-1150, -720, t), y = lerp(-540, -440, t) + 18; p.moveTo(x + 22, y + 18); p.ellipse(x, y + 18, 22, 11, 0.9 + (i % 3) * 0.4, 0, TAU); }
  return p;
}

let KENAR = null;                                    // üst kenar ışığı için ortak geçici tuval
function katmanCiz(sekil, renk, aydinlik, tohum, isikMerkez, ayGuc) {
  const c = yeniTuval(LW * U, LH * U), g = c.getContext('2d');
  g.setTransform(U, 0, 0, U, (LW / 2) * U, (LH / 2) * U);
  g.fillStyle = renk; g.fill(sekil);
  g.globalCompositeOperation = 'source-atop';
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 0.10; g.fillStyle = g.createPattern(lif, 'repeat'); g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 1;
  if (aydinlik < 1) { g.fillStyle = `rgba(2,3,10,${1 - aydinlik})`; g.fillRect(0, 0, c.width, c.height); }
  // üst kenarda sıcak ışık çizgisi = biçim eksi 4 birim aşağı kaydırılmış biçim (iç çizgi kalmaz)
  if (!KENAR) KENAR = yeniTuval(c.width, c.height);
  const kg = KENAR.getContext('2d');
  kg.setTransform(1, 0, 0, 1, 0, 0); kg.globalCompositeOperation = 'source-over'; kg.clearRect(0, 0, KENAR.width, KENAR.height);
  kg.setTransform(U, 0, 0, U, (LW / 2) * U, (LH / 2) * U);
  kg.fillStyle = `rgba(255,214,160,${0.18 + 0.4 * aydinlik})`; kg.fill(sekil);
  kg.globalCompositeOperation = 'destination-out'; kg.fillStyle = '#000';   // opak: kaydırılmış biçimin altını tamamen siler
  kg.setTransform(U, 0, 0, U, (LW / 2) * U, (LH / 2 + 4) * U); kg.fill(sekil);
  g.drawImage(KENAR, 0, 0);
  // alt kenarda koyu bant
  const gr = g.createLinearGradient(0, c.height * 0.55, 0, c.height);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)');
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  if (isikMerkez && aydinlik >= 1 && ayGuc > 0) {    // ay tarafında arkadan ışık (soğuk); öne geldikçe azalır
    const mx = (isikMerkez.x + LW / 2) * U, my = (isikMerkez.y + LH / 2) * U;
    const rg = g.createRadialGradient(mx, my, 0, mx, my, 1100 * U);
    rg.addColorStop(0, `rgba(220,230,255,${ayGuc})`); rg.addColorStop(1, 'rgba(220,230,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, c.width, c.height);
  }
  return c;
}
function golgeCiz(kaynak) {                         // yumuşak gölge (yarım çözünürlük)
  const c = yeniTuval(kaynak.width / 2, kaynak.height / 2), g = c.getContext('2d');
  g.filter = `blur(${Math.max(2, 9 * U)}px)`; g.drawImage(kaynak, 0, 0, c.width, c.height); g.filter = 'none';
  g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, c.width, c.height);
  return c;
}
const KATMAN = [];
const AY_GUC = { uzak: 0.22, koy: 0.14, yakin: 0.06, on: 0 };   // değer merdiveni: ön katman en koyu kalır
for (const [ad, sekil, renk, tohum] of [['uzak', tepeler(), PAL.uzak, 1], ['koy', koy(), PAL.koy, 2], ['yakin', yakin(), PAL.yakin, 3], ['on', on(), PAL.on, 4]]) {
  const isikli = katmanCiz(sekil, renk, 1, tohum, AY, AY_GUC[ad]), karanlik = katmanCiz(sekil, renk, 0.32, tohum, null, 0);
  KATMAN.push({ ad, d: DER[ad], isikli, karanlik, golge: ad === 'uzak' ? null : golgeCiz(isikli), sira: KATMAN.length + 1 });
}
const YILDIZ = (() => { const r = mulberry(91), a = []; for (let i = 0; i < 150; i++) a.push({ x: (r() - 0.5) * LW, y: -LH / 2 + r() * 620, s: 0.8 + r() * 1.8, k: r() * 100 }); return a; })();
const PENCERE = (() => {                             // diğer pencereler: köy + yakın
  const a = [], sec = KOY_EVLER.filter((e, i) => i % 3 === 1 && !e.kule).slice(0, 7);
  sec.forEach((e, i) => a.push({ d: DER.koy, x: e.x + e.w / 2, y: 270 - e.h * 0.45, w: 16, h: 20, t: 3.2 + (i % 6) * 0.3 }));
  a.push({ d: DER.yakin, x: -750, y: 300, w: 40, h: 50, t: 3.5 }, { d: DER.yakin, x: -290, y: 320, w: 34, h: 40, t: 4.1 }, { d: DER.yakin, x: 875, y: 300, w: 40, h: 48, t: 4.7 });
  return a;
})();

// ---------- 7. Kamera ve dünya→ekran ----------
function cam(t) {
  let x = lerp(-60, 240, eio(seg(t, 5.0, 11.0)));                    // S02 yatay kaydırma
  const b = eio(seg(t, 11.0, 13.0));                                 // S03 içeri kayma
  x = lerp(x, 330, b); let y = lerp(0, 90, b), z = lerp(1, 1.12, b);
  const c = eio(seg(t, T.cekil[0], T.cekil[1]));                     // S04 kutudan dışarı
  x = lerp(x, 0, c); y = lerp(y, 0, c); z = lerp(z, 0.8, c);
  x += (vnoise(t * 0.7 + 11) - 0.5) * 1.2; y += (vnoise(t * 0.6 + 23) - 0.5) * 1.2;   // ~0.6 birim el titremesi
  return { x, y, z };
}
function donusum(d, c) {                                             // katman derinliği d için ölçek ve kaydırma
  const k = U * (1 + (c.z - 1) * (0.6 + 0.4 * d)), par = 0.25 + 0.75 * d;
  return { k, ox: W / 2 - c.x * par * k, oy: H / 2 - c.y * par * k };
}
const ekran = (p, d, c) => { const m = donusum(d, c); return { x: m.ox + p.x * m.k, y: m.oy + p.y * m.k, k: m.k }; };

// ---------- 8. Kuş: eklemli kâğıt siluet ----------
const KUS_YOL = track([[5.0, [-600, -300]], [7.0, [-260, -205]], [9.0, [110, -215]], [11.0, [320, 120]], [12.0, [362, 236]], [12.2, [362, 236]],
  [13.0, [395, 160]], [14.0, [CATI.x, CATI.y]], [20, [CATI.x, CATI.y]]]);
function kanatAci(t) {                             // omuz eklemi açısı (radyan): -0.3 yukarı … 2.3 aşağı
  if (t >= 13.6) return lerp(1.0, 2.75, eo(seg(t, 13.6, 14.2))) + 0.08 * Math.sin(Math.max(0, t - 14.2) * 9) * Math.exp(-Math.max(0, t - 14.2) * 6);
  let s = -1; for (const k of KANATLAR) if (k <= t && t < k + KANAT_P) s = k;
  if (s < 0) return 0.95;                          // süzülme: kanatlar açık
  const u = (t - s) / KANAT_P;
  return lerp(-0.3, 2.3, (1 - Math.cos(TAU * u)) / 2);
}
function kusDurum(t) {
  const [x, y] = KUS_YOL(t);
  let s = -1; for (const k of KANATLAR) if (k <= t && t < k + KANAT_P) s = k;
  const zip = s >= 0 ? -6 * Math.sin(TAU * (t - s) / KANAT_P) : 2 * Math.sin(t * 2.1);
  const yon = t < T.don ? 1 : Math.cos(Math.PI * eio(seg(t, T.don, T.don + 0.3)));   // dikey eksende dönüş
  const egim = t < 13.8 ? -0.12 : lerp(-0.12, 0.05, eo(seg(t, 13.8, 14.4)));
  return { x, y: y + (t < T.kon ? zip : 0), yon, egim, kanat: kanatAci(t), var: t >= T.kusGir };
}
function kanatYolu(g) {
  g.beginPath(); g.moveTo(0, 0); g.lineTo(-12, -50); g.lineTo(-40, -72); g.lineTo(-56, -44); g.lineTo(-30, -6); g.closePath();
}
function kusCiz(t, c, isik) {
  const k = kusDurum(t); if (!k.var) return null;
  const e = ekran(k, DER.yakin, c), s = e.k * 1.05;
  ctx.save();
  ctx.setTransform(s * k.yon, 0, 0, s, e.x, e.y); ctx.rotate(k.egim);
  ctx.fillStyle = '#05081a';                                         // arka kanat
  ctx.save(); ctx.translate(-2, -10); ctx.rotate(k.kanat + 0.18); kanatYolu(ctx); ctx.fill(); ctx.restore();
  ctx.fillStyle = PAL.kus;
  ctx.beginPath(); ctx.moveTo(-34, -4); ctx.lineTo(-72, -18); ctx.lineTo(-66, 7); ctx.lineTo(-34, 6); ctx.closePath(); ctx.fill();   // kuyruk
  ctx.beginPath(); ctx.ellipse(0, 0, 38, 20, -0.08, 0, TAU); ctx.fill();                                                                    // gövde
  ctx.beginPath(); ctx.arc(34, -13, 15, 0, TAU); ctx.fill();                                                                               // baş
  ctx.beginPath(); ctx.moveTo(46, -16); ctx.lineTo(63, -11); ctx.lineTo(46, -7); ctx.closePath(); ctx.fill();                             // gaga
  ctx.fillStyle = PAL.vurgu; ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.ellipse(20, 6, 12, 8, 0.2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;   // göğüs
  ctx.fillStyle = PAL.isik; ctx.beginPath(); ctx.arc(38, -16, 2.4, 0, TAU); ctx.fill();                                                   // göz deliği
  if (t >= 13.6) { ctx.strokeStyle = PAL.kus; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(4, 18); ctx.lineTo(4, 30); ctx.moveTo(14, 18); ctx.lineTo(16, 30); ctx.stroke(); }
  ctx.fillStyle = PAL.kus;                                           // ön kanat
  ctx.save(); ctx.translate(0, -10); ctx.rotate(k.kanat); kanatYolu(ctx); ctx.fill();
  if (isik > 0) { ctx.strokeStyle = `rgba(255,190,110,${0.55 * isik})`; ctx.lineWidth = 3; ctx.stroke(); }
  ctx.restore();
  if (isik > 0) {                                                    // gövdenin üst kenarında sıcak ışık
    ctx.strokeStyle = `rgba(255,190,110,${0.6 * isik})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 38, 20, -0.08, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  ctx.restore();
  return { gaga: ekran({ x: k.x + 62 * 1.05 * k.yon, y: k.y - 11 }, DER.yakin, c), k: e.k };
}

// ---------- 9. Işık öğeleri ----------
const titresim = t => 1 + 0.06 * Math.sin(7.3 * t) * Math.sin(3.1 * t);
function pencereCiz(p, acik, t, c) {
  const e = ekran(p, p.d, c), w = p.w * e.k, h = p.h * e.k;
  ctx.fillStyle = '#060918'; ctx.fillRect(e.x - w / 2, e.y - h / 2, w, h);
  if (acik <= 0) return;
  ctx.save();
  ctx.globalAlpha = clamp(acik * titresim(t + p.x * 0.01), 0, 1);
  ctx.shadowColor = PAL.isik; ctx.shadowBlur = 26 * e.k;
  ctx.fillStyle = PAL.isik; ctx.fillRect(e.x - w / 2, e.y - h / 2, w, h);
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(80,40,10,0.55)';
  ctx.fillRect(e.x - 1.5 * e.k, e.y - h / 2, 3 * e.k, h); ctx.fillRect(e.x - w / 2, e.y - 1.5 * e.k, w, 3 * e.k);   // pencere kayıtları
  ctx.restore();
}
function kivilcimCiz(p, r, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 6);
  g.addColorStop(0, `rgba(255,230,170,${0.95 * a})`); g.addColorStop(0.25, `rgba(255,170,80,${0.5 * a})`); g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g; ctx.fillRect(p.x - r * 6, p.y - r * 6, r * 12, r * 12);
  ctx.restore();
}
function cerceveCiz(c) {                                             // S04: ışık kutusunun ahşap çerçevesi ve oda
  const s = c.z / 0.92; if (s >= 1.02) return;
  const ow = W * s * 0.985, oh = H * s * 0.985, ox = (W - ow) / 2, oy = (H - oh) / 2, fw = 42 * U * s;
  const oda = new Path2D(); oda.rect(0, 0, W, H); oda.rect(ox - fw, oy - fw, ow + 2 * fw, oh + 2 * fw);
  ctx.fillStyle = PAL.oda; ctx.fill(oda, 'evenodd');
  const sizinti = ctx.createRadialGradient(W / 2, oy + oh + fw, 0, W / 2, oy + oh + fw, W * 0.45);
  sizinti.addColorStop(0, 'rgba(255,170,90,0.20)'); sizinti.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.save(); ctx.clip(oda, 'evenodd'); ctx.fillStyle = sizinti; ctx.fillRect(0, 0, W, H); ctx.restore();
  const cer = new Path2D(); cer.rect(ox - fw, oy - fw, ow + 2 * fw, oh + 2 * fw); cer.rect(ox, oy, ow, oh);
  ctx.fillStyle = PAL.ahsap; ctx.fill(cer, 'evenodd');
  ctx.save(); ctx.clip(cer, 'evenodd'); ctx.globalAlpha = 0.18; ctx.fillStyle = ctx.createPattern(lif, 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.strokeStyle = 'rgba(255,200,140,0.25)'; ctx.lineWidth = 2 * U; ctx.strokeRect(ox - fw, oy - fw, ow + 2 * fw, oh + 2 * fw);
  ctx.strokeStyle = '#000'; ctx.lineWidth = 7 * U * s; ctx.strokeRect(ox + 3 * U * s, oy + 3 * U * s, ow - 6 * U * s, oh - 6 * U * s);   // siyah astar
}

// ---------- 10. Kare ----------
window.render = (t) => {
  t = clamp(t, 0, window.DUR);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none'; ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const c = cam(t);
  const var0 = ss(seg(t, 0.4, 1.6));                                 // kâğıtlar karanlıktan belirir
  const sicak = ss(seg(t, T.kivilcim, T.kivilcim + 1.6));             // imza an: sıcak ışık yayılır

  // gök
  const mg = donusum(0, c);
  ctx.globalAlpha = var0 * (0.35 + 0.65 * ss(seg(t, T.katman[0], T.katman[0] + 0.6)));
  const gg = ctx.createLinearGradient(0, mg.oy - (LH / 2) * mg.k, 0, mg.oy + 300 * mg.k);
  gg.addColorStop(0, PAL.gok); gg.addColorStop(1, PAL.gok2);
  ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  const yildizA = ss(seg(t, T.katman[0], T.katman[0] + 0.8));
  if (yildizA > 0) {
    ctx.fillStyle = '#dfe6ff';
    for (const y of YILDIZ) {
      const p = ekran(y, 0, c), parla = 0.4 + 0.6 * hash(y.k + Math.floor(t * 2));
      ctx.globalAlpha = yildizA * parla * 0.8; ctx.fillRect(p.x, p.y, y.s * p.k, y.s * p.k);
    }
    ctx.globalAlpha = 1;
  }
  // ay: önce iğne deliği, sonra dolunay
  const ar = lerp(2, AY.r, eio(seg(t, T.delik, T.ay)));
  if (t >= T.delik) {
    const a = ekran(AY, 0, c), r = ar * a.k;
    kivilcimCiz(a, r * 0.9, 0.55 * ss(seg(t, T.delik, T.delik + 0.4)));
    ctx.fillStyle = '#fff1d8'; ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, TAU); ctx.fill();
  }
  // kâğıt katmanları: önce gölge (arkadakine düşer), sonra karanlık ve ışıklı sürüm
  for (const L of KATMAN) {
    const m = donusum(L.d, c), x0 = m.ox - (LW / 2) * m.k, y0 = m.oy - (LH / 2) * m.k, w = LW * m.k, h = LH * m.k;
    const isik = ss(seg(t, T.katman[L.sira], T.katman[L.sira] + 0.6));
    if (L.golge) { ctx.globalAlpha = var0 * (0.4 + 0.6 * isik); ctx.drawImage(L.golge, x0 + 12 * m.k, y0 + 16 * m.k, w, h); }
    ctx.globalAlpha = var0; ctx.drawImage(L.karanlik, x0, y0, w, h);
    if (isik > 0) { ctx.globalAlpha = var0 * isik; ctx.drawImage(L.isikli, x0, y0, w, h); }
    ctx.globalAlpha = 1;
    if (L.ad === 'koy' || L.ad === 'yakin') {
      for (const p of PENCERE) if (p.d === L.d) pencereCiz(p, ss(seg(t, p.t, p.t + 0.25)), t, c);
      if (L.ad === 'yakin') pencereCiz({ ...HEDEF, d: DER.yakin }, eo(seg(t, T.kivilcim, T.kivilcim + 0.15)), t, c);
    }
    if (L.ad === 'yakin') {                                          // kuş yakın katmanın önünde, ön katmanın arkasında
      const kus = kusCiz(t, c, sicak * (1 - 0.6 * seg(t, 13.5, 16)));
      // kıvılcım: gagada → pencereye; ardında iz
      const tasima = seg(t, T.kivilcim, T.kivilcim + 0.3);
      if (kus && t < T.kivilcim + 0.3) {
        const hedef = ekran(HEDEF, DER.yakin, c);
        const p = { x: lerp(kus.gaga.x, hedef.x, eio(tasima)), y: lerp(kus.gaga.y, hedef.y, eio(tasima)) };
        for (let i = 6; i >= 1; i--) {
          const tt = t - i * 0.05; if (tt < T.kusGir) continue;
          const kk = kusDurum(tt), q = ekran({ x: kk.x + 62 * 1.05 * kk.yon, y: kk.y - 11 }, DER.yakin, c);
          kivilcimCiz(q, 2.2 * kus.k, 0.12 * (1 - i / 7) * (1 - tasima));
        }
        kivilcimCiz(p, (5 + 1.5 * Math.sin(t * 13)) * kus.k, 1);
      }
    }
  }
  // imza an: sıcak ışık pencereden dalga gibi katmanlara yayılır
  if (sicak > 0) {
    const p = ekran(HEDEF, DER.yakin, c), r = (150 + 1100 * eo(seg(t, T.kivilcim, T.kivilcim + 1.6))) * p.k;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(255,184,98,${0.42 * sicak * titresim(t)})`); g.addColorStop(0.45, `rgba(255,150,70,${0.16 * sicak})`); g.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // vinyet (lens)
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  cerceveCiz(c);
};

// ---------- 11. Ses olayları (aynı sabitlerden) ----------
const panX = x => clamp(x / 900, -1, 1);
const EV = [
  { t: 0, type: 'amb:oda', d: 20, gain: 0.25 },
  { t: T.delik, type: 'parilti', d: 2.6, gain: 0.32, pan: -0.45 },
  { t: 0.6, type: 'amb:gece', d: T.sessiz1[0] - 0.6, fade: 1.5, gain: 0.55 },
  { t: 9.0, type: 'whoosh', d: 0.9, gain: 0.25, pan: 0.1 },
  { t: T.kivilcim, type: 'click', gain: 0.6, pan: 0.45 },
  { t: T.kivilcim + 0.04, type: 'parilti', d: 1.8, gain: 0.38, pan: 0.45 },
  { t: 12.5, type: 'amb:gece', d: T.sessiz2[0] - 12.5, fade: 1.6, gain: 0.45 },
  { t: T.kon, type: 'thump', f: 120, gain: 0.22, pan: 0.45 },
  { t: T.kon + 0.03, type: 'kagit', d: 0.3, gain: 0.18, pan: 0.45 },
  { t: T.cekil[0], type: 'whoosh', d: 1.6, gain: 0.2 },
  { t: T.son, type: 'ding', gain: 0.28, pan: -0.3 },
];
for (const p of PENCERE) EV.push({ t: p.t, type: 'click', pitch: 1.5, gain: 0.14, pan: panX(p.x) });
for (const s of KANATLAR) if (!(s > T.sessiz1[0] && s < T.sessiz1[1])) EV.push({ t: s, type: 'kagit', d: 0.22, gain: 0.2, pan: panX(KUS_YOL(s)[0]) });
[12.6, 13.0, 13.4].forEach((t, i) => EV.push({ t, type: 'cam', pitch: 1 + 0.2 * i, gain: 0.14, pan: 0.3 - 0.3 * i }));
window.EV = EV;

// ---------- 12. Müzik (hesaplanarak) ----------
const BPM = 90, B = 60 / BPM, MUSIC = [];
['E5', 'G5', 'B5', 'A5', 'G5', 'E5', 'D5'].forEach((p, i) =>
  MUSIC.push({ t: +(T.kivilcim + 0.3 + i * B).toFixed(3), inst: 'synth:bell', pitch: p, dur: B * 1.5, vel: i % 4 === 0 ? 0.6 : 0.5, pan: 0.2 }));
for (const p of ['E3', 'B3', 'G4']) MUSIC.push({ t: 12.4, inst: 'synth:pad', pitch: p, dur: 5.6, vel: 0.35 });
MUSIC.push({ t: T.son, inst: 'synth:bell', pitch: 'E5', dur: 1.2, vel: 0.55, pan: -0.2 });
for (const p of ['E3', 'B3', 'E4']) MUSIC.push({ t: T.son, inst: 'synth:pad', pitch: p, dur: 0.7, vel: 0.35 });
window.MUSIC = MUSIC;
window.MIX = { muzik: 1, efekt: 1, ambiyans: 1, oda: 0.35 };

// ---------- 13. Hazır ----------
await document.fonts.ready;
window.render(0);
window.READY = true;
</script>
</body>
</html>
````
<!-- ORNEK-KOD:BITIS -->

---

<son-hatirlatma>

## Son hatırlatma (teslimden önce kontrol et)

1. Cevap sırası: başlık → `senaryo.md` (ilk teslimde) → KOD PLANI → kod dosyaları → FİZİK DENETİMİ → ÖZ-KONTROL → tek cümle (§20). Dosya oluşturabiliyorsan aynısı `<film_id>.film.md` (C20.4).
2. `FILM`, `DUR`, `SCENES`, `CHECKS` senaryoyla birebir aynı mı?
3. `render` içinde `Math.random`, `Date`, `performance.now`, zamanlayıcı ya da kareden kareye durum yok mu?
4. Tüm zamanlar `SC` ve `T`'den mi geliyor; `EV`, `MUSIC`, `KAMERA` aynı sabitleri mi kullanıyor?
5. Çekim listesinin her satırı `KAMERA`'da mı; hareketler yumuşak mı, tepki hareketleri aksiyondan sonra mı başlıyor?
6. Tüm ölçüler `U` ile mi; kütüphane yolları mutlak, internet çağrısı yok mu?
7. `EV` türleri ve enstrümanlar yalnızca §15 listesinden mi; sessizlikler gerçekten sessiz mi?
8. Geçişlerde boş kare yok, kasıtlı karanlık sahneler `karanlik: true` mu?
9. `READY = true` en son satırda mı?
10. Dosyalar tam mı, hiçbir yerde "…" ya da "aynı kaldı" yok mu?
11. Her ışık kaynağı tek sabit mi; havuz, şerit, lamba resmi, gölge ve yansıma ondan mı hesaplanıyor (C21.1–C21.3)?
12. Yüzen, düşen, sürüklenen nesneler `benzet()` ile mi; akıntıya karşı ya da bir karede savrulan nesne yok mu (C21.4–C21.8)?
13. Sesler doğal türlerden mi, tekrar edenler değişken mi; yapay tür yalnızca gerekçeli mi (C15.11–C15.14)? FİZİK DENETİMİ bloğu yazıldı mı (C21.9)?
14. Motorla yazdıysan (C22.1): iskelet aynen mi, tüm adlar MOTOR-KILAVUZU tablolarından mı, çekimler boşluksuz mu, hiçbir nesne bir anda belirmiyor mu (M1.6–M1.12)?

</son-hatirlatma>
