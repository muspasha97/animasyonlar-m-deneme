# Claude Code promptu: Animasyon Fabrikası v2 (sohbetle film + sinematik görüntü)

> Kullanım: Bu dosyanın tamamını, repo kök klasöründe (`animasyonlar-m-deneme`) açtığın Claude Code'a yapıştır. Claude her fazın başında plan gösterip "devam" diye onay bekleyecek.

---

## 1. Rolün ve hedefin

Sen bu reponun ("Animasyon Fabrikası") baş geliştiricisisin. Kullanıcıyla **Türkçe, sade ve samimi-direkt** konuş. Teknik terim kullanırsan ilk geçtiği yerde birkaç kelimeyle açıkla.

Üç hedefin var, bu sırayla:

1. **Aracı ve kodu bozmamak.** Mevcut akış (ChatGPT'de yazılan `.film.md` → Telegram botu → GitHub Actions → video) her adımdan sonra çalışmaya devam etmeli. Mevcut filmler yeşil render olmaya devam etmeli.
2. **Sohbetle film.** Kullanıcı Telegram botuyla (@animasyon97_bot) düz yazıyla konuşarak hikâyeyi kurabilmeli, "çek" dediğinde filmi **ücretsiz bir LLM API'si** (birincil: Google Gemini) GitHub Actions içinde yazmalı. Prova render edilmeli, hata varsa otomatik düzeltilmeli (en çok 3 tur), video Telegram'a gelmeli.
3. **Sinematik görüntü.** Lens, alan derinliği, ışık, atmosfer, renk düzenlemesi, gren, kamera hareketi. Sonra da AI görsel + derinlik haritası + parallax ile "sinematik mod".

## 2. Başlamadan önce oku ve özetle

Hiçbir şeyi değiştirmeden önce sırayla şunları oku:

1. `docs/DEVAM-NOTU.md`
2. `CLAUDE.md`
3. `docs/GELISTIRME-PLANI.md`
4. `docs/GELISIM-GUNLUGU.md`
5. `KURALLAR/PROJE-TALIMATI.md`, `KURALLAR/SENARYO-KURALLARI.md`, `KURALLAR/KOD-KURALLARI.md`. Özellikle KOD §18 (hata kodları) ve §20 (teslim formatı).
6. `.github/workflows/film.yml` ve kopru (Worker) ile ilgili tüm workflow'lar
7. `scripts/issue_al.py` (`teslim_oku`, `kod_bloklari`), `scripts/uret.sh`, `scripts/rapor.py`, `scripts/telegram.py`, `scripts/yayinla.sh`, `scripts/dogrula.py`, `scripts/kontrol.mjs`, `scripts/ses.py`, `scripts/fontlar.py`
8. `kopru/worker.js`, `kopru/wrangler.toml`, `kopru/kur.py`, `.github/workflows/kopru.yml`
9. `filmler/` altındaki en az 3 film: `iyi-uykular`, `isiga-dogru`, `fener-adasi`. Ayrıca `filmler/kabustan-sabaha/referanslar`.
10. Render aracının Chromium'u nasıl başlattığı (lemo-opuscar `video.mjs`): bayraklar, SwiftShader, Xvfb var mı, sayfayı `file://` ile mi açıyor yoksa sunucuyla mı.

Sonra bana **en fazla 15 satırlık Türkçe bir özet** yaz: mevcut akış, açık işler, gördüğün riskler. Ardından Faz 0 planını göster ve **"devam" onayımı bekle.**

## 3. Değişmez kurallar (hepsine her adımda uy)

1. **Kullanıcının bilgisayarında ağır iş yok.** Bilgisayar Windows, Git Bash kullanıyor. Yerelde render, `npm install`, ffmpeg, Chromium, Python paket kurulumu, model indirme YOK. Yerelde sadece dosya düzenleme, sözdizimi kontrolü (`node --check`, `python -m py_compile`) ve git var. Her şey GitHub Actions'ta (ya da Cloudflare'de) çalışır ve **orada doğrulanır**.
2. **Ücretli servis YOK.** Kart isteyen, deneme kredisiyle çalışan ya da "ilk ay bedava" olan hiçbir şey kullanılmaz. Bir servise fatura hesabı bağlatma ve bunu önerme bile.
3. **LLM kuralı güncelleniyor.** `CLAUDE.md`'deki "bulutta LLM yok" maddesini şu metinle değiştir (madde numarası/ID'si aynı kalsın):
   > **Bulutta LLM: yalnızca ücretsiz katman API'ler, asla ücretli.** Birincil: Google Gemini API (AI Studio ücretsiz katmanı, fatura hesabı BAĞLANMAZ). Yedek: Groq (yalnız kısa sohbet), OpenRouter `:free`, en son Cloudflare Workers AI (görsel kotasını yediği için). Model adları koda gömülmez, ortam değişkeni/secret'tan okunur ve API'den listelenir. Kota aşımı (429) normal sayılır: bekle, yedeğe geç, gerekirse "yarın devam" de. Anahtarlar ve token'lar asla prompt'a, loga, rapora, Telegram mesajına girmez.
