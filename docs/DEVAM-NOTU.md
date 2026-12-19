# Devam notu: son durum ve sıradaki işler

> Güncelleme: 2026-12-01 (akşam). Yeni bir sohbette önce bunu, sonra `CLAUDE.md`'yi oku. Ayrıntılı yol haritası `docs/GELISTIRME-PLANI.md`'de.

## 1. Proje bir bakışta

Ücretsiz bir film fabrikası. Kullanıcı senaryoyu ve kodu **ChatGPT Free** ile yazar, cevabı **Telegram botuna** yapıştırır. **GitHub Actions** filmi yapay zekâsız üretir (lemo-opuscar kütüphanesiyle), video Telegram'a gelir. Repo: `muspasha97/animasyonlar-m-deneme` (herkese açık).

```
ChatGPT projesi (2 kural dosyası + proje talimatı)
  → kullanıcı cevabı kopyalar → Telegram › 📋 Yapıştır (Mini App)
  → Cloudflare Worker (kopru/) → repo gelen/<zaman>-<film>.film.md
  → film.yml: issue_al.py dağıtır → uret.sh (kontrol, doğrulama, render, ses, mux)
  → yayinla.sh (Release + ciktilar dalı) → rapor.py → telegram.py (kontak, rapor, video, düğmeler)
```

