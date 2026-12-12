# MOTOR KILAVUZU · sürüm 1

Bu dosya, film kodunu **film motoruyla** yazmayı baştan öğretir. Motor, ışığı, gölgeyi, fiziği, kamerayı, karakter hareketini ve sesin zamanlamasını kendisi yapar. Senin işin **tanım yazmak**: ne var, nerede, ne zaman ne oluyor, kamera nereden bakıyor.

Kural kimlikleri `M…` ile başlar ve hatada geçer. Bu dosya KOD-KURALLARI ve SENARYO-KURALLARI ile birlikte bağlayıcıdır. Çelişki varsa, motorla yazılan filmde **bu dosya geçerlidir**.

---

## ÇEKİRDEK — motorla film yazmadan önce bunu oku

**Ne zaman motor?** Kullanıcı yeni bir film istediğinde **varsayılan yol motordur**. Kullanıcı açıkça "2B, suluboya, katalogdaki şu konsept" demedikçe motor kullanılır. Kullanıcının istediği görünüm **modu** belirler:

| Kullanıcı ne der | `mod` |
|---|---|
| "sinematik", "gerçekçi", "film gibi", "atmosferik", belirtmez | `sinematik` |
| "çizgi film", "animasyon filmi gibi", "sevimli", "çocuklar için", "Pixar tarzı" (adıyla değil, tarzıyla) | `cizgi-film` |
| "basit", "sade", "hızlı", "deneme", "şema gibi" | `basit` |
| "şu görsele benzesin", "şu filmin havası", bir resim ya da örnek verir | `ornek` (M4.3) |

**On iki değişmez kural**

1. **M1.1** Dosya, §1'deki iskelettir. `importmap` satırı, iki `canvas` ve tek `film({...})` çağrısı vardır. Başka `<script>` yoktur.
2. **M1.2** Çizim kodu YAZMA. Nesneyi §8'deki kataloğun `tur` adıyla çağır. Katalogda olmayan bir şey gerekiyorsa §14 `kur` kancasında ilkel şekillerden kurarsın. Bu son çaredir.
3. **M1.3** Işık veren her şey bir **lamba nesnesidir** (`sokak-lambasi`, `masa-lambasi`, `tavan-lambasi`, `mum`, `fener`, `kamp-atesi`). Işık havuzunu, parıltıyı ya da ışık konisini ayrıca çizme: lamba hepsini aynı noktadan üretir.
4. **M1.4** Hareket eden her nesne bir **hareket** kaydıyla hareket eder (§10). Fizik olan yerde fizik kullanılır: suda `yuzer`, düşüşte `duser`. Elle sinüs yazılmaz.
5. **M1.5** Karakterler yalnızca `eylemler` listesiyle hareket eder (§9). Yürüyüşte yol verilir; adım, ayak sesi ve yön motorda.
6. **M1.6** Çekimler boşluksuz ve örtüşmesiz `0`'dan `sure`'ye kadar uzanır. Kesme yalnız çekim sınırındadır. Her çekim 2–6 sn'dir. İlk çekim mekânı tanıtır (§11.5).
7. **M1.7** Hiçbir nesne bir anda belirmez ya da kaybolmaz. Ya baştan sahnededir, ya kadraja girer (`yol`, `anahtar`), ya da `gorun`/`kaybol` hareketiyle gelir ve gider. Hat ani belirmeyi E24 olarak yakalar.
8. **M1.8** Her çekimde bir şey hareket eder: kamera (`hareket`), karakter, hava, su ya da ışık. 2,5 sn'den uzun durağanlık E25'tir. Bilinçli durak sahneye `durak: true` yazılarak işaretlenir.
9. **M1.9** Ses kendiliğinden gelir: ortam sesi, adımlar, çarpma ve sekmeler, lamba düğmesi. Sen yalnız ek efekt, müzik ve anlatıcıyı yazarsın (§13).
10. **M1.10** Kimlikler senaryoyla birebir aynıdır: `id`, `revizyon`, `mod` (= senaryodaki `konsept`), `sure`, sahne kimlikleri ve zamanları, ölçüt kimlikleri ve zamanları.
11. **M1.11** `Math.random`, `Date`, `performance.now`, `requestAnimationFrame`, `setTimeout` YASAK. Rastgelelik gerekiyorsa `mulberry(tohum)` kullanılır, yalnızca `kur` içinde.
12. **M1.12** Bilinmeyen bir ad yazma. Tür, eylem, ifade, açı, boy, hareket ve ışık adları yalnızca bu dosyadaki tablolardan alınır. Yanlış ad yazarsan motor hatayı ve doğru seçenekleri söyler (E02).

---

## 1. Dosya iskeleti (aynen kopyala, yalnız `film({...})` içini doldur)

```html
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>FİLM BAŞLIĞI</title>
<script type="importmap">{ "imports": { "three": "/node_modules/three/build/three.module.js", "three/addons/": "/node_modules/three/examples/jsm/" } }</script>
</head>
<body>
<canvas id="c"></canvas><canvas id="o"></canvas>
<script type="module">
import { film } from '/ortak/motor/index.js';

film({
  id: 'film-kimligi', revizyon: 'r01', mod: 'sinematik', sure: 12, kadraj: '16:9',
  isik: 'altin-saat',
  hava: {},
  sahneler: [ /* §3 */ ],
  nesneler: [ /* §8 */ ],
  karakterler: [ /* §9 */ ],
  hareketler: [ /* §10 */ ],
  cekimler: [ /* §11 */ ],
  olcutler: [ /* §3 */ ],
  ses: { /* §13 */ },
});
</script>
</body>
</html>
```

- **M1.13** Müzik gibi hesaplanan diziler `film(...)` çağrısından **önce**, aynı `<script>` içinde sabit olarak kurulur (örnek §15.2).

## 2. Koordinatlar, birimler, yönler

- Birim **metre**, zaman **saniye**, açı **derece**.
- `y` yukarıdır. Zemin `y = 0`'dır; tepe varsa motor nesneyi zemine oturtur.
- Varsayılan seyirci `+z` tarafındadır. `x` sağa, `-z` derine (ufka) gider.
- `konum: [x, y, z]`. İki sayı verilirse `[x, z]` sayılır ve nesne yere oturur. `y` yerden yüksekliktir.
- `yon`: nesnenin ya da karakterin baktığı yön. `0` = `+z`'ye (kameraya doğru), `90` = `+x`'e (sağa), `180` = `-z`'ye (derine, kameraya sırtı dönük), `-90` = `-x`'e (sola).
- Ölçek fikri: kapı 2 m, yetişkin 1,72 m, çocuk 1,15 m, masa 0,75 m, yatak üstü 0,52 m, sokak lambası 4,2 m, ev katı 2,8 m, kâğıt tekne 0,3 m.

## 3. Tanımın alanları