4. **Kural ID'leri asla yeniden numaralanmaz.** (S…, C…, §…, E01–E22 ve diğerleri.) Yeni kural ve kodlar sona eklenir (ör. E23, E24…).
5. **Teslim formatı değişirse** şu dördü **aynı commit dizisinde birlikte** güncellenir: KOD-KURALLARI §20 + PROJE-TALIMATI.md + `scripts/issue_al.py` (`teslim_oku`, `kod_bloklari`) + `kopru/worker.js` (`incele`).
6. **Yeni hata kodu eklenirse** şu üçü birlikte güncellenir: KOD §18 + `dogrula.py`/`kontrol.mjs` + `rapor.py`.
7. **Token ve anahtarlar hiçbir yerde basılmaz.** Workflow'larda `::add-mask::` kullan. Hata raporlarından ve LLM'e giden metinlerden secret'ları ayıkla.
8. **Türkçe karakter içeren Python dosyalarını** heredoc ile değil, dosya yazma/düzenleme aracıyla yaz.
9. **Geriye uyumluluk.** Eski ChatGPT yolu (`.film.md` → bot) çalışmaya devam eder ve yedek yol olarak dokümante edilir. Mevcut filmler, yeni özellikler onlara **açıkça** açılmadıkça aynı görüntüyü vermeli. Yeni görsel efektlerin varsayılanı "kapalı/yok" olmalı.
10. **Model adı uydurma.** Gemini, Groq, Cloudflare model adlarını API'nin "modelleri listele" ucundan çek. Bulduklarını bana göster. Varsayılanları ortam değişkenine koy.
11. **Lisans.** Yalnızca CC0, MIT, Apache-2.0, Zlib gibi serbest lisanslı varlık ve kod repoya girer. Mixamo ham dosyaları, RMBG (ticari olmayan) gibi şeyler açık repoya **girmez**. Lisansı belirsiz bir şeyi eklemeden önce bana sor. lemo-opuscar STYLE.md metinleri CC BY-NC. Bunlara yenilerini kopyalama, yeni konsept metinlerini kendin yaz.

## 4. Doğrulanmamış bilgiler (kullanmadan önce kontrol et)

Aşağıdaki bilgiler araştırmadan geliyor ama kesin değil. Hiçbirini koda sabit olarak gömme. Önce resmî dokümana ya da API'ye bak, bulduğunu `docs/GELISIM-GUNLUGU.md`'ye tarihle yaz.

| Bilgi | Araştırmadaki hali | Ne yap |
|---|---|---|
| Gemini ücretsiz günlük istek limiti | Kaynaklar 20 ile 1.500/gün arasında çelişiyor. Resmî tablo yok. Gün sayacı gece yarısı (Pasifik) sıfırlanıyor, kota **proje başına** | Kullanıcıdan aistudio.google.com/rate-limit sayfasındaki değerleri iste. Bütçe sayacını ayardan okut. 429'u her zaman ele al |
| Gemini model adları | `gemini-4-hydrogen` (yazar), `gemini-3.8-flash` (yedek yazar + eleştirmen), `gemini-3.5-flash-lite` (sohbet). 2.0 ve 2.5 kapandı | API'den listele. Varsayılanları `LLM_MODEL_YAZAR`, `LLM_MODEL_ELESTIRMEN`, `LLM_MODEL_SOHBET` değişkenlerine koy |
| Gemini çıktı sınırı | 65.536 token. "Düşünme" (thinking) token'ları da bu bütçeden yiyor olabilir | Yazarda düşünme seviyesi orta, sohbette düşük olsun. Çıktı yarıda kesilirse algıla ve parça parça iste |
| Gemini örnekleme ayarları | `temperature/top_p/top_k` 21 Temmuz 2026'da kaldırıldı (changelog) | Gönderme. Bir istemci kütüphanesi varsayılan olarak gönderiyorsa kapat |
| Gemini'nin OpenAI-uyumlu ucu | Doğrulanmadı | Gemini'nin kendi REST API'sini (generateContent) kullan. Uç ve alan adlarını resmî dokümandan al |
| Gemini görsel girdi sınırları | Görsel boyutu ve adedi doğrulanmadı | Kontak sayfasını tek PNG olarak, makul boyutta (ör. uzun kenar ≤ 2048 px) gönder |
| Groq | 30 istek/dk, 1K istek/gün, **dakikada 8K token**, 200K token/gün | Sadece kısa sohbet. Film yazımına asla yönlendirme. Görsel desteği doğrulanmadı |
| OpenRouter `:free` | 20 istek/dk, 50 istek/gün | Acil yedek |
| Workers AI günlük kota | 10.000 neuron/gün, sıfırlanma 00:00 UTC. LLM ve görsel **aynı kotayı paylaşıyor** | LLM yedeğinde en sona koy |
| FLUX.1 schnell günlük adet | 1024² için ~57–173 görsel/gün ("adım ücreti" parça başı mı görsel başı mı belirsiz) | Gerçek neuron tüketimini ölç ve logla |
| FLUX.2 klein 4B | ~70–95 görsel/gün, referans görsel kabul ediyor. **Lisans ve referans girdi şeması doğrulanmadı** | Model sayfasından şema ve lisansı oku, bana özetle |
| Worker `waitUntil` | Cevaptan sonra en fazla 30 sn | Sohbet turu 25 sn'yi aşarsa kullanıcıya "uzun sürdü, Actions'a aldım" de ve işi oraya devret |
| `workflow_dispatch` girdi sınırı | 10 mu 25 mi, belirsiz | Az girdi kullan. Büyük içeriği repoya commit'le, girdi olarak sadece kimlik gönder |
| Telegram mesaj uzunluğu | 4.096 karakter (genel bilgi, doğrulanmadı) | Uzun mesajları böl |
| Telegram dosya sınırları | Bot en fazla 50 MB gönderir, en fazla 20 MB indirir | Final > 49 MB ise yeniden sıkıştır ya da Release linki gönder |
| SwiftShader / llvmpipe hızı | Ağır 3D sayfa ~24 sn. llvmpipe daha hızlı olabilir (Xvfb ister, `--disable-gpu` kullanılmaz) | `bench.yml` ile ölç |
| pmndrs postprocessing | Araştırmada okunan sürüm 6.39.6 | Repodaki three.js sürümüyle uyumunu kontrol et. Lisansını doğrula |
| three.js AgX ton eşleme | r160–r162 civarında geldiği sanılıyor | Repodaki sürümde var mı bak |
| ffmpeg "film görünümü" zinciri | Standart filtreler ama sözdizimi doğrulanmadı | Actions'ta küçük bir klip üzerinde dene |
| Depth Anything V2 Small CPU hızı | Ölçülmedi (~25M parametre, Apache-2.0, ONNX var) | Ölç ve logla |
| Quaternius animasyon adları | Doğrulanmadı | Dosyayı açıp klip adlarını manifeste yaz |
| BiRefNet / rembg lisansı | BiRefNet MIT olabilir, RMBG ticari değil, ikisi de doğrulanmadı | Lisansı doğrulamadan ekleme |