Değişmez kısıtlar (CLAUDE.md'de de var):
- Kullanıcının bilgisayarında ağır iş yok (render, npm install, ffmpeg yok); yerelde yalnızca dosya düzenleme, sözdizimi denetimi ve git.
- Ücretli servis ve bulutta LLM yok.
- cinecode ve Concat kullanılmaz.
- Token'lar hiçbir yere yazdırılmaz. Git token'ı yalnızca credential manager'dan (`git credential fill`) alınır. Telegram ve Cloudflare token'ları yalnızca GitHub Secrets'ta durur.
- Yerelde `gh` CLI yok; GitHub API'si için `curl` + credential manager token'ı kullanılır.

## 2. Çalışan durum (doğrulandı)

| Parça | Durum |
|---|---|
| Issue, yorum, push, workflow_dispatch yolları | ✅ önceki oturumlarda doğrulandı |
| `gelen/` teslim yolu (Telegram'ın kullandığı) | ✅ Actions'ta denendi: dosya dağıtıldı, `gelen/` temizlendi, prova yeşil |
| Telegram köprüsü kurulumu (`kopru.yml`) | ✅ Worker yayında: `https://film-kopru.muspasha97.workers.dev`, bot `@animasyon97_bot`, webhook kurulu |
| Sırlar | ✅ `TELEGRAM_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `KOPRU_GH_TOKEN`, `TELEGRAM_CHAT_ID` eklendi. Not: kopru ilk kez `TELEGRAM_CHAT_ID`'den önce çalışmıştı, Worker sahibi tanımıyordu ("Sohbet kimliğin…" cevabı); 2026-12-01 akşamı yeniden çalıştırıldı |
| Actions → Telegram bildirimi | ✅ `ilk-deneme` provasında `telegram.py` adımları hatasız; kullanıcının mesajları aldığını teyit etmesi bekleniyor |
| Kural dosyaları sürüm 2 | ✅ yazıldı; `ilk-deneme` yeni senaryo biçimiyle hattan yeşil geçti |
| **İlk gerçek film (T7, tur 1)** | ✅ `isiga-dogru` (watercolor, 15 sn): GPT `.film.md` dosyası verdi, kullanıcı bota attı, prova ilk turda yeşil, doğrulama 0 hata 0 uyarı. Kullanıcı bulguları: ışık–lamba uyuşmuyor, tekne fiziğe aykırı, sesler yapay → kurallar sürüm 3 |
| Telegram belge (dosya) yolu | ✅ 2026-12-01: `isiga-dogru.film.md` → `gelen/` → prova |

**Henüz denenmeyenler:**
- Sürüm 3 kurallarıyla GPT'nin `isiga-dogru` r02'si (FZ tablosu, `benzet()`, doğal ses) — T7 tur 2.
- Yeni ses türleri (`sicrama`, `amb:akinti`, `amb:yagmur` + `yuzey: 'su'`, `uzak`) Actions'ta; yerelde scipy yok, denenemedi.
- Telegram'dan 📋 Yapıştır ile gerçek bir gönderim: masaüstü Telegram'da düğme çalışmadı (betik Telegram kurulum satırında duruyordu). Sayfa sürümü 3 (`e0948e3`) yazıldı ama **kopru henüz yeniden çalıştırılmadı** (yayında sürüm 2).
- **🎬 Finali üret** düğmesi.
- `/paket`, `/durum` komutları.
- 50 MB'ı aşan video.
- Mini App'te initData imzası: Telegram'ın `signature` alanı konusunda belgeler net değil, iki biçim de kabul ediliyor.

## 3. Bu oturumda yapılanlar

1. **Telegram köprüsü** (commit `3d9c579` ve sonrası):
   - `kopru/worker.js`: webhook, Mini App `/yapistir`, `/yukle`, belge alma, `/prova /final /paket /durum`, düğmeler. Yalnızca `TELEGRAM_CHAT_ID`'ye cevap verir.
   - `kopru/kur.py` ve `.github/workflows/kopru.yml`: wrangler deploy, adres deploy çıktısından okunuyor, sırlar `secret bulk` ile, webhook, menü düğmesi, komutlar.
   - `scripts/telegram.py`: başladı, sonuç, hata, belge. Sır yoksa sessizce atlar.
   - `rapor.py` artık `cikti/telegram.json` yazıyor.
   - `issue_al.py`'ye `gelen/` teslim yolu (`teslim_oku`) eklendi; push'ta `HEAD~1` yedeği var.
2. **ChatGPT Free araştırması:** Codex Cloud (GitHub'a doğrudan yazma) Free'de yok, bu yüzden köprü kuruldu. Free planda projeye en fazla 5 dosya, günde 3 dosya yüklenebiliyor. Proje dosyaları her mesajda bütünüyle okunmuyor, içlerinde arama yapılıyor. Proje talimatı kutusunun karakter sınırı doğrulanamadı; talimat 1022 karakterde tutuldu.
3. **Kural dosyaları sürüm 2** (commit `6ded7ce`):
   - Yapı: başta ÇEKİRDEK, sonda son hatırlatma; dosyalarda `<cekirdek>` ve `<son-hatirlatma>` etiketleri.
   - SENARYO: yedi aşamalı akış, vuruş tablosu (§3.2), sabit sözlüklü çekim listesi (boy, açı, hareket, miktar; §7.1–7.3), duygu→çekim eşlemesi, kompozisyon ve kurgu kuralları (S7.8–S7.18), renk senaryosu ve odak noktası (S11.5–S11.7).
   - KOD: KOD PLANI adımı, `KAMERA` anahtar deseni ve sözlük→kod tablosu (§10), yumuşatma seçim tablosu (§13.1; `back` taşma değerleri ölçüldü: s = 1,0 ≈ %4, 1,8 ≈ %11, 2,5 ≈ %19), kesme = bir kare (`seg(t,a,a)` sıfıra böler).
   - Altın örnek çifti: SENARYO Ek C + KOD Ek A = `filmler/ilk-deneme`. Konsept kataloğu SENARYO Ek D'de. Üretilen bölümler `scripts/kurallar.py` ile güncellenir; `katalog.py` sonunda onu çağırır.
   - `BASLA.md` ve `KONSEPTLER.md` silindi. Yerine `KURALLAR/PROJE-TALIMATI.md` geldi (ChatGPT talimat kutusuna yapıştırılır).
   - Kullanıcıya yükleme için kopyalar: `C:\Users\user\Desktop\ChatGPT-film\`. Bu kopyalar repo dışında ve kendiliğinden güncellenmez; kurallar değişince yeniden kopyalanmalı.
4. **Düzeltmeler:**
   - `katalog.py`'de Issue formu seçeneklerinde düşen boşluk ("slug —Ad") düzeltildi.
   - `rapor.py` HATA RAPORU metni §20 biçimine uyarlandı.

## 3b. 2026-12-01 akşam oturumu

1. **Köprü:** kopru `TELEGRAM_CHAT_ID`'siz kurulmuştu, yeniden çalıştırıldı. Mini App'e görünür 🚀 Gönder, açık hata mesajları, `no-store`, menü adresinde `?v=<sha>`; sayfa sürümü 3 (Telegram çağrıları `try` içinde, MainButton yok).
2. **Kurallar sürüm 3** (kullanıcının `isiga-dogru` geri bildirimi):
   - SENARYO: ÇEKİRDEK kural 13–14; S8.13; S9.11–S9.14 (doğal ses); S11.8; yeni **§18 Fizik ve mantık denetimi** (P1–P12 ilkeleri, S18.1–S18.6, örnek FZ tablosu); Ek A'ya `ses_stili` alanı ve "Fizik ve mantık denetimi" tablosu.
   - KOD: ÇEKİRDEK kural 16–18; §15.8 doğal ses (C15.11–C15.14); C19.4; C20.4 artık ZORUNLU (`.film.md` dosyası); teslime FİZİK DENETİMİ bloğu; yeni **§21** (C21.1–C21.9: `ISIK` tek kaynak, yansıma, `benzet()` sabit adımlı benzetim, `suY`/`akis`/tekne örneği). §21 kodu Node'da denendi: geri gitme yok, belirlenimci.
   - `PROJE-TALIMATI.md` güncellendi (1355 karakter).
3. **Hat:** `ses.py` — `damla` fiziksel model (çarpma + sıçrama + kabarcık, her olay farklı, `buyuk`), yeni `sicrama`, `amb:akinti`, `amb:yagmur` `yuzey: 'su'`, her türde `uzak`. `dogrula.py` — yeni türler; **E21** (FZ tablosu yok, uyarı), **E22** (yapay ses + `ses_stili` doğal, uyarı).
4. Masaüstü `ChatGPT-film/` güncellendi; `ESKI-SOHBETE-YAPISTIR.txt` GPT'ye r02 isteği.

## 3c. 2026-12-10 oturumu: film motoru + bulut yönetmeni

Kullanıcı kaliteden memnun değildi ("hiç istediğim kalitede ve mantıkta gelmedi"). Kararlar: ücretsiz katman bulut LLM kabul (Gemini; kota dolarsa beklenir), en iyi ücretsiz model, kurallar daha sert ve öğretici, stil isteğe göre (sinematik / çizgi film / basit / örnek görsel), Telegram'dan.

1. **Film motoru `ortak/motor/`** (three.js, bildirimsel `film({...})`): ışık hazırları, gök, zemin, su (dalga, lamba ve pencere yansıması, yağmur halkaları), hava, lamba nesneleri (ışık + parıltı + koni tek noktadan), fizik (`yuzer`, `duser`, `yol`), karakter (eylemler, bakış, ifade; yatağa önce oturup sonra uzanma), kamera planı (boy/açı/hareket, referans an = çekim ortası, engel varsa yaklaşma, hareketli özneyi izleme), otomatik ses. Kılavuz: `KURALLAR/MOTOR-KILAVUZU.md`.
2. **Kurallar:** KOD §22 + ÇEKİRDEK 19, SENARYO §19 + ÇEKİRDEK 15, E23–E26 (§18). `PROJE-TALIMATI.md` üç dosya (MOTOR-KILAVUZU eklendi; ChatGPT Free 5 dosya sınırı içinde). `paket.py` motor modlarında STYLE.md yerine kılavuzu paketler.
3. **Hat:** `hareket.py` (E23 kesme, E24 ani belirme, E25 durağanlık; ışık açma/kapama ve kararmalar muaf), `test.yml` + `.github/actions/hazirlik` (film.yml de kullanıyor), `uret.sh` `KAYNAK` ve `SADECE_KONTROL`.
4. **Bulut yönetmeni:** `yonet.yml` + `scripts/yonetmen.py` + `KURALLAR/YONETMEN-TALIMATI.md`. Örnek filmler (`ornekler/`) LLM'e örnek olarak verilir. Hata raporu ya da kontak sayfası (görsel) ile ≤3 düzeltme turu, sonra film.yml prova.
5. **Modeller (`modeller.yml`, 2026-12-10):** ücretsiz anahtarla cevap veren: `gemini-3-flash-preview`, `gemini-3.5-flash-lite`, `gemini-flash-lite-latest`; yoğunlukta 503 veren (ücretsiz): `gemini-4-hydrogen`, `gemini-3.8/3.7-flash`; kota 0: pro, `gemini-4-carbon/neon`. Görsel üretimi Gemini'de ücretsiz değil; Cloudflare Workers AI FLUX denenecek.
6. **Köprü (`kopru/worker.js`) yerelde güncellendi, YAYINLANMADI:** düz mesaj = fikir + görünüm düğmeleri, fotoğraf = `ornek` modu, `/duzelt`. Yayın için kullanıcı onayı gerekli (Actions › kopru).

## 3d. 2026-12-11 oturumu: motor hataları, görsel → 2.5B

1. **E08 kökü bulundu:** BokehPass odak için sahneyi derinlik malzemesiyle yeniden çiziyor; noktalar (yaprak/toz/kar) orada `gl_PointSize` almıyor → SwiftShader'da tanımsız boyut, her çizimde farklı piksel. Çözüm `cekirdek.js`: bu geçişte noktalar, çizgiler ve saydamlar gizlenir. `kontrol.mjs` E08'de `kareler/e08_<t>_{a,b,c}.png` yazar.
2. **Kamera engeli (`index.js` 10b):** önce açı aranır (±20…±90°), açık açı yoksa yaklaşır ama özneye 0,8 m'den çok sokulmaz. Önceki hâlde iyi-geceler C03'te kamera kızın içindeydi (kız görünmüyordu). `kam.cekimler[i]._aci` iç nesneyi paylaşır; hazır açılar kopyalanır.
3. **E23 tek karelik leke:** kameranın dibinden geçen parçacık ekranı kaplıyordu → noktalar 2,2 m'den yakında küçülerek kaybolur (`dunya.js` noktaBulutu). `hareket.py` beklenmeyen kesmede `kareler/e23_<t>_{1,2,3}.jpg` yazar.
4. **Tanı:** `window.__MOTOR_AN` artık kamera/bakış/özne konumu ve engel oranını taşır; `kontrol.json` → `stills[].an`.
5. Saç çizgisi alnın üstüne alındı (kaşları örtmüyor); dağ sırtlı yükseklik alanı; altın saat sisi hafif.
6. **Faz C (görsel → animasyon):** motor `fon` nesnesi (resim + derinlik haritası → kabartmalı düzlem, paralaks), `scripts/gorsel.py` (`uret` = köprü `/gorsel` → Workers AI FLUX schnell, `derinlik` = Depth Anything V2 Small ONNX CPU, `film` = index.html'deki `fon` nesneleri), `uret.sh` filmde `fon` varsa önce bunu çalıştırır (`gorsel.log`). Köprüde `/gorsel` + wrangler `[ai]` hazır ama YAYINLANMADI. Demo film taslağı `docs/taslak/fon-deneme/`: yayından sonra `filmler/fon-deneme/` olarak eklenecek.

7. **Sonraki düzeltmeler (2026-12-12):** son işlemlerden önce NaN/Inf temizleme geçişi (`cekirdek.js`; E23 beyaz leke kökü: tek bozuk pikselin bloom ile yayılması), ışık konisi kameraya yakınken söner, render başarısızsa 2 sayfayla yeniden (`uret.sh`), `fon` silindir panorama (ayna genişletme), yönetmen talimatı Y4 hikâye denetimi + Y7 fon. Tanı aracı: `test.yml` `tani` girişi (`kareler/tani_<t>_<tür>.jpg`, `kontrol.json` `tani[]`: kamera ve en yakın opak nesneler). Son test: 4 film + fon-deneme temiz (yalnız E24 uyarıları: gece-tekne 10,75, parkta-top 6,5).
8. **Köprü yayını otomatik izin sisteminde engellendi:** kullanıcı Actions › kopru › Run workflow ile yayınlayacak. Sonra: Telegram'dan fikir dene; bir filmde `fon` ile FLUX'u doğrula (`gorsel.log`).

## 3e. 2026-12-12 oturumu: gerçekçi yol (hazır varlık + iskeletli insan)

Kullanıcı geri bildirimi: karakterler tuhaf, fincan elde değil, pencere kötü. Araştırma sonucu: ücretli araçlar ya GPU'lu video difüzyonu (bizde yok) ya da **hazır varlık kütüphanesi + sahne grafiği** kullanıyor. Biz ikincisini kurduk:
1. **Quaternius CC0** (`ortak/varlik/insan/`, 16 MB, `varlik.yml` + `scripts/varlik_quaternius.py` itch.io'dan indirir; `source=view_game` akışı, 429'da bekler): erkek/kadın gövde, 6 saç + sakal, 2 kıyafet (köylü/gezgin, `Size` şekil anahtarı kaslı gövdeye uydurur), 85 animasyon klibi (aynı 65 kemikli iskelet). `katalog.json` klip süresi + RM dosyasından adım ilerlemesi.
2. **`ortak/motor/insan.js`:** `model: 'erkek'|'kadin'` → klip tabanlı eylemler (§19.5 tablosu), yürüyüş fazı mesafeden, oturma/yatma kalça ölçümüyle, kol pozları ve bakış iskelet yönlendirmesiyle, içmede iki kemikli IK, kıyafet altı/taşan deri gizleme, ten/saç rengi. Klipler dinlenme farkıyla taşınır (q·manken⁻¹·gövde), konum izleri atılır.
3. **Poly Haven CC0:** `tur:'model', kaynak:'polyhaven:<id>'`, `gok:{hdri}` (ortam ışığı + gerçek manzara arka planı), `oda` `zeminDoku/duvarDoku/tavanDoku`. `scripts/polyhaven.py` render öncesi indirir (`varlik` aşaması, önbellek `~/.cache/polyhaven`). Katalog `ortak/varlik/polyhaven.json`, yönetmen seçkisi `POLYHAVEN-SECKI.md` (`polyhaven_katalog.py`).
4. Elde tutma: nesneye `tutan:{karakter,t,el}`; `al`/`ic` klipleri **sol** eli kullanır.
5. Kılavuz §19 (M19.1–M19.7), yönetmen Y8 (insanlı filmlerde varsayılan gerçekçi yol), `rapor.py`/`yonetmen.py` `varlik` aşaması.
6. Örnek `ornekler/dag-evi/` (16 sn): render 348 sn, hatasız. Gerçekçi sahnede SwiftShader karesi ~10 sn (tam boy) → `uret.sh` video.mjs ekran görüntüsü sınırını 180 sn'ye yamalar.
7. **Blender deneyi** (`blender-deneme.yml`): aynı oda Cycles 32 örnek + OIDN kare 52 sn (96 örnek 115 sn), EEVEE (Mesa llvmpipe) 80–110 sn. Görüntü three.js'ten belirgin gerçekçi. 20 sn film ≈ 7 CPU saati → 20 paralel matris işiyle ~25 dk. Gelecek seçenek: aynı `film({...})` tanımını Blender'a çeviren arka uç.

## 3f. 2026-12-12 (devam): Blender pilotu, Pixar tarzı karakter

Kullanıcı: "daha iyi ama profesyonel değil" + referans "Dino Ailesi" (sinema filmi, 90 dk). Sonuç: birebir yapılamaz (yüz animasyonu elle), ama ışık/renk/alan derinliği/kurgu yapılabilir; en büyük kazanç **ifadeli çizgi film karakteri**.
- **Lisans kararı (kullanıcı, 2026-12-12):** CC-BY varlık serbest; videoya isim YAZILMAZ, yalnız Telegram/rapor mesajına "herkese açık paylaşırsan şu ismi yaz" notu.
- **Blender Studio karakterleri** girişsiz indirilir (`/download-source/...`, 302 → imzalı S3). `blender-kesif.yml` + `scripts/blender_kesif.py`: Snow (genç erkek, CloudRig, 1494 kemik, poz kütüphanesi: Eyemask Angry/Sad/Closed/Relaxed…, Mouth Ff/Oo/Teethsmile… (dudak senkronu için), Hand …), Victoria, Jay, Gabby, Phil çalışıyor; Rain v4 ve Ellie açılmadı. Blender 5.2.5.
- **`blender-pilot.yml` + `scripts/blender_pilot.py`:** kur işi (Snow + UAL klipleri aktarılır, yüz pozları ağırlıkla karıştırılıp anahtarlanır, AIM-Eye göz hedefi, Poly Haven oda 2k doku, kiara_8_sunset HDRI'ın güneşi otomatik döndürülür, güneş + portal + dolgu, 4 kamera TRACK_TO + DOF, AgX Punchy + doygunluk) → `sahne.blend` (paketli ~185 MB) → 20 parçalı `ciz` matrisi (`-f a..b`) → `birlestir` (ffmpeg crf 16, Telegram'a CC-BY notuyla). Girdi `kareler` boşsa tam film.
- Aktarım: dünya uzayı `q_hedef = D·C·dinlenme_hedef`, D = kaynak poz·kaynak dinlenme⁻¹; C yalnız kol/bacakta (çocuk kemik yönü hizalama), gövde/boyun/başta birim. Kemikler derinlik sırasıyla `pb.matrix` + her derinlikte `view_layer.update()`. IK→FK: `Properties` kemiğindeki `ik_*` = 0. 360 kare pişirme ~100 sn.
- **Tuzak:** CloudRig `FK-Toes` ebeveynsiz + Armature kısıtı → `pb.matrix` atanınca çift dönüşüm, ayakkabı ucu 20 m uzar ("tahta"). Ayak parmakları aktarılmaz. Benzer kısıtlı kontrollerde `matrix` yerine yerel dönüş yaz.
- Ölçüm: 1080p, 32 örnek, kare 50–200 sn (yakın plan + DOF en pahalı); 15 sn ≈ 40–50 dk duvar saati.
- **Tuzak:** `AIM-Eye.L/R` taşınınca Snow'un göz bebekleri kayboluyor (gölgelendirici); göz hedefi kapalı, bakış baş/boyun/göğüs dönüşüyle (objektifin hemen yanına).
- Koşucuda ffmpeg yok: `birlestir` apt ile kurar. `blender-birlestir.yml` (girdi: pilot run id) kareleri yeniden çizmeden videoya çevirip Telegram'a yollar. Girdi `kareler` için boş değer gönderilemiyor (gh varsayılanı kullanır): tam film için `kareler=","`.
- İlk tam pilot: run 48920153272 (20×~50 dk), video `blender-birlestir` 48925540158 → Telegram. Sıradaki: kullanıcı geri bildirimi; sonra `film({...})` → Blender çevirici, dudak senkronu (Mouth Ff/Oo/… pozları + edge-tts), daha fazla karakter (Victoria, Jay).

## 3g. 2026-12-13: rehber + pilot v2

- `KURALLAR/KAMERA-VE-DUNYA-REHBERI.md` (G1–G12; DirectorSKILL + blender-skills'ten, MIT), YONETMEN Y9, motor uyarısı M19.8 (< 8 model).
- Pilot v2 (run 49022647650): dolu kitaplık, perde, çerçeve, halı, petrol yeşili duvar, yeni kamera planı; video Telegram'a gitti. Kullanıcı geri bildirimi bekleniyor.
- Incelenip alınmayanlar: Open-Higgsfield (ücretli API arayüzü / GPU ister), blender-skills'in MCP akışı.
- Sıradaki öneri: yönetmeni Blender'a bağlamak; dudak senkronu, ses.

## 3h. 2026-12-13: ses, konsept yolu, referans → çizim

- Araç sesleri (amb:motor/yol, korna, fren, kapi, gecis, tren, kalabalik) ve C15.15–17. kontrol.mjs ekran görüntüsü sınırı 180 sn.
- Bot: 3D/2D seçimi, /liste, galeri; fotoğraf → "çizime çevir" (worker `klein()`, FLUX.2 klein 4b, referans < 512 px). GitHub'daki Cloudflare anahtarı Workers AI'a yetkisiz: görsel işleri köprünün /gorsel ucundan.
- Deney `referans-dene.yml`: Commons fotoğrafı → eskiz. Stadyum ve tekli portre iyi; çok referanslı grup karesi bozuk (tekli portrelerden kurgula).
- Kullanıcı hedefi: istek + referanslar → yönetmen Commons'tan resim bulsun, çizdirsin, animasyona çevirsin. Henüz hatta bağlı değil. Yönetmenin internete erişimi yok; yapamadığını söylemeli.

## 3i. 2026-12-19: ücretli model ve arama değerlendirmesi

- Ölçüm: yönetmen sistem metni konsept yolunda ~160 KB; film başına 2–3 tur. Tahmini API maliyeti (3 tur, ~240k giriş + ~60k çıkış token): Haiku 5.5 ≈ 0,05$, Sonnet 5.5 ≈ 0,8–1,1$, Opus 5.5 ≈ 1,8–2,2$, Fable 5.2 ≈ 4,3$. Render ve görsel üretimi ücretsiz kalır.
- Test (`arama-dene.yml`): ücretsiz Gemini anahtarıyla `google_search` aracı **429** (aynı modeller aramasız 200). Gemini 2.5 Flash yeni kullanıcıya kapalı (404). Çalışanlar: Google Haberler RSS (anahtarsız, güncel haberler), Wikipedia API, Wikimedia Commons.
- Plan: araştırma adımı (RSS + Wikipedia + Commons → özet ve fotoğraf adayları), görüntü eleştirmeni (üretilen çizimleri kontrol), ücretli yazar yalnız ücretsiz model 2 turda geçemezse.

## 4. Sıradaki işler (öncelik sırasıyla)

0. Kullanıcı onayıyla köprüyü yayınla; Telegram'dan ilk yönetmen filmini dene. İsteğe bağlı yedek anahtarlar: `OPENROUTER_API_KEY`, `GROQ_API_KEY`. Model sırası `YONETMEN_MODELLER` değişkeniyle değiştirilebilir (`gemini:model,openrouter:model`).

1. **T7 tur 2:** kullanıcı yeni dosyaları ChatGPT projesine yükler, `ESKI-SOHBETE-YAPISTIR.txt`'yi eski sohbete yapıştırır, r02'yi bota atar. Bak: FZ tablosu var mı, `benzet()` ve `ISIK` kullanılmış mı, E21/E22 çıktı mı, ses doğal mı.
2. Mini App sayfa sürümü 3'ü yayına al (Actions › kopru) ve masaüstü/telefon Yapıştır'ı dene.
3. Telegram'da denenmeyen yollar: Finali üret, `/paket`, `/durum`, 📋 Yapıştır'da çok parçalı cevap.
4. Kullanıcının sorduğu **çoklu kullanıcı**: arkadaşları da botu kullanabilsin. Şu an bot tek sahipli.
   - Gerekenler: izinli kimlik listesi; sonucun gönderene gitmesi (teslim dosyasına `telegram_chat` alanı, `issue_al` çıktısı, `telegram.py` hedefi); film kimliği çakışması.
   - Uyarılması gerekenler: repo herkese açık, tüm kullanıcılar kullanıcının Actions süresini ve token'ını paylaşır.
5. GELISTIRME-PLANI Faz 1–2: puan kartı (T6), `testler/` + `test.yml` regresyonu (T2), `ortak/kamera.js` vb., `/animatik`, hazır sahne şablonları ve `.film.json` (GPT'nin önerisi).

## 5. Bilinen tuzaklar (bu oturumda öğrenilenler)

- **Git Bash heredoc'u** Python kaynağındaki ters bölüleri ve bazen Türkçe karakterleri bozuyor. Türkçe ya da `\n` içeren Python betiklerini Write/Edit aracıyla dosyaya yaz.
- Kural dosyalarında aynı metin iki kez geçebilir (içindekiler ve başlık). Betikle değiştirirken eşleşmenin tekil olduğunu doğrula.
- Kural kimlikleri (S…, C…, §…) `dogrula.py` ve `rapor.py` mesajlarında geçiyor. **Yeniden numaralandırma**; yeni kural sona eklenir.
- `dogrula.py` senaryodan şunları okur: front matter, "Zaman çizelgesi" satırları (`| n | S01 | ad | t0–t1 |`), "Prova ve kabul" satırları (`| S01-K08-1 | t |`). Plan tablosunun sütunları serbest.
- Telegram istemcileri ters tırnak, `**` ve `__` işaretlerini biçimlendirmeye çeviriyor. Kod yalnızca Mini App ya da belge olarak alınır.
- Cloudflare workers.dev alt alan API'si doğrulanamadı. Adres wrangler deploy çıktısından okunuyor. Yeni hesapta panelden "Hello World" Worker oluşturmak alt alanı açıyor; kullanıcı bunu yaptı.
- Worker sırları yalnızca `kopru.yml` çalışınca güncellenir: `TELEGRAM_CHAT_ID` ya da başka bir sır değişirse kopru'yu yeniden çalıştır.
- Mini App'te Telegram'ın MainButton'ı masaüstü istemcide görünmeyebiliyor; sayfada ayrıca 🚀 Gönder düğmesi var.
- `filmler/*/senaryo.md` ya da `index.html` push'u prova başlatır. Sırlar eklendiği için her prova kullanıcıya Telegram mesajı gönderir.

## 6. Önemli dosyalar

| Yol | Ne |
|---|---|
| `KURALLAR/SENARYO-KURALLARI.md`, `KURALLAR/KOD-KURALLARI.md` | GPT'ye verilen iki kural dosyası (sürüm 2) |
| `KURALLAR/PROJE-TALIMATI.md` | ChatGPT proje talimatı (çizgiler arası metin) |
| `scripts/issue_al.py` | İstek okuma; `teslim_oku` (gelen/), `kod_bloklari` |
| `scripts/telegram.py`, `scripts/rapor.py` | Bildirim ve rapor |
| `scripts/kurallar.py`, `scripts/katalog.py` | Kural dosyalarının üretilen bölümleri |
| `kopru/worker.js`, `kopru/kur.py`, `.github/workflows/kopru.yml` | Telegram köprüsü |
| `.github/workflows/film.yml` | Üretim hattı |
| `filmler/ilk-deneme/` (2B), `filmler/fener-adasi/` (3B) | Çalışan örnek filmler |
| `docs/GELISTIRME-PLANI.md` | Araştırma dersleri, test katmanları, yol haritası |
