# Fabrikayı sohbetle yönet, görüntüyü sinemaya taşı

**Kısa cevap:** Evet, olur. ChatGPT'ye kopyala-yapıştır yapmadan, sadece Telegram botuyla konuşarak film çıkarabilirsin, hem de 0 TL'ye. Bunun için ücretsiz **Google Gemini API** yeterli: kart istemiyor, Türkiye'de açık, tek seferde 65.536 token çıktı verebiliyor ([Google AI Studio](https://aistudio.google.com/docs/models/gemini-3.8-flash)). Bot sohbeti yürütür. Sen "çek" deyince filmi GitHub Actions'ta Gemini yazar, prova render eder, hata çıkarsa kendisi düzeltir (en fazla 3 tur) ve videoyu Telegram'a yollar. Görüntü tarafında üç şey yapıyoruz: her finalin üstünden geçen bir **"sinema bitişi"** katmanı (renk, ışıma, gren, vinyet), three.js filmlere gerçek lens, alan derinliği ve sis, bir de yeni bir **"sinematik mod"**. Sinematik modda ücretsiz Cloudflare kotasıyla FLUX görselleri üretip kodla kamera hareketi ve derinlik veriyoruz. Dürüst olayım: 0 TL'ye ve tam otomatik olarak gerçekçi oyunculuk, dudak senkronu ya da referans görsellerindeki gibi canlı bir **video** yapmak bugün mümkün değil. Ulaşabileceğimiz en iyi nokta **"hareketli resimli film / motion-comic"** kalitesi. Bu da senin karanlık, atmosferik, anlatıcılı referanslarına gayet uyuyor.

---

## Şu an ChatGPT, fabrikanın en zayıf halkası

Basitçe: Fabrikanın bulut kısmı (bot, Actions, render, rapor) sağlam. Zayıf olan, en baştaki "insan + ChatGPT" adımı. Kuralları ChatGPT'ye sen veriyorsun, çıkan dosyayı sen taşıyorsun, hata raporu gelince onu da sen geri yapıştırıyorsun. Kopyala-yapıştır yapan ara eleman sensin.

```
Sen ─► ChatGPT Free projesi (SENARYO-KURALLARI + KOD-KURALLARI ≈ 90 KB + PROJE-TALIMATI)
         │ senaryo.md + tek dosya index.html (400–900 satır, Canvas2D ya da three.js)
         ▼
   <film_id>.film.md ──(elle gönderiyorsun)──► @animasyon97_bot (Cloudflare Worker)
                                                  │ gelen/ klasörüne commit + Actions'ı tetikler
                                                  ▼
   film.yml: issue_al.py → uret.sh (fontlar → kontrol → doğrula → render → ses → birleştir → kontak sayfası)
             → yayinla.sh → rapor.py (E01–E22) → telegram.py (video + "🎬 Finali üret")
```

Son render'larda gördüklerim, işin "sunum/illüstrasyon" gibi durduğunu, sinema gibi durmadığını gösteriyor:

- **iyi-uykular** (pastel boya kitabı, 13,5 sn): Yatak havada duruyor gibi, altında temas gölgesi yok. Işık düz ve her yerde eşit, kamera hiç kıpırdamıyor. Son ~5 saniyenin kareleri neredeyse aynı (ölü zaman). Kâğıttaki not okunuyor, bu iyi.
- **isiga-dogru** (sulu boya kayık): Renk bantları düz. Kayığın duruşu kareden kareye zıplıyor. Lamba ancak sonda ortaya çıkıyor.
- **fener-adasi** (three.js low-poly): Fena değil ama ışık varsayılan ayarda. Alan derinliği (arka planın flu olması), sis/atmosfer ve renk düzenlemesi (grading) yok.

Teknik bir ipucu: three.js kamerasının varsayılan görüş açısı (`fov = 50`) 16:9'da yaklaşık **22 mm geniş açı lense** denk geliyor. "Düz CG" hissinin bir kısmı buradan geliyor. Sinemada geniş/orta planlar için 35 mm, yakın planlar için 85 mm daha doğal duruyor (araştırma notlarında hesaplandı; [three.js kamera dokümanı](https://threejs.org/docs/pages/PerspectiveCamera.html.md) `setFocalLength` ile lensi mm olarak ayarlamaya izin veriyor).

Açık işler de var (docs/DEVAM-NOTU.md): Mini App v3 yayına alınmadı, 📋 Yapıştır masaüstü Telegram'da çalışmadı, "Finali üret", /paket ve /durum hiç denenmedi, 50 MB'ı aşan video denenmedi, bot da tek kişilik.

---

## Ücretsiz API'ler: işi taşıyabilecek tek güçlü seçenek Gemini

### Kim gerçekten ücretsiz? (Aralık 2026)