## 5. Genel çalışma biçimi

- **Fazlar sırayla.** Her fazın başında 5–10 maddelik Türkçe plan göster, "devam" bekle.
- **Her adım ayrı commit.** Commit mesajı Türkçe ve açıklayıcı olsun (ör. `faz1: llm.py sağlayıcı katmanı + 429 yedeği`). Büyük ve karışık commit atma.
- **Doğrulama Actions'ta.** Push et, ilgili workflow'u çalıştır, sonucu `gh run list` / `gh run view --log-failed` ile izle. `gh` yoksa bana Actions sekmesinde neye bakacağımı söyle. Kırmızı biten bir run'ı "bitti" sayma.
- **Her fazın sonunda:**
  1. Kabul kriterlerini tek tek ✅/❌ olarak listele, kanıt olarak run linki ya da Release linki ver.
  2. `docs/DEVAM-NOTU.md`'yi güncelle: ne bitti, ne açık, sıradaki adım.
  3. `docs/GELISIM-GUNLUGU.md`'ye tarihli bir giriş ekle: ne değişti, neden, doğrulanan sayılar.
  4. Bana **Telegram'da neyi nasıl test edeceğimi** 3–6 maddeyle, sade Türkçe yaz.
- **Gerekirse "Secrets" talimatı.** Bir anahtar gerekiyorsa adım adım ve sade yaz: hangi siteye gireceğim, hangi düğmeye basacağım, GitHub'da hangi isimle ekleyeceğim. Anahtarı **sohbete yapıştırmamamı** hatırlat.

### Geri alınamaz ya da riskli işlemler: önce bana sor

Şunları yapmadan önce **mutlaka sor** ve ne olacağını tek cümleyle açıkla:

- Dosya ya da klasör silmek, film klasörlerini taşımak, geçmişi yeniden yazmak (force push, rebase)
- `ciktilar` dalını veya Release'leri silmek/yeniden adlandırmak
- Worker'ı yeniden deploy etmek, webhook'u değiştirmek, D1 veritabanı oluşturmak/silmek
- Mevcut kural metinlerini değiştirmek (sona ekleme serbest, değiştirme ve silme için onay al)
- Yeni bir dış servis ya da hesap gerektiren her şey
- Altın kareleri (test referansları) güncellemek

## 6. Fazlar

### FAZ 0: Güvenlik ağı ve açık işler

**Amaç:** Bundan sonraki hiçbir değişiklik aracı sessizce bozamasın. Açık kalan işler kapansın.

**Oluştur:**
- `testler/ornekler/`: Mevcut 3 filmin (`iyi-uykular` Canvas, `isiga-dogru` Canvas/sulu boya, `fener-adasi` three.js) teslim dosyalarının kopyaları. Eski formattaki `.film.md` örneklerini de koy.
- `testler/altin/<film>/kare_XX.png`: Her filmden 4–6 sabit zamanlı "altın kare". Önce aynı filmi iki kez render edip belirlenimci (deterministic) olduğunu, yani iki render'ın aynı kareyi verdiğini doğrula. Değilse nedenini bul ve bana söyle.
- `testler/karsilastir.py`: SSIM (iki resmin benzerlik ölçüsü) ile kıyas. Eşiği iki render arasındaki gerçek farka göre kalibre et (başlangıç önerisi ≥ 0,98) ve logla.
- `testler/test_teslim.py`: `issue_al.py` fonksiyonlarının eski formattaki örnekleri doğru ayrıştırdığını test eder. `rapor.py` E-kodlarını da test eder.
- `.github/workflows/test.yml`: `scripts/`, `ortak/`, `kopru/`, `KURALLAR/`, `.github/` değişince ve elle (`workflow_dispatch`) çalışır. Örnek filmleri prova çözünürlüğünde render eder, altın karelerle kıyaslar, birim testleri koşar, `node --check kopru/worker.js` çalıştırır. Altın kareleri yenilemek için ayrı bir `altin_guncelle: true` girdisi olsun. Bunu **sadece ben onaylayınca** kullan.

**Açık işler (docs/DEVAM-NOTU.md):**
- Mini App v3'ü yayına al (kopru workflow'unu çalıştır, önce bana sor).
- 📋 Yapıştır'ın masaüstü Telegram'da neden çalışmadığını incele ve düzelt. Düzeltemiyorsan nedenini ve geçici çözümünü yaz.
- "🎬 Finali üret", `/paket`, `/durum` akışlarını Actions loglarından uçtan uca izleyerek doğrula. Hata varsa düzelt.
- 50 MB üstü final: `telegram.py` boyutu kontrol etsin. > 49 MB ise önce bitrate sınırıyla yeniden kodlasın, yine olmazsa Release linki göndersin.