| Alan | Zorunlu | Ne | Örnek |
|---|---|---|---|
| `id` | ✓ | Film kimliği (klasör adı) | `'gece-tekne'` |
| `revizyon` | ✓ | Senaryodaki revizyon | `'r01'` |
| `mod` | ✓ | `sinematik` · `cizgi-film` · `basit` · `ornek` | `'sinematik'` |
| `sure` | ✓ | Saniye (5–60) | `14` |
| `kadraj` | | `'16:9'` (varsayılan) ya da `'9:16'` | `'9:16'` |
| `isik` | | Işık hazırı adı ya da saat geçişi listesi (§5) | `[[0, 'gun-batimi'], [8, 'mavi-saat']]` |
| `hava` | | `yagmur`, `kar`, `sis`, `ruzgar`, `bulut`, `toz`, `atesBocegi`, `yaprak` (§6) | `{ yagmur: 0.6, sis: 0.3 }` |
| `zemin` | | Zemin türü ya da `{ tur, tepe, duz }`; iç mekânda kendiliğinden kapalı (§7) | `'kum'` |
| `su` | | Su yüzeyi (§7) | `{ tur: 'gol', boyut: [30, 20] }` |
| `sahneler` | ✓ | `[{ id: 'S01', t: [0, 4], ad: '…' }]`; boşluksuz, 0'dan `sure`'ye. İsteğe bağlı `karanlik: true`, `durak: true` | |
| `nesneler` | | §8 | |
| `karakterler` | | §9 | |
| `hareketler` | | §10 | |
| `cekimler` | ✓ | §11 | |
| `olcutler` | ✓ | `[{ id: 'S01-K08-1', t: 2, olcut: '…' }]`; senaryodaki "Prova ve kabul" tablosunun aynısı | |
| `yazilar` | | §12 | |
| `ses` | | §13 | |
| `gorunum` | | Modun ayarlarını ezer (§4) | `{ sinemaskop: 1 }` |
| `ornek` | | `mod: 'ornek'` için (§4.3) | |
| `golgeAlani` | | Güneş gölgesinin kapsadığı genişlik (m), varsayılan 26 | `40` |
| `kur`, `her` | | Kaçış kancaları (§14) | |

## 4. Modlar

| | `sinematik` | `cizgi-film` | `basit` |
|---|---|---|---|
| Gölgeleme | Fiziksel (PBR), dokulu | 3 tonlu toon + siyah kontur | Düz, mat |
| Ton eşleme | ACES | Nötr, doygun | Nötr |
| Alan derinliği | Var (odak özneye) | Yok | Yok |
| Parlama (bloom) | Orta | Hafif | Yok |
| Gren, vinyet | Var | Çok hafif vinyet | Çok hafif vinyet |
| El kamerası | Hafif (0,22) | Yok | Yok |
| Varsayılan lens | 40 mm | 35 mm | 35 mm |

### 4.1 `gorunum` ile ince ayar
`gorunum` alanları: `pozlama` (0,6–1,6), `parlama` (0–1,2), `alanDerinligi` (0–1), `gren` (0–0,1), `vinyet` (0–0,8), `doygunluk` (0,6–1,4), `kontrast` (0,8–1,3), `sicaklik` (−1 soğuk … 1 sıcak), `golgeTon` ve `isikTon` (`[r, g, b]`, −0,05…0,05: gölgeye ve ışığa renk), `sinemaskop` (1 = 2,39:1 bantlar), `el` (0–1 el kamerası), `lens`, `ton` (`'aces'`, `'agx'`, `'notr'`), `konturRenk`, `konturKalinlik` (çizgi film; varsayılan 0,0021).

- **M4.1** Sinematik filmde renk zıtlığı kur. Sıcak ışık (lamba, gün batımı) ile serin gölge (`golgeTon: [0, 0.01, 0.03]`) birlikte kullanılır. Tek renkli, düz ışıklı sahne yazma.
- **M4.2** Çizgi filmde doygun ve sade renkler seç. Gri ve kahverengi yığınları yerine net zıt renkler kullan: yorgan turuncu, duvar lavanta, pijama açık mavi gibi.

### 4.3 `ornek` modu (kullanıcı bir görsel ya da film örneği verdiğinde)
```js
mod: 'ornek',
ornek: { temel: 'sinematik', aciklama: 'Soğuk mavi gece, tek turuncu ışık, yoğun sis, geniş lens',
         gorunum: { sicaklik: -0.4, doygunluk: 0.85, golgeTon: [0, 0.015, 0.04], isikTon: [0.04, 0.015, -0.01], gren: 0.06, sinemaskop: 1 } },
```
- **M4.3** Örneği şu beş başlıkta çözümle ve değerlere çevir:
  1. temel mod (gerçekçi mi, çizgi mi)
  2. renk sıcaklığı ve doygunluk
  3. gölge ve ışık tonu
  4. ışık hazırı ve hava
  5. lens ve kamera hareketi
  
  Örnekteki karakterleri, logoları ve adları kopyalama; yalnızca görünüş dili alınır.

## 5. Işık hazırları

| Ad | Ne zaman | Not |
|---|---|---|
| `gunduz` | Öğle, açık hava | Yüksek güneş, mavi gök |
| `sabah` | Sabah, yumuşak | Alçak sıcak güneş, pus |
| `altin-saat` | Gün batımından önce | Sıcak yan ışık; en "sinematik" gündüz |
| `gun-batimi` | Güneş ufukta | Kontr ışık, siluet, turuncu ufuk |
| `mavi-saat` | Batımdan hemen sonra | Lacivert gök, pencereler yanar |
| `gece` | Ay ışıklı gece | Yıldızlar; lambalar en çok burada parlar |
| `gece-sokak` | Şehir gecesi | Ay zayıf, sis yoğun; ışığı sokak lambaları verir |
| `bulutlu` | Kapalı gün | Gölgesiz, düz ışık |
| `sisli` | Sisli sabah/gün | Uzak her şey kaybolur |
| `ic-gunduz` | İç mekân, gündüz | Güneş pencereden girer |
| `ic-aksam` | İç mekân, akşam | Turuncu alçak güneş pencereden girer |
| `ic-gece` | İç mekân, gece | Ay ışığı pencereden girer; lamba(lar) asıl ışık |

- **M5.1** Saat değişimi: `isik: [[0, 'altin-saat'], [6, 'gun-batimi'], [12, 'mavi-saat']]`. Geçiş bir anahtardan diğerine yumuşak olur.
- **M5.2** İç mekânda pencere **arka duvardadır** (`oda` nesnesi). Güneş ya da ay arkadan girer ve yere ışık lekesi düşürür. Gece iç mekânda en az bir lamba koy.
- **M5.3** Gece dış mekânda görünür ışık kaynağı olmalı: sokak lambası, fener, kamp ateşi, pencere. Kaynağı görünmeyen ışık yazma.

## 6. Hava

| Alan | Değer | Ne yapar |
|---|---|---|
| `yagmur` | 0–1 | Rüzgârla eğik damlalar; lambaya yakın damlalar ışığı yakalar; `amb:yagmur` sesi kendiliğinden |
| `kar` | 0–1 | Salınarak düşen kar |
| `sis` | 0–1 | Sisi koyulaştırır; lamba konisini görünür yapar |
| `ruzgar` | sayı ya da `[x, z]` m/sn | Yağmur/kar eğimi, ağaç ve çimen salınımı, rüzgâr sesi |
| `bulut` | 0–1 | Gökteki bulut örtüsü (hazırın değerini ezer) |
| `toz` | 0–1 | Işıkta süzülen toz zerreleri (iç mekân, ahır, eski oda) |
| `atesBocegi` | 0–1 | Yanıp sönen ateş böcekleri (yaz gecesi) |
| `yaprak` | 0–1 | Düşen yapraklar (`yaprakRenk`) |

## 7. Zemin ve su

**Zemin:** `zemin: 'cimen'` ya da `{ tur: 'cimen', tepe: 3, duz: 12 }`.
- `tepe`, uzakta yükselen tepelerin metre cinsinden yüksekliğidir.
- `duz`, merkezde düz kalan alanın yarıçapıdır.

Türler: `cimen` (çimen yapraklarıyla), `toprak`, `asfalt`, `kaldirim`, `kum`, `kar`, `parke`, `tas`, `hali`. Zemin istemiyorsan `zemin: false` yaz. İç mekânda zemin zaten kapalıdır.