| Sağlayıcı | Ücretsiz mi? | Limit (kaynaktaki haliyle) | Bizde ne işe yarar |
|---|---|---|---|
| **Google Gemini API** (AI Studio) | **Evet, kart yok** | 1M token bağlam, 65.536 token çıktı. Günlük istek sayısı **resmî olarak yayınlanmıyor**, kaynaklar 20 ile 1.500/gün arasında çelişiyor | **Ana yazar** (filmi yazar), **görsel eleştirmen** (kontak sayfasına bakar), sohbet (hafif modelle) |
| Groq | Evet, kart yok | 30 istek/dk, 1K istek/gün, **dakikada 8K token**, günde 200K token | Sadece kısa sohbet yedeği |
| OpenRouter `:free` | Evet | 20 istek/dk, **50 istek/gün** (10 $ yükleyince 1.000 oluyor, o da ücretli) | Acil durum yedeği |
| Cloudflare Workers AI | Evet | Günde 10.000 "neuron" (Cloudflare'in kullanım birimi): ≈3 tam film yazımı **ya da** onlarca FLUX görseli | **Görsel üretimi** (sinematik mod) |
| GitHub Models | **Kapandı** (30 Temmuz 2026) | | |
| Cerebras | Artık değil (5 $ deneme kredisi, kart istiyor) | | |
| Mistral | Büyük ihtimalle değil (kaynaklar çelişiyor) | | |
| Together, DeepSeek | Hayır, kart istiyor | | |
| Hugging Face Inference | Ücretsiz hesaba **aylık kredi yok** | | |
| Gemini görsel modelleri / Veo video | **API'de ücretsiz katman yok** | | |

Kaynaklar: Gemini'nin ücretsiz katmanında kart ve fatura hesabı gerekmiyor. Limit aşılınca 429 hatası dönüyor, para kesilmiyor ([agentdeals](https://agentdeals.dev/vendor/google-gemini-api); [klymentiev](https://klymentiev.com/blog/gemini-api-free-tier)). Groq'un limitleri ([Groq](https://console.groq.com/docs/rate-limits)), OpenRouter'ınki ([OpenRouter](https://openrouter.ai/docs/api/reference/limits)) ve Workers AI'ın günlük 10.000 neuron'u ([Cloudflare](https://developers.cloudflare.com/workers-ai/platform/pricing/)) kendi sayfalarında yazıyor. GitHub Models'in kapanışı ([GitHub](https://github.blog/changelog/2026-07-01-github-models-is-being-fully-retired-on-july-30-2026)), Cerebras, Mistral, Together ve DeepSeek'in durumu ([plugsky](https://plugsky.com/free-llm-api)), HF'nin ücretsiz krediyi kaldırması ([Hugging Face](https://huggingface.co/docs/inference-providers/pricing)) ve Gemini görsel/Veo'da ücretsiz katman olmaması ([Gemini fiyatlandırma](https://ai.google.dev/gemini-api/docs/pricing)) da ilgili kaynaklarda.

### Neden Gemini, neden Groq değil?

Basitçe: Bir film yazdırmak bir yazara kalın bir kural kitabı verip ondan uzun bir metin istemek gibi. İki kural dosyası tek başına ~22–30 bin token ediyor. 900 satırlık bir index.html de ~25–35 bin token çıktı demek (bu bir tahmin). **Groq dakikada sadece 8 bin token kabul ediyor**, yani kural kitabı bile kapıdan geçmiyor. Groq'u yalnızca kısa sohbet turlarında kullanabiliriz.

Ücretsiz modeller arasında kod yazmada açık ara önde olan **Gemini 4 Hydrogen**. Tek dosyalık oyun/canvas sayfalarını ölçen Arena WebDev "Gaming" sıralamasında **14. sırada (1.788 puan)**. Ücretsiz rakipler çok geride: Gemini 3 Flash 99., GLM-4.7 ise 107. sırada ([Arena](https://arena.ai/leaderboard/code/webdev/gaming)). Hydrogen 12 Kasım 2026'da çıktı ve ücretsiz katmanda var ([systemdesign.academy](https://www.systemdesign.academy/explained/gemini-4-hydrogen)). Yedek olarak **Gemini 3.8 Flash** var: 1M bağlam, 65.536 çıktı, resim ve video girdisi kabul ediyor, yapılandırılmış (JSON) çıktı verebiliyor ([AI Studio](https://aistudio.google.com/docs/models/gemini-3.8-flash)). Resim de okuyabildiği için kontak sayfasına "eleştirmen gözüyle" bakmak için de ideal.

### Önerilen yapı: "Yönetmen botu"

```
Sen (Telegram'a düz yazı yazarsın: "korkulu rüyadan uyanan bir kız, sabah ışığı…")
   ▼
Worker  ── hemen "tamam" der (Telegram tekrar göndermesin diye)
   │      D1 veritabanı: sohbet geçmişi, mesaj numarası, günlük kota sayacı
   │      kısa tur: Gemini Flash-Lite (yedek: Groq)  →  cevap Telegram'a
   ▼
[✅ Senaryo tamam → 🎬 Çek] butonu
   │      Worker senaryo.md'yi repoya commit'ler + yaz.yml'yi tetikler
   ▼
GitHub Actions: yaz.yml  (iş başına 6 saat süre var)
   llm.py → Gemini Hydrogen / 3.8 Flash → <film>.film.md (ESKİSİYLE AYNI FORMAT)
   → mevcut boru hattı (issue_al → uret → rapor)
   → hata var mı? ── evet ─► HATA RAPORU + kontak sayfası resmi → Gemini → yama → tekrar (en çok 3 tur)
   → Telegram: video + rapor + "🎬 Finali üret"
```

Neden böyle bölüyoruz? Cloudflare Worker cevabı gönderdikten sonra `waitUntil` ile en fazla **30 saniye** daha çalışabiliyor ([Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/)). Bu kısa sohbet turuna yeter ama dakikalar süren film yazımına yetmez. GitHub Actions'ta ise bir iş **6 saat** çalışabiliyor ([GitHub](https://docs.github.com/en/actions/reference/limits)). Sohbet geçmişi KV'de değil **D1**'de tutulmalı. KV'nin ücretsiz planı günde sadece **1.000 yazma** veriyor, bu da ~500 mesajlaşma demek. D1 ise günde **100.000 satır** yazmaya izin veriyor ([Cloudflare pricing](https://developers.cloudflare.com/workers/platform/pricing/)).

Bu yapının en önemli özelliği şu: Gemini, ChatGPT'nin bugün ürettiği **aynı `.film.md` dosyasını** üretiyor ve dosya **aynı boru hattına** giriyor. Render, ses, rapor, Telegram hiçbir şey değişmiyor. Eski ChatGPT yolu da yedek olarak açık kalıyor. "Aracı bozmadan" sözünün teknik karşılığı bu.

Otomatik düzeltme döngüsü boşuna değil. Manim ile video kodu yazan ajanlarda başarı, hiç tekrar denemeden **~%0–7** iken hata mesajıyla 5 tekrar denemeyle **~%91–96**'ya çıkmış. Hataların çoğu "olmayan fonksiyon uydurma" türündenmiş ([TheoremExplainAgent](https://arxiv.org/html/2502.19400v2)). Planlayıcı + kodlayıcı + görsel eleştirmen üçlüsü de doğrudan kod yazdırmaya göre **%40 iyileşme** getirmiş ([Code2Video](https://arxiv.org/abs/2510.01174)).

### Riskler ve önlemleri

- **Günlük kota belirsiz.** Google ücretsiz limitleri merkezi bir tabloda yayınlamıyor, her proje için konsolda gösteriyor. Günlük sayaç gece yarısı (Pasifik saati) sıfırlanıyor ve kota anahtar başına değil **proje başına** sayılıyor ([Gemini rate limits](https://aistudio.google.com/docs/rate-limits)). Karamsar kaynak "3.x Flash için günde ~20 istek" diyor. O doğruysa günde ~1 film artı düzeltme turları demek. **Önlem:** Düzeltme turlarında dosyanın tamamını değil sadece değişen parçaları (yama) iste. Kontak sayfasını tek resim olarak gönder. Bir günlük bütçe sayacı tut. 429 gelince bekle, sonra yedek modele geç.
- **Model adları sık değişiyor.** 2.0 Flash Haziran'da, 2.5 ailesi Aralık'ta kapandı. Ayrıca `temperature/top_p/top_k` ayarları Temmuz 2026'da kaldırıldı ([Gemini changelog](https://aistudio.google.com/docs/changelog)). **Önlem:** Model adını koda gömme, ayardan oku ve API'ye "hangi modeller var" diye sor.
- **Gizlilik.** Ücretsiz katmanda gönderdiğin metin Google ürünlerini geliştirmek için kullanılabilir ve insanlar okuyabilir ([Gemini fiyatlandırma](https://ai.google.dev/gemini-api/docs/pricing)). Repo zaten açık olduğu için sorun değil, ama **token ve anahtarlar asla isteme (prompt'a) girmemeli.**
- **Faturalandırmayı bağlama.** Fatura hesabı bağlanırsa proje ücretli katmana geçer ([agentdeals](https://agentdeals.dev/vendor/google-gemini-api)). Ayrıca kotayı katlamak için birden fazla Google projesi açmak kullanım şartlarına takılabilir (doğrulanmadı, risk olarak not edildi).
- **Telegram sınırları.** Bot en fazla **50 MB** dosya gönderebiliyor, kullanıcıdan da en fazla **20 MB** dosya indirebiliyor ([Telegram FAQ](https://core.telegram.org/bots/faq)). Final 50 MB'ı geçerse ya sıkıştırılmalı ya da Release linki gönderilmeli.

---

## Sinematik görüntü: kod tarafında çok yol var, AI video ise henüz yok

Basitçe: "Sinematik" görüntüyü ışık, lens, derinlik, atmosfer, renk ve hareket yapıyor. Bunların çoğunu kod zaten yapabiliyor, sadece henüz kimse kodlamamış. Altı kalem var, kolaydan zora sıralı.

### (a) "Sinema bitişi": her finale ffmpeg ile renk ve doku

**Ne kazanırız:** Bütün filmler (Canvas da, three.js de) tek hamlede "çekilmiş" gibi görünür. Renk düzenlemesi için LUT (hazır renk tablosu), parlak yerlerde hafif ışıma (halation/glow), film greni ve kenar kararması (vinyet) eklenir. İstenirse 2.39:1 siyah bantlar da konur. **Zorluk:** Düşük. **Maliyet:** 0, CPU'da çalışıyor.

LUT uygulamak ffmpeg'de tek satırlık iş (`lut3d=dosya.cube`) ([Jeff Geerling](https://www.jeffgeerling.com/blog/2026/apply-lut-color-grade-with-ffmpeg/)). Tek başına film görüntüsü vermez, gren ve halation da gerekiyor ([Frame.io](https://blog.frame.io/2023/05/29/35mm-film-look-lut/)). Lisans derdine girmemek için LUT'ları kendimiz Python ile üretiyoruz (sıcak gün batımı, soğuk gece, solgun anı gibi). Gren, vinyet ve siyah bantları WebGL'den ffmpeg'e taşımak render'ı da hafifletiyor. 1920 genişlikte 2.39:1 oranı için alt ve üste ~138 px bant gerekiyor. Hareket bulanıklığı için en temiz yol, her kareyi 4 alt kare olarak çizip harmanlamak. Bu render süresini 4 katına çıkarıyor, o yüzden sadece final için ve isteğe bağlı olmalı. Notlardaki ffmpeg zinciri standart filtrelerden kuruldu ama sözdizimi kaynakla doğrulanmadı, Claude Code test etmeli. **Önemli:** Eski filmler bozulmasın diye varsayılan ayar "yok" olmalı. Yeni filmler profili kendisi seçer (`yok / hafif / sinema / sinema-genis`).

### (b) three.js: gerçek lens, alan derinliği, sis, HDR ışık

**Ne kazanırız:** fener-adasi tipindeki 3D filmlerde en büyük sıçrama burada: flu arka plan, ışık hüzmesi, sis, yumuşak ama doğru ton eşleme. **Zorluk:** Orta. **Maliyet:** 0, ama render süresi uzar.

pmndrs `postprocessing` kütüphanesinin `EffectPass`'i bloom, alan derinliği, vinyet, gren, LUT ve ton eşleme gibi efektleri **tek geçişte birleştiriyor** ([postprocessing](https://cdn.jsdelivr.net/npm/postprocessing@6.39.6/README.md)). Ekran kartı olmayan render'da her geçiş pahalı olduğu için bu kritik. Aynı kaynak, karanlık sahnelerde bantlanma olmasın diye `HalfFloatType` tamponu öneriyor. Ton eşlemede **AgX** nötr ve sonradan renk düzenlemeye uygun. ACES ise renkleri kaydırıyor: turuncu sarıya, su camgöbeğine kayıyor ([three.js forum](https://discourse.threejs.org/t/tone-mapping-overview/75204)). Kamera mm cinsinden ayarlanmalı: geniş/orta planda 35 mm, yakın planda 85 mm. Bir de `FogExp2` sisi (neredeyse bedava), küçük bir Poly Haven HDRI ile ortam ışığı, tek gölgeli yön ışığı ve karakter altında yumuşak "temas gölgesi" eklenmeli.

Gerçekçi beklenti: Ekran kartı olmayan sunucuda ağır bir 3D sayfa ~24 saniye sürebiliyor, 2D sayfa 2–3 saniye ([Microlink](https://microlink.io/blog/webgl-without-a-gpu)). Bir video render aracı WebGL bağlamını her sahnede yeniden kurmayı bırakınca toplam süreyi **~10 dakikadan ~3 dakikaya** indirmiş ([dev.to](https://dev.to/ilovevideoeditor/how-we-cut-our-browser-video-renderers-frame-time-by-80-3db1)). Yani render tek bir "renderer" ile yapılmalı, 1280×720'de çizilip ffmpeg ile 1080p'ye büyütülmeli. Bir de şu denenmeli: Microlink'e göre Mesa **llvmpipe**, SwiftShader'dan hızlı olabilir ama Xvfb (sanal ekran) istiyor. `--disable-gpu` bayrağı ise SwiftShader'a geri zorluyor. Efekt başına milisaniye ölçümü hiçbir kaynakta yok, repoda kıyas testi yapılmalı.

### (c) Canvas2D: havada duran yatağı yere indirmek

**Ne kazanırız:** iyi-uykular ve isiga-dogru gibi 2D filmlerde derinlik ve "ışık bir yerden geliyor" hissi. **Zorluk:** Düşük-orta. **Maliyet:** 0.

En ucuz ve etkili numara **temas gölgesi**: Her nesnenin altına basık, yumuşak bir elips koyuyorsun ("multiply" modunda), nesne yükseldikçe küçülüp soluyor. Havada durma hissini tek başına bu çözüyor. Işık havuzları radyal gradyanla, ışık hüzmeleri "screen/lighter" moduyla, uzak katmanlar da sis rengine çekilerek yapılıyor (atmosfer perspektifi). Bulanıklık konusunda dikkat: Google'ın Chrome ekibi "bulanıklığı canlandırmak çok yavaş, bir seçenek değil" diyor ve şunu öneriyor: katmanı önceden 1, 2, 4, 8 px bulanıklıkla bir kere hazırla, sonra aralarında yumuşak geçiş yap ([Chrome Developers](https://developer.chrome.com/blog/animated-blur.md.txt)). Önbelleğe alınmış bir katmanı tekrar çizmek katman başına ~1–3 ms. Katmanı baştan çizmek ise 16–300 ms ([dev.to](https://dev.to/ilovevideoeditor/how-we-cut-our-browser-video-renderers-frame-time-by-80-3db1)). Canvas için de sanal bir kamera (kaydırma, yakınlaşma, yumuşak başlayıp biten hareketler) eklenmeli. Böylece "kamera hiç kıpırdamıyor" ve "son 5 saniye donuk" sorunları kurallarla değil kodla çözülür.

### (d) "Sinematik mod": AI görsel + derinlik haritası + kodla kamera

**Ne kazanırız:** Referans görsellerine en çok yaklaştıran yol bu. Boyalı ya da gerçekçi AI kareler, kodla hareket ettiriliyor: hafif ileri kayan kamera, ön plan ve arka planın farklı hızda kayması (parallax), odak kayması, toz/yağmur parçacıkları, ışık. **Zorluk:** Orta-yüksek. **Maliyet:** 0, günlük kotayla.

Programla ve ücretsiz olarak görsel üretmenin belgelenmiş tek sağlam yolu **Cloudflare Workers AI**. Günde 10.000 neuron veriyor. FLUX.1 [schnell] 1024×1024'te günde kabaca **57–173 görsel** demek. Aradaki fark, Cloudflare'in "adım başı" ücretinin görsel başına mı yoksa parça başına mı sayıldığının belirsiz olmasından geliyor. FLUX.2 [klein] 4B ile günde ~70–95 görsel çıkar. Bu model **referans görsel kabul ediyor** (fiyat tablosunda "girdi görseli" kalemi var), yani aynı karakteri farklı sahnelerde tutarlı çizdirmek mümkün ([Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)). FLUX.1 schnell Apache-2.0 lisanslı, ticari kullanım serbest ([HF](https://huggingface.co/black-forest-labs/FLUX.1-schnell)). FLUX.2 klein'in lisansı doğrulanmadı, para kazanacağın videolarda kullanmadan önce kontrol edilmeli.

Derinlik haritası için **Depth Anything V2 Small**: ~25M parametreli, Apache-2.0, ONNX sürümü hazır ([HF](https://huggingface.co/inference4j/depth-anything-v2-small)). Her görsel için **bir kez** çalışıyor, 5–10 saniyelik bir çekimin tamamını bununla sürebilirsin. Cloudflare'de derinlik modeli yok, bu adım Actions'ta CPU üzerinde çalışacak. Parallax'ı mevcut three.js render'ı yapabilir: derinliğe göre bükülen bir düzlem. Kamera hareketlerini küçük tutarsan arkada açılan boşlukları doldurmaya gerek kalmaz. Hazır bir araç olarak DepthFlow var ama AGPL lisanslı ve ekran kartı odaklı ([DepthFlow](https://github.com/BrokenSource/DepthFlow)). Kendi küçük versiyonumuzu yazmak daha mantıklı.

Karakter tutarlılığı için iki yol var. Birincisi: bir "kahraman" karakter görseli üret, sonraki çekimleri klein 4B ile o görseli referans vererek üret. İkincisi, daha garantilisi: karakteri arka planından ayrı üretip kes ve aynı kesik karakteri farklı arka planlara kodla yerleştir. Bir de stil hilesi var: Karakteri küçük, arkadan ışıklı, siluet ya da kapüşonlu göstermek tutarsızlıkları gizliyor. Senin kapüşonlu figür ve kapıdaki kurt referansların tam bu tarza uyuyor.

**Dikkat:** Workers AI kotası görsel ve LLM için ortak. LLM yedeği olarak Workers AI'ı kullanırsan görsel bütçeni yer. Bu yüzden LLM yedeğinde en sona konmalı ya da hiç kullanılmamalı.

### (e) Gerçek yürüyen/oturan 3D karakterler (CC0)

**Ne kazanırız:** 3D filmlerde karakterler zıplamadan yürür, oturur, nefes alır. **Zorluk:** Orta. **Maliyet:** 0.

**Quaternius** ve **Kenney** modelleri CC0, yani ticari kullanım dahil serbest. Poly Haven ve ambientCG de CC0 ([Cinevva lisans rehberi](https://app.cinevva.com/guides/game-asset-licenses.html)). Mixamo animasyonları filmlerde ücretsiz kullanılabiliyor ([Adobe](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html)) ama ham dosyalarını açık bir repoya koymanın şartları doğrulanmadı, o yüzden açık repoda Quaternius tercih edilmeli. Önemli kural: LLM yükleme kodu yazmasın. Sadece manifestteki karakter kimliğini ve hareket adını ("Walk", "Sit") seçsin, yükleme kodunu repodaki test edilmiş kütüphane yapsın.

### (f) İsteğe bağlı / sonra: gerçek AI video ve ağır render

**Ne kazanırız:** Ara sıra birkaç saniyelik "bonus" çekim. **Zorluk:** Yüksek, ve güvenilir değil. **Maliyet:** 0 ama çok kısıtlı.

Hugging Face ZeroGPU ücretsiz hesaba günde **5 GPU-dakikası** veriyor ([HF](https://huggingface.co/docs/hub/spaces-zerogpu)). Belgelenmemiş bir "günde ~3 çalıştırma" sınırı da var ([HF forum](https://discuss.huggingface.co/t/what-is-the-free-zerogpu-quota-for-1-space/178610/2)). API'den kullanınca sırada takılma şikâyetleri de var. Bu yüzden hata verirse sessizce atlanan bir "bonus çekim" adımı olabilir, ana yol olamaz. Blender'ın hızlı motoru EEVEE **sadece ekran kartıyla** çalışıyor ([iRender](https://irendering.net/eevee-next-headless-dilemma-cloud-render-farm-guide/)). CPU'da Cycles mümkün ama kare başına onlarca saniye sürer (ölçülmedi). Ancak kısa "premium" çekimler için, işi paralel parçalara bölerek kullanılabilir. Bir de el yolu var: Kling, Hailuo, Luma gibi sitelerin günlük ya da başlangıç kredileriyle elle birkaç klip üretip repoya koymak ([Apiframe](https://apiframe.ai/blog/free-ai-video-generation-api-2026)). Bot kullanıcıdan en fazla 20 MB indirebildiği için kısa klipler bota gönderilebilir.

Ses de ucuz ama etkili bir kaldıraç: **Stable Audio Open Small** 11 saniyelik efekt ve ortam sesi üretebiliyor ve müzikten çok efektte iyi. Ama erişim izne bağlı ve Stability'nin kendi Topluluk Lisansı'yla geliyor ([HF](https://huggingface.co/stabilityai/stable-audio-open-small)).

---

## 0 TL'ye nereye kadar gidilir: dürüst sınırlar

Referans görsellerindeki gibi gerçekçi, oynayan bir **video** bu bütçeyle ve tam otomatik olarak çıkmıyor. Ücretsiz bir video API'si yok: Veo'nun ücretsiz katmanı yok, en ucuzu saniyesi 0,05 $ ([Gemini fiyatlandırma](https://ai.google.dev/gemini-api/docs/pricing)). Açık modelleri kendi makinende çalıştırmak da çok ağır. Wan 2.2 14B, ekran kartlı bir M1 Max'te **2 saniyelik klip için 82 dakika** sürmüş ve model dosyaları 24–30 GB ([lilting.ch](https://lilting.ch/en/articles/ltx2-wan22-mac-local-video-gen)). 4 çekirdekli, ekran kartsız bir Actions sunucusunda bu iş fiilen imkânsız. Gemini'nin görsel modelleri (Nano Banana, Imagen) de API'de ücretli. Ücretsiz kullanmak istersen AI Studio arayüzünden elle üretmen gerekiyor.

Ulaşılabilir olan: **Resimli hareketli film.** Atmosferik AI kareler, yavaş kamera, derinlik, sis, ışık, parçacık, renk ve iyi ses, üstüne anlatıcı sesi. Yüz oyunculuğu, dudak senkronu, ekranda diyalog, tutarlı tam boy beden hareketi ve uzun üretilmiş video klip bu bütçede yok. Senaryo kuralları da buna göre yazılmalı: anlatıcılı, yavaş, siluet ve arkadan çekimler. Senin "kabustan-sabaha" tarzın için bu aslında bir kısıt değil, bir stil.

İki lisans uyarısı. Birincisi: Stil konseptleri lemo-opuscar'ın **CC BY-NC** (ticari olmayan) STYLE.md metinlerinden geliyor. Para kazanan bir YouTube kanalında kullanacaksan bu metinleri birebir kopyalamak yerine kendi sözlerinle yeniden yazmak daha güvenli. Bu repo bilgisi, ayrıca kaynakla doğrulanmadı. İkincisi: FLUX.2 klein ve Stable Audio lisansları kullanımdan önce kontrol edilmeli.

---

## Yol haritası: önce güvenlik ağı, sonra yönetmen, sonra sinema

| Faz | Ne yapılır | Kazanç | Zorluk |
|---|---|---|---|
| **0. Güvenlik ağı** | Otomatik testler (eski 3 filmin "altın kareleri", SSIM benzerlik ölçüsüyle), açık işler (Mini App v3, Finali üret, /paket, /durum, >50 MB) | Bundan sonraki hiçbir değişiklik aracı sessizce bozamaz | Düşük |
| **1. Yönetmen botu** | Telegram'da düz sohbet → Gemini → otomatik yazım + düzeltme döngüsü, D1, izinli kullanıcı listesi | ChatGPT'ye kopyala-yapıştır biter | Orta |
| **2. Sinema bitişi + ortak kütüphane** | ffmpeg bitiş katmanı, `ortak/` (kamera, ışık, hareket, sinema2d, sinema3d), `.film.json` sahne listesi, görsel eleştirmen, ölü zaman ölçümü | Görüntü kalitesi sıçrar, LLM hataları azalır | Orta |
| **3. Sinematik mod** | FLUX görseller + derinlik + parallax, yeni "sinematik" konsept ailesi | Referanslara en yakın görüntü | Orta-yüksek |
| **4. Opsiyonel** | Quaternius karakterler, AI ses efekti, Blender premium, ZeroGPU bonus çekim, elle klip klasörü | Ekstra cila | Değişken |

Faz 2'deki `.film.json` kararının arkasında araştırma var. LLM'e 900 satırlık motor yazdırmak yerine "hangi çekim, hangi lens, hangi hareket" diye bir sahne listesi yazdırıp onu repodaki test edilmiş motorun çizmesi, en büyük hata türünü (olmayan fonksiyon uydurmayı) ortadan kaldırıyor. SceneCraft da aynı yolu izlemiş: önce sahne planı, sonra kod, sonra render'a bakan bir eleştirmen ([SceneCraft](https://arxiv.org/abs/2403.01248v1)). Bir ilginç bulgu daha var: Modele genel ve ilgisiz doküman yığmak başarıyı bazen **düşürüyor** ([TheoremExplainAgent](https://arxiv.org/html/2502.19400v2)). Yani 90 KB kuralın hepsini her seferinde göndermek yerine, o filme lazım olan bölümleri göndermek daha iyi.

**Senin yapman gerekenler:**

- **Faz 0:** Hiçbir şey kurmuyorsun. Claude Code bitirince Telegram'da /prova, "🎬 Finali üret", /paket ve /durum'u dene, sonucu söyle.
- **Faz 1:** aistudio.google.com → "Get API key" → anahtar oluştur. **Fatura hesabı bağlama.** GitHub'da repo → Settings → Secrets and variables → Actions → "New repository secret" → adı `GEMINI_API_KEY` olsun. İstersen console.groq.com'dan `GROQ_API_KEY` de ekle. Cloudflare token'ına D1 izni gerekebilir, Claude söyler. Bir de aistudio.google.com/rate-limit sayfasındaki gerçek günlük limitleri Claude'a yaz.
- **Faz 2:** Sadece iyi-uykular ve fener-adasi'nın yeni hallerini izleyip "beğendim / şurası olmamış" de.
- **Faz 3:** Cloudflare'de Workers AI izni olan bir token ve hesap kimliği (`CLOUDFLARE_ACCOUNT_ID`) ekle. İlk sinematik film için hikâyeyi botla konuş.
- **Faz 4:** Ne istediğini seç. Mesela Stable Audio için Hugging Face'te lisans onayı vermen gerekiyor.

Repoya verilecek ayrıntılı Claude Code promptu ayrı dosyada: **docs/plan/Claude Code promptu.md**.

---

## Sonuç

Asıl kazanç "daha iyi bir LLM" değil, **insanı kopyala-yapıştır döngüsünden çıkarmak** ve hata düzeltmeyi makineye vermek. Araştırmalar başarının çoğunu tekrar deneme döngüsünün ve görsel eleştirmenin getirdiğini gösteriyor. Yani ücretsiz bir model, iyi bir döngü içinde, ChatGPT ile elle yaptığından daha güvenilir sonuç verebilir. Darboğaz da zekâ değil **günlük kota**. Sistemi buna göre tasarlamak lazım: yama ile düzeltme, tek resimlik kontak sayfası, bütçe sayacı, kota bitince "yarın devam".

Görüntü tarafında en yüksek getiri en ucuz adımda: ffmpeg bitiş katmanı, temas gölgesi, doğru lens ve ölü zamanın atılması. "Sinematik mod" ise fabrikayı "kod animasyonu"ndan "AI resimli film"e taşıyan stratejik adım. Ama karakter tutarlılığı ve kotası yüzünden her filmi bununla yapmak yerine, bunu ayrı bir konsept ailesi olarak sunmak daha doğru.

---

## Kaynaklar

- Google AI Studio – gemini-3.8-flash: https://aistudio.google.com/docs/models/gemini-3.8-flash
- Gemini API changelog: https://aistudio.google.com/docs/changelog
- Gemini rate limits: https://aistudio.google.com/docs/rate-limits
- Gemini API fiyatlandırma: https://ai.google.dev/gemini-api/docs/pricing
- Gemini bölgeler: https://ai.google.dev/gemini-api/docs/available-regions.md.txt
- agentdeals – Gemini API: https://agentdeals.dev/vendor/google-gemini-api
- klymentiev – Gemini free tier: https://klymentiev.com/blog/gemini-api-free-tier
- systemdesign.academy – Gemini 4 Hydrogen: https://www.systemdesign.academy/explained/gemini-4-hydrogen
- Arena WebDev Gaming: https://arena.ai/leaderboard/code/webdev/gaming
- Groq rate limits: https://console.groq.com/docs/rate-limits
- Groq modeller: https://console.groq.com/docs/models
- OpenRouter limitler: https://openrouter.ai/docs/api/reference/limits
- OpenRouter blog – free LLM APIs: https://openrouter.ai/blog/tutorials/free-llm-apis-compared/
- plugsky – free LLM API: https://plugsky.com/free-llm-api
- Cerebras rate limits: https://inference-docs.cerebras.ai/support/rate-limits
- GitHub Models kapanış: https://github.blog/changelog/2026-07-01-github-models-is-being-fully-retired-on-july-30-2026
- Cloudflare Workers AI fiyatlandırma: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Cloudflare FLUX.1 schnell: https://developers.cloudflare.com/workers-ai/models/flux-1-schnell
- Cloudflare Workers limitler: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Workers fiyatlandırma: https://developers.cloudflare.com/workers/platform/pricing/
- GitHub Actions limitler: https://docs.github.com/en/actions/reference/limits
- Telegram Bots FAQ: https://core.telegram.org/bots/faq
- Hugging Face Inference Providers fiyat: https://huggingface.co/docs/inference-providers/pricing
- HF ZeroGPU: https://huggingface.co/docs/hub/spaces-zerogpu
- HF forum – ZeroGPU kota: https://discuss.huggingface.co/t/what-is-the-free-zerogpu-quota-for-1-space/178610/2
- Apiframe – ücretsiz video API: https://apiframe.ai/blog/free-ai-video-generation-api-2026
- lilting.ch – LTX-2 / Wan 2.2 yerel: https://lilting.ch/en/articles/ltx2-wan22-mac-local-video-gen
- FLUX.1 schnell model kartı: https://huggingface.co/black-forest-labs/FLUX.1-schnell
- Depth Anything V2 Small ONNX: https://huggingface.co/inference4j/depth-anything-v2-small
- Depth Anything V2: https://github.com/DepthAnything/Depth-Anything-V2
- DepthFlow: https://github.com/BrokenSource/DepthFlow
- Stable Audio Open Small: https://huggingface.co/stabilityai/stable-audio-open-small
- pmndrs postprocessing: https://cdn.jsdelivr.net/npm/postprocessing@6.39.6/README.md
- three.js tone mapping: https://discourse.threejs.org/t/tone-mapping-overview/75204
- three.js PerspectiveCamera: https://threejs.org/docs/pages/PerspectiveCamera.html.md
- Microlink – GPU'suz WebGL: https://microlink.io/blog/webgl-without-a-gpu
- dev.to – render süresini %80 azaltmak: https://dev.to/ilovevideoeditor/how-we-cut-our-browser-video-renderers-frame-time-by-80-3db1
- Chrome Developers – animasyonlu blur: https://developer.chrome.com/blog/animated-blur.md.txt
- Jeff Geerling – ffmpeg LUT: https://www.jeffgeerling.com/blog/2026/apply-lut-color-grade-with-ffmpeg/
- Frame.io – LUT ile film görünümü: https://blog.frame.io/2023/05/29/35mm-film-look-lut/
- Cinevva – asset lisansları: https://app.cinevva.com/guides/game-asset-licenses.html
- Adobe Mixamo FAQ: https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html
- iRender – EEVEE Next headless: https://irendering.net/eevee-next-headless-dilemma-cloud-render-farm-guide/
- Code2Video: https://arxiv.org/abs/2510.01174
- SceneCraft: https://arxiv.org/abs/2403.01248v1
- TheoremExplainAgent: https://arxiv.org/html/2502.19400v2