**Kabul kriterleri:**
- `test.yml` mevcut kodla yeşil. Bir filmi bilerek bozan geçici bir dalda kırmızı (testin gerçekten yakaladığını göster, sonra dalı sil, silmeden önce sor).
- Mini App v3 canlı. Finali üret, /paket, /durum çalışıyor ya da kalan sorun net yazılmış.
- 50 MB kuralı kodda var.

**Bana söyle:** Telegram'da /prova, "🎬 Finali üret", /paket, /durum ve 📋 Yapıştır'ı (telefon ve masaüstü) nasıl deneyeceğimi.

---

### FAZ 1: Yönetmen botu (sohbetle film, ücretsiz LLM)

**Amaç:** Telegram'a düz yazıyla hikâye anlatayım, bot benimle senaryoyu olgunlaştırsın, "🎬 Çek" deyince film kendiliğinden yazılsın, render edilsin, düzeltilsin ve gelsin.

**Mimari (değiştirme, buna uy):**
```
Telegram → Worker (hemen 200 OK) → ctx.waitUntil: D1'den geçmiş → kısa LLM turu → cevap
"🎬 Çek" → Worker senaryo.md'yi filmler/<id>/ altına commit'ler → yaz.yml'yi workflow_dispatch ile tetikler
yaz.yml → yonetmen.py → llm.py (Gemini) → <id>.film.md (MEVCUT §20 FORMATI) → mevcut boru hattı
       → hata/eleştiri varsa yama turu (en çok 3) → Telegram'a ilerleme mesajları + video
```
Uzun film yazımı **asla Worker'da** yapılmaz. Worker sadece kısa sohbet, durum tutma ve tetikleme yapar.

**Oluştur / değiştir:**

1. `CLAUDE.md`: LLM kuralını §3.3'teki metinle güncelle.