**Su:** `su: { tur, seviye, konum: [x, z], boyut: [en, boy], akinti: [vx, vz], renk, dalga }`
- `tur` şunlardan biridir: `gol`, `deniz` (büyük dalga), `nehir`, `kanal`, `birikinti`, `havuz`.
- `akinti` m/sn cinsindendir; dere 0,3–0,8, nehir 0,5–1,5.
- Su dalgası, yüzen cisimle **aynı formülden** hesaplanır: tekne suyun üstünde doğru yükselip alçalır.
- **M7.1** Kanal ya da dere için `kanal` nesnesi ve `su` birlikte yazılır. `su.konum` ve `su.boyut` kanalla aynıdır: `boyut: [kanal.uzunluk, kanal.genislik]`, `seviye: 0.05`.

## 8. Nesne kataloğu

Ortak alanlar şunlardır:
- `ad`: benzersiz bir ad.
- `tur`
- `konum`
- `yon`
- `olcek`
- `ustunde`: başka bir nesnenin adı. Nesne onun üstüne konur; `konum` o nesneye göre kaymadır.

| `tur` | Önemli alanlar (varsayılan) | Not |
|---|---|---|
| `sokak-lambasi` | `yukseklik` 4,2 · `guc` 1 · `isikRenk` `#ffc27a` · `yanik` · `huzme` · `golge` | Kol yerel `+x`'e uzanır: başı suya/yola döndürmek için `yon` ver |
| `masa-lambasi` | `guc` 1 · `isikRenk` · `yanik` | Komodin/masa üstüne `ustunde` ile |
| `tavan-lambasi` | `kablo` 0,6 · `guc` | `konum` y = tavan yüksekliği (asılı) |
| `mum` | `boy` 0,12 · `yanik` | Titrer |
| `fener` | `guc` · `yanik` | Elde ya da masada |
| `kamp-atesi` | `guc` | Alevler titrer, çevreyi turuncu aydınlatır |
| `ev` | `en` 6 · `derinlik` 5 · `kat` 1 · `renk` · `catiRenk` · `kapiRenk` · `isikliPencere` 0,7 | Pencereler akşam ve gece kendiliğinden yanar |
| `agac` | `boy` 5 · `cesit` `'yaprakli'`/`'cam'` · `renk` · `tohum` | Rüzgârla salınır |
| `cali` | `boy` 0,8 | |
| `kaya` | `boy` 0,6 | |
| `cicekler` | `sayi` 40 · `alan` 2 · `renkler` | Bir öbek çiçek |
| `cit` | `uzunluk` 6 · `renk` | Yerel `x` boyunca |
| `bank` | `renk` | Oturma yeri: `ust` 0,47 |
| `yol` | `uzunluk` 40 · `genislik` 6 · `serit` | Yerel `z` boyunca, iki yanda kaldırım |
| `kanal` | `uzunluk` 30 · `genislik` 3 · `derinlik` 0,8 | Yerel `x` boyunca iki taş duvar; `su` ile kullan (M7.1) |
| `oda` | `en` 5 · `derinlik` 4,5 · `yukseklik` 2,7 · `duvarRenk` · `zeminRenk` · `zeminTur` · `pencere: { x, genislik, yukseklik, alt }` · `perde` · `perdeRenk` · `tavan` | Arka duvar `z = -derinlik/2`. Pencere arka duvarda. Ön duvar yok (kamera oradan bakar) |
| `yatak` | `cocuk` · `en` · `boy` · `renk` · `yorganRenk` · `yastikRenk` · `kabarik` | Baş ucu yerel `-z`. Biri yatıyorsa `kabarik: true` (yorgan bedeni örter) |
| `komodin` | `renk` | Üstü 0,5 m |
| `masa` | `en` 1,2 · `derinlik` 0,7 · `yukseklik` 0,75 | |
| `sandalye` | `renk` | Oturma: `ust` 0,47; önü yerel `+z` |
| `kitaplik` | `en` 1 · `yukseklik` 1,8 | Renkli kitaplarla |
| `hali` | `en` · `derinlik` · `renk` | |
| `oyuncak-ayi` | `boy` 0,3 · `renk` | |
| `top` | `yaricap` 0,11 · `renk` | `duser` ile sekip yuvarlanır |
| `balon` | `boy` 0,3 · `renk` | `anahtar` ile uçar |
| `kagit-tekne` | `boy` 0,3 · `renk` | `yuzer` ile akıntıda |
| `araba` | `renk` · `farlar` | `yol` hareketiyle; tekerler mesafeyle döner |
| `dag` | `boy` 30 (yükseklik) · `genislik` 3,2 (boyun katı) · `kar` · `renk` · `etekRenk` | Uzak arka plan: sırtlı dağ silsilesi; 40–90 m geriye koy |
| `fon` | `resim` (film klasöründe jpg/png, göreli yol) · `derinlik` (aynı boyda gri derinlik haritası, beyaz = yakın) · `istem` (İngilizce görsel tarifi: hat resmi FLUX ile üretir) · `tohum` · `yukseklik` 18 · `kabartma` (yüksekliğin 0,45'i) · `egri` 1,6 · `taban` −0,5 · `parlaklik` 1 · `sis` false · `yaricap` (varsayılan: fonun sahne merkezine uzaklığı) | Yapay zekâ görseli ya da fotoğraftan 2.5B arka plan: sahneyi saran bir silindir yüzeyi (panorama); resim kenarlarda ayna yansımasıyla genişler, kenarı görünmez. Derinlik haritası yüzeyi kameraya doğru kabartır, kamera hareket edince paralaks oluşur. 20–40 m geriye koy (`konum: [0, 0, -26]`). Resmin ufku göz hizasında olsun: `taban` ≈ 1,4 − `yukseklik` × (resimde ufkun alttan oranı); ör. ufuk alttan %44'te, yükseklik 26 → `taban: -10`. Işıktan etkilenmez (resmin kendi ışığı): `isik` hazırını resmin saatine uydur. Ön plana motorun zeminini, nesnelerini ve karakterlerini koy. `istem` verilir ve `resim` dosyası klasörde yoksa hat onu üretir, `derinlik` dosyasını da çıkarır (ör. `resim: 'fon-arka.jpg', derinlik: 'fon-arka-d.png'`) |
| `bulut` | `boy` 3 | Çizgi filmde gökte nesne bulut |
| `kutu` · `kure` · `silindir` | `olcu` / `yaricap` / `yukseklik` · `renk` · `malzeme` | İlkel şekiller (kaçış kapısı) |

**Işık alanları (bütün lambalar):**
- `yanik: [[0, 1], [12.2, 0]]` lambanın 12,2 sn'de söneceğini söyler. Lamba yanarken kısa titrer, sönerken söner. Düğme sesi kendiliğinden gelir.
- `guc` ışık şiddetinin çarpanıdır.
- `golge: false` lambanın gölgesini kapatır. Çok lambalı sahnede önemsiz lambalarda kapat (performans).

**Malzeme adları** (`malzeme` alanı ve `kur` içindeki `M()`):
`boya`, `plastik`, `metal`, `krom`, `ahsap`, `kumas`, `kagit`, `tas`, `siva`, `toprak`, `cim`, `yaprak`, `cilt`, `sac`, `cam`, `seramik`, `kaucuk`, `kar`, `su`, `isik`.

## 9. Karakterler

```js
karakterler: [{
  ad: 'ela', yas: 'cocuk', ten: '#f2c9a6', gozRenk: '#2b1d16',
  sac: { tur: 'at-kuyrugu', renk: '#5b3a29' },
  giysi: { tur: 'pijama', ust: '#9fc3e8', alt: '#39425a', ayakkabi: '#3a2e28', kol: 'uzun' },
  konum: [1, 0, -1], yon: 180,
  eylemler: [ { t: [0, 3], ad: 'dur' }, { t: [3, 6], ad: 'yuru', yol: [[1, -1], [0, 0], [-1, 0]] } ],
  ifade: [[0, 'notr'], [3, 'gulumse']],
  bakis: [[0, 'kamera'], [3, null]],
}]
```

| Alan | Seçenekler |
|---|---|
| `yas` | `cocuk` (1,15 m), `genc` (1,55), `yetiskin` (1,72), `yasli` (1,66, hafif kambur) |
| `boy` | Metre; yaşın boyunu ezer |
| `sac.tur` | `kisa`, `uzun`, `at-kuyrugu`, `topuz`, `kivircik`, `kel` |
| `giysi.tur` | `gunluk`, `pijama`, `elbise` (etek; bacak `corap` rengi), `mont` |
| `giysi.kol` | `uzun`, `kisa` |
| `yanak` | `true`/`false` (pembe yanak; çocukta varsayılan açık) |

**Eylemler** (`{ t: [baş, son], ad, … }`; zamanla sıralı, aralarında `gecis` sn, varsayılan 0,35, yumuşak geçiş):

| `ad` | Alanlar | Ne |
|---|---|---|
| `dur` | `yon` | Ayakta durur, nefes alır, hafif salınır |
| `yuru` | `yol: [[x, z], …]`, `hizlanma` 0,18 | Yolu izler. Hızlanır, yürür, yavaşlar. Adım fazı mesafeden gelir, ayak sesi kendiliğinden |
| `kos` | `yol` | Koşu; adım 1,9 kat |
| `don` | `yon` | Yerinde döner (eylem süresince) |
| `otur` | `yer: 'sandalye1'` ya da `yukseklik` | Oturur; `yer` verilirse o nesnenin üstüne ve yönüne |
| `yat` | `yer: 'yatak'` | Sırtüstü yatar, başı yastıkta |
| `uyu` | `yer: 'yatak'` | Yatar, gözler kapalı, yavaş nefes |
| `yan-yat` | `yer` | Yan yatar, dizler kırık |
| `el-salla` | | Sağ el havada sallanır |
| `isaret` | | Sağ kol ileri uzanır (bakışla birlikte kullan) |
| `el-uzat` | | İki kol öne uzanır (bir şey verir/alır) |
| `kollar-yukari` | | Sevinç, iki kol havada |
| `gerin` | | Gerinir ve esner |
| `zipla` | `yukseklik` 0,25 · `hava` 0,5 | Çömelir, sıçrar, yere iner |
| `egil` | | Öne eğilir (yerden bir şey alır, bakar) |
| `alkis` | | Alkışlar |
| `sasir` | | Geri çekilir, ağız açık, kollar yukarı |
| `konus` | | Ayakta konuşur (ağız hareket eder); anlatıcı/diyalog sesiyle eşle |

**İfadeler** (`ifade: [[t, ad], …]`): `notr`, `gulumse`, `mutlu`, `uzgun`, `sasirma`, `korku`, `kizgin`, `uykulu`, `kapali`.
- Göz kırpma kendiliğindendir.
- `uyu` eyleminde gözler kendiliğinden kapanır.

**Bakış** (`bakis: [[t, hedef], …]`): hedef `'kamera'`, bir nesne ya da karakter adı, `[x, y, z]` noktası ya da `null` (düz ileri).
- Baş en çok 70° döner, gözbebekleri de kayar.

- **M9.1** Yürüyüş yolunun ilk noktası karakterin o anki yeridir. Farklıysa motor ekler, yine de doğru yaz.
- **M9.2** Yol uzunluğunu süreyle uyumlu tut. Yürüyüş 0,8–1,4 m/sn, çocuk 0,6–1,1 m/sn, koşu 2,5–4 m/sn. Örneğin 3 sn'lik yürüyüşte yol toplamı 2,5–4 m olur.
- **M9.3** Oturmak ya da yatmak için önce o nesnenin yanına yürü, sonra `otur`/`yat` eylemini `gecis: 0.8` ile başlat.
- **M9.4** Karakter kameraya konuşuyorsa ya da selam veriyorsa `bakis: [[t, 'kamera']]` yaz.

## 10. Hareketler (fizik ve anahtar kareler)

```js
hareketler: [
  { ad: 'tekne', tur: 'yuzer', baslangic: [-0.5, 0.3], yon: 70, kanal: 'kanal' },
  { ad: 'top', tur: 'duser', t0: 0.4, p0: [0, 1.6, 0], v0: [1.4, 2.2, 0.4], sekme: 0.5 },
  { ad: 'araba', tur: 'yol', noktalar: [[-20, 2], [20, 2]], t: [1, 7] },
  { ad: 'balon', tur: 'anahtar', anahtarlar: [[0, { konum: [0, 1, 0] }], [8, { konum: [2, 9, -3] }]], egri: 'yumusak' },
  { ad: 'tabela', tur: 'gorun', t: 3, sure: 0.6, bicim: 'buyu' },
]
```

| `tur` | Alanlar | Ne |
|---|---|---|
| `yuzer` | `baslangic: [x, z]` · `yon` · `kanal` · `surukleme` 0,9 · `ruzgar` | Suyun akıntısıyla sürüklenir (eylemsizlikle). Gövde akıntıya hizalanır, dalgayla yükselip alçalır ve eğilir. `kanal` adı verilirse duvara çarpıp seker. `su` gerektirir |
| `duser` | `t0` · `p0` · `v0` · `sekme` 0,45 · `surtunme` 0,5 | Yerçekimiyle düşer, seker, yuvarlanır. Suya düşerse `sicrama`, yere düşerse `thump` sesi kendiliğinden |
| `yol` | `noktalar` · `t: [a, b]` · `yukseklik` · `hizlanma` | Yumuşak yol, hızlan-yavaşla. Araba tekerleri döner |
| `anahtar` | `anahtarlar: [[t, { konum, yon, olcek }], …]` · `egri` | Elle anahtar kare (uçan, süzülen, büyüyen şeyler) |
| `don` | `eksen` `'y'` · `hiz` (°/sn) | Sürekli döner (pervane, değirmen) |
| `sallan` | `genlik` (°) · `uzunluk` · `sonum` | Sarkaç gibi sönümlü salınır (asılı lamba, salıncak) |
| `gorun` / `kaybol` | `t` · `sure` 0,6 · `bicim` (`buyu`, `yukari`, `asagi`, `sol`, `sag`) | Belirme ve kaybolma geçişi (M1.7) |

**Eğri adları** (`egri`): `dogrusal`, `yumusak`, `sinus`, `hizlan`, `yavasla`, `yay` (yaylanarak oturur), `geri` (hafif aşıp döner).

- **M10.1** Fizik gerektiren olayda `anahtar` kullanma. Düşen her şey `duser`, suda giden her şey `yuzer` ile hareket eder.
- **M10.2** `yuzer` için akıntı yönü teknenin gideceği yöndür (`su.akinti`). Tekne asla akıntıya karşı gitmez; motor bunu fizikle sağlar.

## 11. Kamera: çekimler

Her çekim iki yoldan biriyle yazılır:
- **Özneye göre** (önerilen): `ozne` + `boy` + `aci` + `hareket` + `lens`.
- **Açık konumla:** `konum` + `bak`. Bu yol kuruluş planı ve vinç çekimi içindir.

```js
cekimler: [
  { id: 'C01', t: [0, 4], konum: [[-3.6, 1.2, 3.3], [-2.4, 1.0, 2.7]], bak: [[0.6, 0.3, -0.6], [0.9, 0.2, -0.1]], lens: 28, acilis: 0.8 },
  { id: 'C02', t: [4, 8], ozne: 'tekne', boy: 'genis', aci: { yatay: 20, dikey: 16 }, dunyaAcisi: true, hareket: 'takip', lens: 40 },
  { id: 'C03', t: [8, 11], ozne: 'ela', boy: 'yakin', aci: 'uc-ceyrek', hareket: 'yaklas', miktar: 0.2, lens: 50 },
  { id: 'C04', t: [11, 14], ozne: 'ela', boy: 'genis', aci: 'yuksek', hareket: 'yuksel', gecis: 'karart', kapanis: 1.2 },
]
```

**Boy** (kadrajda öznenin ne kadarı görünür):

| `boy` | Karakterde | Nesnede |
|---|---|---|
| `cok-genis` | Mekân içinde minik | Çevresiyle birlikte |
| `genis` | Tam boy + bolca çevre | Nesne + yakın çevresi |
| `tam` | Baştan ayağa | Nesne kadrajı doldurur |
| `orta` | Belden yukarı | Biraz yakın |
| `yakin` | Baş ve omuz | Yakın |
| `cok-yakin` | Yüz | Çok yakın |
| `detay` | Göz, el | Ayrıntı |

**Açı** (`aci`: ad ya da `{ yatay, dikey, egik }`):
- `yatay` derecedir. 0 öznenin yüzüne karşıdır, 90 öznenin sol yanı, 180 arkasıdır.
- `dikey` derecedir; artı değer yukarıdan bakar.
- `egik` kamerayı yana yatırır (Holland açısı).

`dunyaAcisi: true` yazılırsa `yatay` öznenin yönüne göre değil, dünyaya göre sayılır: 0 = kamera `+z` tarafında. Akıntıdaki tekne gibi yön değiştiren nesnelerde bunu kullan.

| Ad | yatay / dikey |
|---|---|
| `goz-hizasi` | 0 / 4 |
| `uc-ceyrek` | 35 / 6 |
| `uc-ceyrek-sol` | −35 / 6 |
| `yan` / `yan-sol` | 90 / 4 · −90 / 4 |
| `arka` | 180 / 8 |
| `omuz-ustu` | 155 / 10 (konuşma sahnesinde karşıdakinin omzunun üstünden) |
| `alcak` | 20 / −14 (öznenin gücü, çocuk bakışı) |
| `yuksek` | 15 / 28 (yalnızlık, küçüklük) |
| `kus-bakisi` | 0 / 72 |
| `tepe` | 0 / 89 |

**Hareket** (`miktar` 0,1–0,6, varsayılan 0,25):

| `hareket` | Ne |
|---|---|
| `sabit` | Kamera yerinde; özne hareket ederse bakış yumuşakça izler (`kilit: true` → bakış da sabit) |
| `yaklas` / `uzaklas` | Dolly ileri/geri |
| `yorunge-sag` / `yorunge-sol` | Öznenin etrafında döner |
| `kaydir-sag` / `kaydir-sol` | Yana kayar (truck) |
| `yuksel` / `alcal` | Vinç yukarı/aşağı |
| `takip` | Öznenin yanında aynı mesafede gider |
| `yukari-bak` / `asagi-bak` | Kamera yerinde, bakış yukarı/aşağı döner (tilt) |

Diğer alanlar:
- `kadraj`: `'sol'` ya da `'sag'` özneyi üçte bir çizgisine koyar.
- `egri`: hareket eğrisidir; varsayılan `sinus`, `takip`'te `dogrusal`.
- `el`: el kamerası titremesi, 0–1.
- `referans`: çerçeve ve açının kurulduğu an (sn). Varsayılan çekimin ortasıdır. Açı `aci.yatay` öznenin **bu andaki** yönüne göredir ve çekim boyunca değişmez; özne dönse ya da yatsa da kamera savrulmaz. Özne çekimin sonunda bir duruma geçiyorsa (yatağa yatar, oturur) `referans`'ı o duruma ait bir ana koy.
- `odak: 'yok'`: alan derinliğini o çekimde kapatır. `alanDerinligi` ise o çekim için 0–1 değer verir.
- `gecis`: `'karart'` ya da `'beyaz'` çekimin başında kararma veya ağarma geçişi yapar. Varsayılan kesmedir.
- `acilis`: ilk çekimde siyahtan açılma süresi (sn).
- `kapanis`: son çekimde siyaha kapanma süresi (sn).
- `durak: true`: bilinçli hareketsiz çekim.

### 11.5 Güzel çekim kuralları
- **M11.1 Kuruluş.** İlk çekim mekânı gösterir: `genis`/`cok-genis` ya da açık konumlu, 24–32 mm, yavaş `yaklas` veya `kaydir`. `acilis: 0.6–1.0` ile siyahtan açılır.
- **M11.2 Boy merdiveni.** Ardışık iki çekim aynı boyda ve aynı açıda olmaz. Genişten yakına iner, duygu anında yakına gelir (`yakin`, 50–85 mm), sonda geniş çekimle çıkar. Motor aynı boy/açı kesmesini E26 ile uyarır.
- **M11.3 180° kuralı.** Aynı özneye kesmede kamera hayalî çizginin aynı tarafında kalır; `yatay` 150°'den fazla değişmez. İki karakterli sahnede bir karakter hep sol, diğeri hep sağ yarıda kalır.
- **M11.4 Lens dili.**
  - 24–28 mm: mekân ve ferahlık.
  - 35–40 mm: anlatım.
  - 50 mm: insan gözü.
  - 70–85 mm: yüz, duygu; arka plan yumuşar.
  
  Yakın çekimde 50 mm'den kısa lens yüzü bozar.
- **M11.5 Arka ışık.** Sinematik filmde güneşi ya da lambayı öznenin **arkasına** koy. Örneğin `gun-batimi`, `altin-saat`'te kamerayı güneşe karşı yerleştir (`aci.yatay` ile). Kenar ışığı ve derinlik buradan gelir.
- **M11.6 Ön plan.** Geniş çekimde kamerayla özne arasında bir şey olsun (dal, korkuluk, çiçek, bank). Alan derinliği ön planı yumuşatır ve derinlik hissi verir.
- **M11.7 Hareket motivasyonu.** Kamera ancak bir neden varsa hareket eder:
  - `takip`: özne yürüyor.
  - `yaklas`: duygu yükseliyor.
  - `yuksel`: final, yalnızlık ya da ferahlama.
  - `yorunge`: keşif.
  
  Her çekimde yavaş bir hareket (`miktar` 0,15–0,3) durağanlığı önler.
- **M11.8 Süre.** Çekim 2–6 sn. Önemli an çekimin ortasında olur, çekim sınırına denk gelmez.
- **M11.9 Kapanış.** Son çekim genelde geniştir, `yuksel` ya da `uzaklas` ile biter ve `kapanis: 1–1.5` ile kararır.
- **M11.10 Dikey film (9:16).** Özne kadrajın üçte ikisinde durur. `boy` bir basamak yakına gelir (`genis` yerine `tam`). Yanal hareketler yerine `yuksel`, `yaklas` kullanılır.

## 12. Yazılar

```js
yazilar: [{ metin: 'Bir yağmur gecesi…', t: [0.8, 3.6], konum: 'alt', boyut: 0.05, renk: '#f6f1e7' }]
```
- `konum` şunlardan biridir: `alt`, `orta`, `ust`, `alt-sol`, `alt-sag`, `ust-sol`, `ust-sag`.
- `boyut`, kısa kenarın oranıdır.
- Yazı yumuşak girer ve çıkar. Okuma süresi denetimi kendiliğinden yapılır (`TEXTS`).
- **M12.1** Yazı, öznenin yüzünü ya da hikâye nesnesini örtmez. Özne altta duruyorsa yazı üstte olur. Yazı en az `kelime sayısı × 0,35 + 1` sn ekranda kalır.

## 13. Ses

Motor şu sesleri kendiliğinden ekler (`ses.otomatik: false` ile kapatılır):
- **Ortam:** yağmur (suya düşüyorsa kabarcıklı), gece, kuş, rüzgâr, oda tonu, akıntı, deniz.
- **Adımlar:** karakterin her adımında `ayak` sesi. Kameraya göre sağ-sol (pan) ve uzaklık hesaplanır.
- **Fizik olayları:** sekme anında `thump`, suya düşüşte `sicrama`, kanal duvarına çarpmada `kagit`.
- **Lamba:** yanma ya da sönme anında `click`.

Senin ekleyeceklerin:
```js
ses: {
  ev: [ { t: 3.2, type: 'creak', gain: 0.5 } ],          // ek efektler (KOD §15.2 listesi)
  muzik: MUZIK,                                          // KOD §15.4; diziyi film()'den önce hesapla
  vo: [ { t: 1.0, text: 'Bir zamanlar…', ses: 'kadin' } ],  // anlatıcı
  otomatik: true,
}
```
- **M13.1** Otomatik eklenen bir ortam türünü kendin de yazarsan, seninki geçerli olur ve otomatik olan eklenmez.
- **M13.2** Müzik doğal sahnenin altında kısık durur (`vel` 0,35–0,55). Duygu anında motif başlar. KOD §15.8'e göre koddan üretilir.

## 14. Kaçış kancaları: `kur` ve `her`

Katalogda olmayan bir şey gerekiyorsa:
```js
kur(api) {
  const { THREE, M } = api;
  const g = new THREE.Group();
  const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 1.2, 16), M('#c9a36b', 'ahsap'));
  govde.position.y = 0.6; govde.castShadow = true; g.add(govde);
  g.position.set(2, 0, -1);
  api.ekle('varil', g);                    // artık 'varil' adıyla kamera öznesi ve hareket hedefi olabilir
},
her(t, api) { api.varlik.varil.grup.rotation.y = t * 0.2; },   // yalnız t'ye bağlı; nesne yaratma YASAK
```
- **M14.1** `kur` bir kez çalışır: geometri ve malzeme orada yaratılır.
- **M14.2** `her(t)` yalnız t'nin saf fonksiyonudur. İçinde `new` ile nesne yaratmak, birikimli değişiklik yapmak (`+=` ile her karede ekleme) ve rastgelelik YASAK.
- **M14.3** Önce katalogda ara; kanca yalnız eksik parça içindir. Kanca kodu 60 satırı geçmez.

## 15. Tarifler: istek → kod

Her tarif "kullanıcı böyle bir şey isterse tanımın iskeleti budur" der. Adları ve sayıları hikâyeye göre değiştir; yapıyı koru.

### 15.1 "Yağmurlu gecede sokakta…" (dış mekân, gece, ışık kaynağı)
```js
mod: 'sinematik', isik: 'gece-sokak', hava: { yagmur: 0.7, sis: 0.25, ruzgar: [0.6, 0] }, zemin: { tur: 'kaldirim' },
nesneler: [
  { ad: 'lamba', tur: 'sokak-lambasi', konum: [4, 0, -2], yon: -90 },
  { ad: 'ev1', tur: 'ev', konum: [-5, 0, -8], kat: 2 }, { ad: 'ev2', tur: 'ev', konum: [5, 0, -9], kat: 2, tohum: 3 },
  { ad: 'bank', tur: 'bank', konum: [2, 0, -3] },
],
// özne lambanın ışığına doğru ilerler; son çekimde kamera yükselip ışık konisini gösterir
```

### 15.2 "Çocuk yatağına gidip uyuyor" (iç mekân, gece, lamba söner)
```js
mod: 'cizgi-film', isik: 'ic-gece',
nesneler: [
  { ad: 'oda', tur: 'oda', en: 4.6, derinlik: 4, duvarRenk: '#a9b6d8', pencere: { x: 1, genislik: 1.2, yukseklik: 1.3, alt: 1 } },
  { ad: 'yatak', tur: 'yatak', cocuk: true, konum: [-1.2, 0, -0.9], kabarik: true },
  { ad: 'komodin', tur: 'komodin', konum: [-0.35, 0, -1.6] },
  { ad: 'lamba', tur: 'masa-lambasi', ustunde: 'komodin', konum: [0, 0, 0], yanik: [[0, 1], [12, 0]] },
],
karakterler: [{ ad: 'ela', yas: 'cocuk', giysi: { tur: 'pijama', ust: '#9fc3e8' }, konum: [1, 0, -0.9], yon: 180,
  eylemler: [ { t: [0, 3], ad: 'dur' }, { t: [3, 5], ad: 'gerin' }, { t: [5, 8], ad: 'yuru', yol: [[1, -0.9], [0.3, -0.2], [-0.45, -0.25]] },
              { t: [8, 9.5], ad: 'yat', yer: 'yatak', gecis: 0.9 }, { t: [9.5, 15], ad: 'uyu', yer: 'yatak' } ] }],
```

### 15.3 "Gün batımında sahilde yürüyen iki kişi" (arka ışık, deniz)
```js
mod: 'sinematik', isik: [[0, 'altin-saat'], [10, 'gun-batimi']], zemin: { tur: 'kum' },
su: { tur: 'deniz', seviye: 0, konum: [0, -40], boyut: [200, 70] },
karakterler: [
  { ad: 'deniz', yas: 'yetiskin', konum: [-4, 0, 2], yon: 90, eylemler: [{ t: [0, 12], ad: 'yuru', yol: [[-4, 2], [6, 1.5]] }], bakis: [[3, 'can']] },
  { ad: 'can', yas: 'yetiskin', konum: [-4, 0, 2.8], yon: 90, giysi: { ust: '#e8e2d0' }, eylemler: [{ t: [0, 12], ad: 'yuru', yol: [[-4, 2.8], [6, 2.3]] }] },
],
cekimler: [   // güneş karşıdan (azimut ~170): kamera güneşe bakar → siluet ve kenar ışığı
  { id: 'C01', t: [0, 4], ozne: 'deniz', boy: 'cok-genis', aci: { yatay: 0, dikey: 6 }, dunyaAcisi: true, hareket: 'kaydir-sag', lens: 28, acilis: 1 },
  { id: 'C02', t: [4, 8], ozne: 'deniz', boy: 'orta', aci: { yatay: 20, dikey: 4 }, dunyaAcisi: true, hareket: 'takip', lens: 50 },
  { id: 'C03', t: [8, 12], ozne: 'can', boy: 'genis', aci: 'yuksek', hareket: 'yuksel', lens: 35, kapanis: 1.2 },
],
```

### 15.4 "Bir şey düşüyor / sekiyor / suya düşüyor"
```js
nesneler: [{ ad: 'top', tur: 'top', konum: [0, 1.5, 0] }],
hareketler: [{ ad: 'top', tur: 'duser', t0: 0.5, p0: [0, 1.5, 0], v0: [1.2, 2, 0], sekme: 0.5 }],
// suya düşecekse su alanının içine at: sicrama sesi kendiliğinden
```

### 15.5 "İki karakter konuşuyor" (karşı çekim)
```js
karakterler: [
  { ad: 'ali', yas: 'yetiskin', konum: [-0.7, 0, 0], yon: 90, eylemler: [{ t: [0, 4], ad: 'konus' }, { t: [4, 10], ad: 'dur' }], bakis: [[0, 'ayse']] },
  { ad: 'ayse', yas: 'yetiskin', konum: [0.7, 0, 0], yon: -90, sac: { tur: 'uzun' }, eylemler: [{ t: [0, 4], ad: 'dur' }, { t: [4, 8], ad: 'konus' }, { t: [8, 10], ad: 'dur' }], bakis: [[0, 'ali']] },
],
cekimler: [
  { id: 'C01', t: [0, 2], ozne: 'ali', boy: 'tam', aci: { yatay: 90, dikey: 5 }, lens: 35 },            // ikisi birden, yandan
  { id: 'C02', t: [2, 4], ozne: 'ali', boy: 'yakin', aci: 'uc-ceyrek', lens: 70 },                      // konuşan
  { id: 'C03', t: [4, 8], ozne: 'ayse', boy: 'yakin', aci: 'uc-ceyrek-sol', lens: 70 },                 // karşı çekim, aynı taraf (M11.3)
  { id: 'C04', t: [8, 10], ozne: 'ali', boy: 'genis', aci: { yatay: 90, dikey: 12 }, hareket: 'uzaklas', lens: 35 },
],
```
Konuşma sesi `vo` ile eşlenir. Her repliğin `t` değeri konuşan karakterin `konus` eylemiyle aynı anda başlar.

### 15.6 "Ormanda gece kamp ateşi"
```js
mod: 'sinematik', isik: 'gece', hava: { atesBocegi: 0.6 }, zemin: { tur: 'toprak', tepe: 4 },
nesneler: [
  { ad: 'ates', tur: 'kamp-atesi', konum: [0, 0, 0] },
  ...[[-4, -3], [3, -5], [-6, 2], [5, 1], [0, -8]].map(([x, z], i) => ({ ad: 'agac' + i, tur: 'agac', cesit: 'cam', konum: [x, 0, z], boy: 6 + i, tohum: i })),
  { ad: 'kutuk', tur: 'silindir', konum: [1.2, 0, 0.4], yaricap: 0.25, yukseklik: 0.45, malzeme: 'ahsap', renk: '#6a4a32' },
],
karakterler: [{ ad: 'mert', yas: 'genc', konum: [1.2, 0, 0.4], yon: -100, eylemler: [{ t: [0, 12], ad: 'otur', yukseklik: 0.45 }], bakis: [[0, 'ates']] }],
```

### 15.7 "Kar yağan köy, akşam"
```js
mod: 'cizgi-film', isik: 'mavi-saat', hava: { kar: 0.6, ruzgar: 0.2 }, zemin: { tur: 'kar', tepe: 6, duz: 15 },
nesneler: [ { ad: 'ev1', tur: 'ev', konum: [-4, 0, -6], catiRenk: '#7a3b32' }, { ad: 'ev2', tur: 'ev', konum: [4, 0, -8], tohum: 5 },
            { ad: 'cam1', tur: 'agac', cesit: 'cam', konum: [-8, 0, -4], boy: 5 }, { ad: 'dag', tur: 'dag', konum: [0, 0, -70], boy: 45 } ],
```

### 15.8 "Araba yolda gidiyor"
```js
nesneler: [ { ad: 'yol', tur: 'yol', konum: [0, 0, 0], yon: 90, uzunluk: 80 }, { ad: 'araba', tur: 'araba', konum: [-30, 0, 1.5], renk: '#2f6fb3' } ],
hareketler: [ { ad: 'araba', tur: 'yol', noktalar: [[-30, 1.5], [30, 1.5]], t: [0, 8], hizlanma: 0.1 } ],
cekimler: [ { id: 'C01', t: [0, 8], ozne: 'araba', boy: 'genis', aci: { yatay: 0, dikey: 10 }, dunyaAcisi: true, hareket: 'takip', lens: 35 } ],
```

### 15.9 "Bir şey ortaya çıkıyor / büyüyor / kayboluyor"
Nesneyi baştan tanımla, sonra `gorun`/`kaybol` hareketi ekle: `{ ad: 'hediye', tur: 'gorun', t: 4, sure: 0.7, bicim: 'buyu' }`. Sihirli bir an ise `ses.ev`'e `parilti` ekle ve senaryoya `ses_stili: stilize` yaz.

## 16. Senaryo ile eşleşme

- `senaryo.md` ön bilgisinde `konsept:` alanına **mod adı** yazılır: `sinematik`, `cizgi-film`, `basit` ya da `ornek`. `fps: 24` olur.
- "Zaman çizelgesi" tablosundaki sahne kimlikleri ve zamanları `sahneler` ile aynıdır.
- "Prova ve kabul" tablosundaki ölçütler `olcutler` ile aynıdır.
- "Fizik ve mantık denetimi" (FZ) tablosu motor terimleriyle yazılır. Örnekler: "Işık lambanın kendisinden (sokak-lambasi)", "Tekne yuzer ile akıntı 0,6 m/sn", "Top duser, sekme 0,5".
- Senaryodaki çekim listesi (K04) `cekimler`'e birebir çevrilir. Çekim boyu ve açı adları aynıdır.

## 17. Hatalar

Motor hatası şu biçimde gelir: `E02 … [motor] <açıklama>. Seçenekler: …`. Düzeltme hep aynıdır: verilen seçeneklerden birini yaz.

| Mesaj | Neden | Düzeltme |
|---|---|---|
| `tanımda "X" eksik` | Zorunlu alan yok | §3 |
| `bilinmeyen tür/eylem/ifade/açı/boy/hareket "X"` | Tabloda olmayan ad | Mesajdaki seçeneklerden birini seç |
| `"X" adı iki kez kullanılmış` | Aynı `ad` | Adları benzersiz yap |
| `ustunde "X" bulunamadı` | Alttaki nesne sonra tanımlanmış ya da yok | Alttakini listede önce yaz |
| `ilk çekim 0'da başlamalı` / `çekimler arasında boşluk` / `son çekim filmin sonunda bitmeli` | Çekim zamanları | M1.6 |
| `özne "X" bulunamadı` | Çekim öznesi yanlış | `nesneler`/`karakterler` içindeki bir `ad` |
| `hareket yuzer: film tanımında su yok` | Su yok | `su: {…}` ekle |
| E23 (uyarı) | Çekim sınırı olmayan yerde ani değişim | Hareketi yumuşat ya da çekimi böl |
| E24 (uyarı) | Bir şey tek karede belirdi | M1.7: `gorun` ya da kadraja giriş |
| E25 (uyarı) | Durağan bölüm | M1.8: kamera hareketi, eylem, hava |
| E26 (uyarı) | Motorun kurgu uyarısı (180°, atlama kesmesi) | M11.2–M11.3 |

## 18. Teslimden önce öz-kontrol (motor)

- [ ] İskelet §1'in aynısı. `importmap` var, tek `film({...})` çağrısı var.
- [ ] `id`, `revizyon`, `mod`, `sure`, sahneler ve ölçütler senaryoyla birebir aynı.
- [ ] Her ad tablolardan alındı. Uydurma tür, eylem ya da açı adı yok.
- [ ] Işık veren her şey bir lamba nesnesi. Gece sahnesinde kaynak görünüyor.
- [ ] Yüzen, düşen ve yuvarlanan her şey fizik hareketiyle (`yuzer`, `duser`) hareket ediyor.
- [ ] Yürüyüş hızları M9.2 aralığında. Oturma ve yatmadan önce karakter yerine yürüyor.
- [ ] Çekimler 0'dan `sure`'ye boşluksuz. Her biri 2–6 sn. İlk çekim mekânı kuruyor, son çekim kapanıyor.
- [ ] Ardışık çekimlerde boy ya da açı değişiyor. 180° kuralı korunuyor.
- [ ] Hiçbir şey bir anda belirmiyor (M1.7). Hiçbir çekim 2,5 sn'den uzun durağan değil (M1.8).
- [ ] Yazı yüzü ve özneyi örtmüyor. Okuma süresi yetiyor.
- [ ] `Math.random`, `Date`, `setTimeout` yok. `her(t)` içinde `new` yok.

## 19. Gerçekçi yol: hazır modeller, HDRI gök, iskeletli insan (sürüm 1.1)

Bu bölüm sona eklendi; önceki kurallar geçerli. Gerçekçi bir film istendiğinde (`mod: 'sinematik'`) ilkel nesneler ve sevimli karakter yerine bunları kullan.

**M19.1 Hazır model.** `{ ad, tur: 'model', kaynak: 'polyhaven:<id>', konum, yon, olcek?, boy?, renk?, ust? }`
- `<id>` yalnızca `ortak/varlik/polyhaven.json` → `modeller` listesinden seçilir (CC0, 522 model). Uydurma kimlik render'ı durdurur (`varlik` aşaması).
- Model zemine oturur ve ortalanır, ön yüzü yerel +z'dir. `yon` ile çevir.
- `ust`, yani oturak ya da tabla yüksekliği, modelden ölçülür. `ustunde: '<model adı>'` ile üstüne nesne koyulur, `otur` eylemi `yer: '<model adı>'` ile oturur.
- Katalogdaki boyut `[en, derinlik, yükseklik]` metredir. Odaya sığdır, mobilya duvara ve birbirine girmesin.
- Üçgen sayısı 150 000'i geçen modelleri az kullan (render yavaşlar).

**M19.2 Gerçek yüzey dokusu.** `oda` nesnesinde `zeminDoku`, `duvarDoku`, `tavanDoku` alanlarına `polyhaven.json` → `doku` kimliği verilir (ör. `laminate_floor_02`, `herringbone_parquet`, `painted_plaster_wall`, `white_plaster_02`).

**M19.3 HDRI gök.** `gok: { hdri: '<id>', donus?: derece, guc?, parlaklik?, arkaplan?: true }`
- `<id>` `polyhaven.json` → `hdri` listesinden seçilir. Alanlar: gün zamanı, hava, ortam, etiketler.
- Ortam ışığı ve yansımalar HDRI'dan gelir. Arka plan aynı yerin fotoğrafıdır, pencereden bakınca gerçek manzara görünür ve kamera hareket edince doğru perspektifle kayar.
- `donus` manzarayı döndürür. Güneşi pencereye getirmek için kullan.
- `isik` hazırının `gunes` yönü HDRI'daki güneşle aynı tarafta olmalı (M1 ışık mantığı). Örnek: `isik: { temel: 'ic-aksam', gunes: [195, 9] }`.
- Gün zamanı ışık hazırıyla tutarlı olmalı: gün batımı HDRI'ı + `ic-aksam` ya da `altin-saat`.

**M19.4 İskeletli insan.** Karakter tanımına `model: 'erkek' | 'kadin'` eklenir. Gerisi §9 gibidir: `konum`, `yon`, `eylemler`, `bakis`.
- `sac: { tur, renk }`. `tur`: `kisa`, `uzun`, `topuz`, `cok-kisa`, `kazinmis`, `kel`. `renk`: `siyah`, `kahve`, `kumral`, `sari`, `kizil`, `gri`, `beyaz` ya da `#rrggbb`.
- `sakal: true`.
- `ten`: `acik`, `bugday`, `esmer`, `koyu`.
- `giysi`: `gunluk` (gömlek, pantolon, çizme), `gezgin` (kapüşonlu, kemerli), ya da `{ tur, renk }` ile renk tonu.
- `boy` metre, `yas: 'cocuk' | 'genc'` ölçeği küçültür.
- Yüz ifadesi ve göz kırpma yoktur. `ifade` yok sayılır; duyguyu beden diliyle (eylem) ve kamerayla anlat.

**M19.5 İnsan eylemleri** (gerçek animasyon klipleri; klip süresi parantezde, sn):

| Eylem | Klip | Not |
| --- | --- | --- |
| `dur`, `don` | bekleme | `don` + `yon` ile döner |
| `konus` | konuşurken el hareketleri | |
| `kollar-bagla`, `telefon`, `hayir` | döngü | |
| `evet` (2,5) | baş sallama | sonra bekleme |
| `yuru`, `yuru-resmi`, `tasi`, `kos`, `hizli-kos`, `comel-yuru`, `yuz` | döngü | `yol` ile; adım fazı mesafeden. Yürüme 0,8–1,4 m/sn, koşu 2,5–5 m/sn |
| `otur`, `otur-konus` | oturma (1,3) + döngü | `yer: '<model ya da sandalye adı>'`. Kalça oturağa oturur. Önce oturağın önüne yürü |
| `kalk` (1,0) | oturmadan kalkma | `otur`dan hemen sonra |
| `yat`, `uyu` | sırtüstü yatış | `yer: '<yatak adı>'`, baş yastıkta |
| `yataktan-kalk` (1,5) | yerden kalkma | |
| `al`, `egil` (0,8) | masadan alma | kavrama ≈ başlangıç + 0,4 sn. Masa yüksekliği 0,7–0,8 m |
| `ic` (1,3) | elindekinden içme | elde tutulan nesne ağza gider |
| `etkiles` (2,0), `sandik-ac` (1,4), `firlat` (1,3), `tirman` (1 m), `zipla`, `yumruk`, `darbe-al`, `sasir`, `dus` | tek sefer | sonra bekleme (`dus` yerde kalır) |
| `dans`, `tamir` (diz çökmüş), `comel`, `it`, `sula`, `ek`, `hasat`, `odun-kes`, `fener` | döngü | |
| `el-salla`, `isaret`, `el-uzat`, `kollar-yukari`, `gerin`, `alkis` | bekleme + kol pozu | |

**M19.6 Elde tutma.** Nesneye `tutan: { karakter: '<ad>', t: [baş, son], el: 'sol' | 'sag' }` eklenir (dizi de olabilir). Varsayılan `sol`: `al` ve `ic` klipleri sol eli kullanır; `ic` eli ağza götürür.
- Nesne `t[0]`'da avuca gider (0,25 sn), `t[1]`'de kendi yerine döner.
- `al` eyleminde `t[0]` = `al` başlangıcı + 0,4 sn.
- Elde taşınan nesneye `hareketler` verme.
- Fincan gibi küçük nesneler için ilkel `silindir` uygundur (`yaricap: 0.042, yukseklik: 0.095, malzeme: 'seramik'`).

**M19.7 Tutarlılık.** Bir filmde sevimli karakter (§9) ile iskeletli insanı karıştırma. Gerçekçi filmde ilkel `kutu`/`kure` ile mobilya yapma; katalogda olan modeli seç.

Örnek: `ornekler/dag-evi/` (oda, Poly Haven mobilya, gün batımı HDRI'ı, fincanı alıp pencerede içen adam).

**M19.8 Yaşayan dünya.** Gerçekçi iç mekân filminde (`oda` + HDRI ya da iskeletli insan) en az 8 `tur:'model'` nesnesi bulunmalı; yoksa motor M19.8 uyarısı verir. Ayrıntı ve mekân başına asgari donanım: KAMERA-VE-DUNYA-REHBERI.md G7.