2. `scripts/llm.py`: sağlayıcı soyutlaması.
   - Sağlayıcılar: `gemini` (birincil), `groq`, `openrouter`, `workers_ai`. Ortak arayüz: `cevap = sor(gorev, mesajlar, resimler=None, json_sema=None)`. `gorev` değerleri: `sohbet`, `yazar`, `yama`, `elestirmen`.
   - **Yönlendirme:** `yazar` ve `yama` görevleri sadece büyük çıktı (≥ 32K token) ve yeterli dakika başı token kotası olan sağlayıcılara gider. Pratikte bu Gemini demek, Workers AI en son çare. `sohbet` görevi için sıra: Gemini hafif model → Groq → OpenRouter. `elestirmen` görevi için görsel girdi destekleyen model (Gemini).
   - **429/5xx:** `Retry-After` başlığına uy. Üstel bekleme (ör. 2, 4, 8 sn, en çok 3 deneme), sonra aynı sağlayıcıda sıradaki model, sonra sıradaki sağlayıcı. Her geçişi logla (anahtar yok).
   - **Bütçe sayacı:** Günlük istek ve token sayımı. Sağlayıcı ve model başına sınırlar ayardan okunur (`LLM_GUNLUK_LIMIT_*`). Sınıra gelince "bugünlük kota doldu, yarın devam" durumuna geç. Sayaç Worker ile ortak olsun diye D1'de tutulsun (Cloudflare D1 REST API ile). Olmazsa `ciktilar` dalında bir JSON dosyasında.
   - **Gemini isteklerine** `temperature/top_p/top_k` koyma. Düşünme seviyesi ayardan gelsin: yazar = orta, sohbet = düşük.
   - **Komut satırı:** `python scripts/llm.py --listele` her sağlayıcının erişilebilir modellerini listeler (Actions'ta çalıştır, çıktıyı bana göster). `--dene` ise her sağlayıcıya tek satırlık bir test isteği atar.
   - Model adları: `LLM_MODEL_YAZAR`, `LLM_MODEL_YAZAR_YEDEK`, `LLM_MODEL_SOHBET`, `LLM_MODEL_ELESTIRMEN` (repo variables).
   - Bağımlılık az olsun. Mümkünse saf `urllib`/`requests` kullan. SDK gerekiyorsa Actions'ta kur, yerelde kurma.
   - Kontrol mesajları (niyet, sahne listesi, eleştiri, yama planı) **JSON şemalı** çıktıyla istenir. HTML/JS kodu ise JSON içinde değil, **çitli kod bloğu** olarak istenir (30K token'lık kaçışlı JSON kırılgan).

3. `scripts/yonetmen.py`: Actions içindeki orkestra şefi.
   - Girdi: `film_id`, `sohbet_id`, `mod` (`yeni` / `duzelt`). `filmler/<id>/senaryo.md`'yi ve sohbet özetini okur.
   - **Yazım:** Kural dosyalarını, PROJE-TALIMATI'nın teslim bölümünü ve senaryoyu Gemini'ye verir. Çıktı **mevcut §20 formatında** bir `<id>.film.md` olur. Commit'lemeden önce `issue_al.py`'nin ayrıştırıcısıyla doğrular. Ayrıştırılamıyorsa format hatasını geri besleyerek bir tekrar dener.
   - **Render:** Mevcut boru hattını (`issue_al` → `uret.sh` prova → `rapor.py`) **değiştirmeden** çağırır. `film.yml`'deki adımları yeniden kullanılabilir bir workflow'a (`workflow_call`) ya da betiğe taşıyacaksan `film.yml`'nin davranışı birebir aynı kalmalı.
   - **Yama döngüsü (en çok `YAMA_TUR_MAX=3`):** HATA RAPORU + kontak sayfası PNG'si + ilgili dosya bölümleri Gemini'ye gider. Cevap tüm dosya değil, **ARA/DEĞİŞTİR blokları** olarak istenir (formatı sen tanımla ve dokümante et). Uygula, yeniden render et. Uygulanamayan blok olursa o turu hata say.
   - Her aşamada Telegram'a kısa ilerleme mesajı: "✍️ yazıyorum", "🎞️ prova render", "🔧 1. düzeltme turu: E07", "✅ hazır". 3 turda düzelmezse son raporu ve "eski yoldan (ChatGPT) devam edebilirsin" notunu gönder.
   - Her LLM çağrısının istek/token sayısını rapora "LLM kullanımı" satırı olarak ekle.

4. `.github/workflows/yaz.yml`
   - `workflow_dispatch` girdileri: `film_id`, `sohbet_id`, `mod`. Az girdi, büyük içerik repoda.
   - `concurrency: yaz-<film_id>` olsun, `timeout-minutes` makul olsun (ör. 90).
   - Secret'lar: `GEMINI_API_KEY`, opsiyonel `GROQ_API_KEY`, `OPENROUTER_API_KEY`, mevcut Telegram ve GitHub secret'ları. Hepsini maskele.

5. `kopru/worker.js`: sohbet modu.
   - **Mevcut davranış aynen kalır:** belge kabulü, `/prova /final /paket /durum`, Mini App, `incele`.
   - Komut olmayan **düz metin mesajı** → yönetmen sohbeti. Yeni komutlar:
     - `/yeni`: yeni film sohbeti
     - `/senaryo`: mevcut taslağı göster
     - `/cek`: onayla ve yaz.yml'yi tetikle
     - `/iptal`
     - `/kota`: bugünkü kullanım
     - `/yardim`
   - Satır içi butonlar: "✅ Senaryo tamam → 🎬 Çek", "✏️ Değiştir".
   - Telegram'a **hemen 200** dön, LLM işini `ctx.waitUntil` içinde yap. `update_id`'yi D1'de tutarak aynı mesajı iki kez işleme.
   - Sohbet turunda 45 KB'lık kuralın tamamını değil, aşağıdaki `SENARYO-OZET.md`'yi gönder.
   - Senaryo onaylanınca son halini `filmler/<id>/senaryo.md` olarak commit'le (mevcut commit fonksiyonunu kullan), sonra `yaz.yml`'yi tetikle.
   - **İzinli kullanıcılar:** `IZINLI_KULLANICILAR` (virgülle ayrılmış Telegram kullanıcı ID'leri, varsayılan sadece sahip). Listede olmayana kibar bir ret mesajı gönder ve LLM çağırma.
   - Mesajlar 4.096 karakteri aşarsa böl. Saniyede 1 mesaj sınırına uy.

6. `kopru/wrangler.toml` + `kopru/kur.py` (ya da kopru workflow'u)
   - D1 bağlaması `DB`. Veritabanı yoksa oluştur (**önce bana sor**). Göç dosyası: `kopru/semalar/0001_sohbet.sql`:
     - `sohbetler(chat_id, film_id, durum, guncelleme)`
     - `mesajlar(id, chat_id, film_id, rol, metin, zaman)`
     - `guncellemeler(update_id PRIMARY KEY, zaman)`
     - `butce(gun, saglayici, model, istek, token)`
   - Worker secret'ları: `GEMINI_API_KEY`, `GROQ_API_KEY` (opsiyonel), `IZINLI_KULLANICILAR`. GitHub secret'larından kur.py ile aktar.
   - Mevcut Cloudflare token'ının D1 izni olup olmadığını kontrol et. Yoksa bana hangi izinle yeni token oluşturacağımı adım adım yaz.

7. `KURALLAR/SENARYO-OZET.md` (yeni): Sohbet için kısa özet. Kural ID'lerine atıf yapar (S… numaraları aynen). Orijinal kural dosyası değişmez.

8. Dokümantasyon: `PROJE-TALIMATI.md`'ye "Yedek yol: ChatGPT" notu ekle. `docs/DEVAM-NOTU.md`'ye yeni akışı ve yeni komutları yaz.

**Kabul kriterleri:**
- Telegram'da düz mesajla bir hikâye konuşup `/cek` dediğimde, ChatGPT'ye hiç dokunmadan prova videosu geliyor (run linki).
- Bilerek hatalı bir senaryo/kod durumunda yama döngüsü en çok 3 turda düzeltiyor ya da anlaşılır bir rapor veriyor.
- Eski `.film.md` belge yolu hâlâ çalışıyor. `test.yml` yeşil.
- 429 durumunda yedeğe geçiş, sahte cevaplarla (mock) birim testte kanıtlanmış.
- Hiçbir logda anahtar yok (log'da `GEMINI`, `AIza` vb. aramasını yap ve sonucu göster).
- `llm.py --listele` çıktısı ve seçilen varsayılan modeller DEVAM-NOTU'nda yazılı.

**Benim yapmam gerekenler (bana sade Türkçe anlat):**
1. aistudio.google.com → "Get API key" → anahtar oluştur. **Fatura hesabı bağlama.**
2. GitHub → repo → Settings → Secrets and variables → Actions → "New repository secret" → `GEMINI_API_KEY`. İstersen `GROQ_API_KEY` de ekle.
3. aistudio.google.com/rate-limit'teki günlük limitleri sana yazmak.
4. Gerekirse D1 izinli Cloudflare token'ı.

**Bana söyle:** Telegram'da `/yeni` → hikâyeyi yaz → bot sorularına cevap ver → "🎬 Çek" → ilerleme mesajlarını izle → `/kota` → eski yolla bir `.film.md` gönder (hâlâ çalışıyor mu?).

---

### FAZ 2: Sinema bitişi + ortak kütüphane + sahne listesi

**Amaç:** Görüntü kalitesinde gözle görülür bir sıçrama, LLM'in daha az kod yazması, daha az hata.

**2a. ffmpeg "sinema bitişi"**
- `scripts/lut_uret.py`: 33³'lük `.cube` dosyalarını **kendimiz** üretiriz (lisans derdi yok): `sicak-gun-batimi`, `soguk-gece`, `teal-turuncu`, `solgun-ani`, `notr`. Çıktılar `ortak/lut/` altına.
- `scripts/bitis.sh`: Profil başına filtre zinciri:
  - Ölçekleme (lanczos)
  - `lut3d`
  - Işıma/halation (bulanık kopya + "screen" karışımı, isteğe bağlı kırmızı ton)
  - Vinyet
  - Zamansal gren
  - İsteğe bağlı 2.39:1 bant (1920 genişlikte ~138 px)
  - `deband`
  - Uygun piksel formatı

  Profiller: `yok` (varsayılan), `hafif`, `sinema`, `sinema-genis`. Filtre sözdizimini ffmpeg dokümanından doğrula, kısa bir klipte test et, süreyi logla.
- `uret.sh`: `bitis` profili film meta verisinden okunur, yoksa `yok`. Final'de uygulanır, prova'da isteğe bağlı (`--bitis-prova`). **Eski filmler değişmez, altın kareler aynı kalır.**
- Opsiyonel `hareket_bulaniklik: true`: alt kare render (4×) + harmanlama. Önce Canvas filmlerde dene, render süresini rapora yaz.

**2b. `ortak/` kütüphanesi** (her modülün başında kısa Türkçe kullanım notu olsun)
- `ortak/kamera.js`:
  - Lens tablosu (mm → three.js dikey FOV, 16:9, `filmGauge=36`): 18→58,7°, 24→45,8°, 35→32,3°, 50→22,9°, 85→13,6°, 135→8,6° (bu değerler hesaplandı, `setFocalLength` ile doğrula).
  - Plan boyları: ECU, CU, MS, WS, EWS (özne yüksekliğine göre mesafe).
  - Hareketler: dolly, pan, tilt, orbit, el kamerası (0,5–2 Hz, ±0,3° gürültü), odak kayması. Hepsi yumuşak başlayıp biter (ease-in-out).
  - 180° kuralı kontrolü.
  - Canvas için 2D sanal kamera (x, y, zoom, açı).
  - Varsayılanlar: geniş/orta plan 35 mm, orta 50 mm, yakın 85 mm. Her çekim en az 2–3 sn.
- `ortak/isik.js`: Ön ayarlar `gun_batimi`, `ic_mekan_lamba`, `gece_ay`, `sabah_pencere`. Her birinde renk sıcaklığı, şiddet, sis rengi ve LUT önerisi. Üç nokta ışık yardımcısı. "Motive ışık" kuralı (ışık sahnedeki bir kaynaktan gelir).
- `ortak/hareket.js`: Yumuşatma fonksiyonları, yol takibi, nefes/sallanma, belirlenimci saat (`performance.now()` YOK).
- `ortak/sinema2d.js`:
  - Önceden bulanıklaştırılmış katman önbelleği (1/2/4/8 px + aralarında geçiş, ya da 1/4 boyut hilesi)
  - Temas gölgesi (basık elips, "multiply", yüksekliğe göre küçülür)
  - Işık havuzu ve hüzme ("screen"/"lighter")
  - Atmosfer perspektifi
  - Bloom katmanı
- `ortak/sinema3d.js`:
  - Renderer ayarı (`antialias:false`, `stencil:false`, `depth:false`, `outputColorSpace=SRGB`, `toneMapping=NoToneMapping`)
  - `EffectComposer({frameBufferType: HalfFloatType})`
  - Tek `EffectPass`: DoF + Bloom (mipmapBlur) + Vinyet + ToneMapping (AgX). Gren ve LUT ffmpeg'de.
  - `FogExp2`, 1k HDRI → PMREM (bir kez), tek gölgeli yön ışığı (2048), karakter altına blob temas gölgesi
  - Tek renderer ve composer tüm kareler boyunca yeniden kullanılır
  - 1280×720 iç çözünürlük + ffmpeg ile büyütme seçeneği
- `ortak/vendor/`: three.js ve postprocessing'in sabitlenmiş sürümleri (lisans dosyalarıyla). Render internetsiz ve belirlenimci olmalı.
- **Tek dosya kuralı:** Teslim edilen index.html tek dosya kalacaksa `scripts/birlestir.py` render öncesi `ortak/` betiklerini HTML'e gömsün. Alternatif yerel statik sunucu. Hangisini seçtiğini ve nedenini yaz.

**2c. `.film.json` sahne listesi (yeni teslim türü, eskisi de geçerli)**
- `testler/sema/film.schema.json`: film meta (`konsept`, `bitis`, `en_boy`, `sure`) + `sahneler[]` → `cekimler[]`. Her çekimde: `sure`, `plan`, `lens`, `hareket`, `isik`, `lut`, `ozne` (manifest ID), `eylemler` (`yuru`, `otur`, `bak`), `yazi`, `ses_notu`, `ozel_ciz` (opsiyonel küçük fonksiyon adı).
- `ortak/motor.js`: film.json'u çizen test edilmiş motor (Canvas ve three.js arka uçları). LLM sadece JSON + küçük `ozel_ciz(ctx, t, sahne)` fonksiyonları yazar.
- Motor seçimi: `film.json` varsa motor, yoksa eski index.html yolu.
- **Teslim formatı değiştiği için** KOD §20 + PROJE-TALIMATI + issue_al.py + worker.js `incele` birlikte güncellenir (kural 3.5). Şema hataları için yeni E-kodları sona eklenir (E23+), KOD §18 + dogrula.py + rapor.py birlikte güncellenir (kural 3.6).
- KOD-KURALLARI'na `ortak/` kullanım kuralları **sona eklenir** (yeni C… ID'leri). SENARYO-KURALLARI'na "çekim listesi" yazım kuralları sona eklenir.
- `yonetmen.py`: Yazar artık önce film.json'u, gerekirse küçük `ozel_ciz` kodlarını üretir. LLM'e 90 KB kuralın hepsini değil, şemayı ve o filme ilgili bölümleri gönder (ilgisiz doküman başarıyı düşürüyor).

**2d. Kalite ölçümü ve görsel eleştirmen**
- `scripts/olcum.py`:
  - **Ölü zaman:** Ardışık kare farkı eşiğin altında kalan süre. ffmpeg `freezedetect` filtresi kullanılabilir, varlığını doğrula.
  - **Kontrast/ortalama parlaklık.**
  - Sonuçlar rapora "uyarı" olarak eklenir. Engelleyici yapılacaksa yeni E-kodu kuralıyla.
- `yonetmen.py` eleştirmen adımı: Kontak sayfası PNG → Gemini → JSON kontrol listesi:
  - özne kadrajda mı
  - havada duran nesne
  - zemine gömülme
  - eğik ufuk
  - okunmayan yazı
  - ölü zaman
  - ışık kaynağı belli mi

  "Ciddi" bulgular yama döngüsüne girer (3 tur sınırı toplamda). Diğerleri raporda "Eleştirmen notları" olarak görünür.

**2e. Render performansı**
- `.github/workflows/bench.yml`: SwiftShader ve llvmpipe (Xvfb, `--disable-gpu` yok) karşılaştırması. Her biri için 30 kare, efekt kombinasyonları (efektsiz / DoF / Bloom / hepsi), 720p ve 1080p. Sonuçları tablo olarak GELISIM-GUNLUGU'na yaz. Hızlı olanı varsayılan yapmayı **bana sorarak** öner.

**Kabul kriterleri:**
- `fener-adasi`'nın `sinema3d` + `bitis: sinema` ile yeni bir sürümü: alan derinliği, sis, AgX ve renk düzenlemesi görünür. Render süresi rapora yazılmış.
- `iyi-uykular`'ın yeni sürümü: yatakta temas gölgesi, motive ışık, kamera hareketi, ölü zaman uyarısı yok.
- Yeni bir film Telegram sohbetiyle film.json yolundan üretilip yeşil render oluyor.
- Eski filmler ve eski teslim formatı değişmeden yeşil. Altın kareler aynı.
- bench.yml sonuç tablosu yazılmış.

**Bana söyle:** Hangi iki videoyu izleyip yanyana karşılaştıracağımı, `/yeni` ile bir "sinema" profilli film nasıl isteyeceğimi.

---

### FAZ 3: Sinematik mod (AI görsel + derinlik + parallax)

**Amaç:** Referans görsellerime yaklaşan "hareketli resimli film" kalitesi.

**Oluştur / değiştir:**
- **Yeni konsept ailesi `sinematik`:** SENARYO ve KOD kurallarına **sona eklenen** yeni ID'lerle. Stil kuralları:
  - Anlatıcılı, yavaş, atmosferik çekimler
  - Siluet, arkadan ya da uzak karakter
  - Ekranda diyalog ve dudak senkronu YOK
  - Küçük kamera hareketleri
  - Konsept metinlerini kendin yaz (lemo-opuscar metinlerini kopyalama).
- **film.json çekim türü `gorsel_cekim`:** `istem` (İngilizce görsel istemi), `stil_istemi` (film boyunca sabit), `karakter_ref` (kahraman görsel ID'si), `tohum` (seed), `kamera` (`dolly_in_kucuk`, `yana_kayma`, `odak_kaymasi`), `parcacik` (`toz`, `yagmur`, `kor`, `sis`), `isik`, `lut`.
- `scripts/gorsel.py`:
  - Cloudflare Workers AI REST'i **Actions'tan** çağırır. Secret'lar: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`.
  - Model adlarını API'den listele. Varsayılanlar:
    - arka planlar için FLUX.1 schnell
    - karakter tutarlılığı için referans görselli FLUX.2 klein 4B (şemayı ve lisansı doğrula, lisans ticari kullanıma uygun değilse bana söyle)
  - Önbellek: `hash(istem + model + tohum + ref)` → `filmler/<id>/varliklar/`. Aynı görseli asla tekrar üretme.
  - **Neuron sayacı:** Gerçek tüketimi logla. Günlük 10.000'e yaklaşınca dur ve Telegram'a "görsellerin X/Y'si hazır, kalanı yarın 03:00'ten (00:00 UTC) sonra" mesajı gönder. Sonra kaldığı yerden devam et (`/devam`).
  - Repo boyutu: Görselleri makul JPEG kalitesinde tut. Toplam boyutu raporla. Büyürse `ciktilar` dalına ya da Release'e taşımayı **bana sorarak** öner.
- `scripts/derinlik.py`: Depth Anything V2 Small ONNX + onnxruntime (CPU). Model Actions cache'iyle indirilir. Her görsel için **bir kez** 16-bit derinlik PNG'si üretir. Süreyi logla.
- (Opsiyonel) `scripts/kesit.py`: Karakteri arka plandan ayırma. Sadece lisansı doğrulanmış bir modelle (BiRefNet için MIT olduğunu doğrula). RMBG kullanma.
- `ortak/parallaks.js`:
  - three.js'te yoğun bölünmüş düzlem + `displacementMap` (ya da derinliğe göre UV kaydıran shader)
  - Küçük dolly/kayma (boşluk açılmasın diye kare boyunun birkaç yüzdesi)
  - Derinliğe göre odak bulanıklığı, sis, parçacıklar, ışık hüzmesi, hafif "nefes"
  - Çekimler arası geçiş
  - Karakter kesiti varsa ayrı katman
- `yonetmen.py`: Sinematik modda akış şöyle: çekim listesi → görsel istemleri → gorsel.py → derinlik.py → motor → bitiş. Eleştirmen görselleri de kontrol eder (bozuk el/yüz, tutarsız karakter) ve en çok 1 kez yeniden üretim ister.
- `ses.py`: Sinematik filmlerde anlatıcı + ortam sesi ağırlıklı karışım (mevcut edge-tts ve sentez SFX ile).

**Kabul kriterleri:**
- Telegram sohbetiyle üretilmiş, en az 8 çekimli, 30–45 sn'lik bir sinematik film (ör. `kabustan-sabaha` hikâyesiyle) yeşil render oluyor. En az 5 çekimde karakter tanınabilir şekilde aynı.
- Neuron kullanımı ve görsel sayısı raporda yazıyor. Kota dolunca "yarın devam" akışı test edilmiş.
- Diğer konseptler ve eski filmler etkilenmemiş (test.yml yeşil).

**Benim yapmam gerekenler:** Cloudflare panelinde Workers AI izinli bir API token oluşturmak, hesap kimliğiyle birlikte GitHub secret'larına eklemek (adım adım anlat). İsteğe bağlı olarak karakter için bir referans görsel vermek.

**Bana söyle:** `/yeni` → "sinematik" konseptini seç → hikâyeyi anlat → "🎬 Çek" → `/kota` ile neuron'u izle.

---

### FAZ 4: Opsiyonel genişlemeler (her birine ayrı ayrı onay al)

1. **Gerçek 3D karakterler:**
   - `ortak/varliklar/` altına Quaternius (CC0) karakterler.
   - `ortak/varliklar/manifest.json`: `{"id","dosya","klipler":[...],"adim_uzunlugu"}`. Klip adlarını dosyadan oku.
   - `ortak/karakter3d.js`: `AnimationMixer`, `crossFadeTo(…, 0.3)`, belirlenimci `mixer.update(dt)`, adım uzunluğuna göre kök hareketi (ayak kaymasın).
   - LLM sadece ID ve hareket adı seçer, yükleme kodu yazmaz. Mixamo dosyalarını açık repoya koyma.
2. **AI ses efekti:** Stable Audio Open Small, Actions'ta CPU'da. Erişim izne bağlı (benim HF'de onay vermem gerekiyor), Stability Topluluk Lisansı'nı oku ve bana özetle. Yağmur, rüzgâr, kapı gıcırtısı, zincir, hırıltı gibi 11 sn'lik ortam sesleri üretir. Önbellek kullanılır.
3. **Blender Cycles "premium" arka uç:** Önce 10 karelik bir kıyas (EEVEE ekran kartsız çalışmaz). Uygunsa sadece kısa kahraman çekimleri için, matrix ile paralel işlere bölünmüş olarak. Aynı film.json'dan beslenir.
4. **ZeroGPU bonus çekim:** HF Space'lerine `gradio_client` ile istek. Kota günde ~5 GPU-dk / ~3 çalıştırma ve güvenilmez. Başarısız olursa sessizce atlanır, film asla buna bağımlı olmaz.
5. **Elle klip klasörü:** `filmler/<id>/varliklar/elden/`. Telegram'a gönderilen ≤ 20 MB videoyu bot buraya commit'ler (`/klip <cekim_no>`). film.json'da `elden_klip` çekim türü olur. Kling/Hailuo/Luma'dan elle ürettiğim klipler için.

## 7. Secret ve değişken listesi (bana bu tabloyla anlat)

| Ad | Nerede | Zorunlu mu | Nereden alınır |
|---|---|---|---|
| `GEMINI_API_KEY` | GitHub Actions + Worker | Faz 1'den itibaren evet | aistudio.google.com → Get API key (fatura hesabı BAĞLAMA, yoksa ücretli katmana geçer) |
| `GROQ_API_KEY` | GitHub + Worker | Hayır | console.groq.com |
| `OPENROUTER_API_KEY` | GitHub | Hayır | openrouter.ai (para yükleme YOK) |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN` | GitHub | Faz 3 | Cloudflare paneli → API Tokens (Workers AI izni) |
| Cloudflare deploy token (D1 izni) | GitHub | Faz 1 (gerekirse) | Mevcut token'ın izinlerini kontrol et |
| `IZINLI_KULLANICILAR` | Worker | Faz 1 | Telegram kullanıcı ID'leri |
| `LLM_MODEL_*`, `LLM_GUNLUK_LIMIT_*`, `YAMA_TUR_MAX` | Repo variables | Evet (varsayılanla) | Sen `--listele` sonucuna göre önerirsin |

## 8. Her fazın sonunda bana göndereceğin mesajın kalıbı

```
FAZ N bitti ✅ (ya da ⚠️ kısmen)
Ne değişti (3–6 madde, sade Türkçe)
Kabul kriterleri: ✅/❌ + run/Release linkleri
Doğrulanan sayılar (ör. Gemini günlük limit, render süreleri, neuron/görsel)
Senin yapman gerekenler (varsa, adım adım)
Telegram'da şunu dene: (3–6 madde)
Sıradaki faz için önerim + "devam" diyince başlarım
```

Bir şey belirsizse tahmin etme, sor. Bir sayı doğrulanmadıysa "doğrulanmadı" de.
