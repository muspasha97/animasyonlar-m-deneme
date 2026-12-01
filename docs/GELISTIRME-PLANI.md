# Geliştirme planı: film fabrikasını profesyonel seviyeye taşımak

> Durum: 2026-12-01. Hat uçtan uca çalışıyor (Issue → prova → final, paket, hata yolu, 3B). Bundan sonraki darboğaz **film kalitesi** ve **ücretsiz LLM'in kurallara uyumu**. Bu belge araştırma notları ile öncelik sıralı bir yol haritasıdır.

## 1. Araştırmadan çıkan beş ders

1. **Kodla üretilen animasyonun değerlendirmesi üç katmanlıdır.** Güncel çalışmaların hepsi aynı deseni kullanıyor: kod düzeyi kontroller + *render edilmiş karelere* bakan bir görsel değerlendirici + insan onayı ([DATAREEL](https://arxiv.org/pdf/2604.25220), [MMMC](https://arxiv.org/pdf/2510.01174), [OmniManim](https://arxiv.org/pdf/2605.15585)). Görüntüye bakan değerlendirici insanla %87,8 uyuşurken yalnızca koda bakan %69,1'de kalıyor ([fizik animasyonu kıyaslaması](https://arxiv.org/pdf/2602.10840)). Ders: kodun hatasız çalışması yetmez. HeyGen'in tespitiyle "hatasız çalışan kod çoğu zaman düz, amatör ya da sarsıcı görünür" ([Code2Video](https://www.heygen.com/research/introducing-code2video-benchmark)).
2. **Görsel değerlendiricinin kör noktaları vardır.** Kendi model ailesini kayırır, ilk gördüğü videoyu yeğler ([Code2Video](https://www.heygen.com/research/introducing-code2video-benchmark)). Birkaç karede görülen hataları ve geometrik sorunları (örtüşme, kadraj dışına taşma) kaçırır ([SGA](https://www.alphaxiv.org/abs/2607.18116.md), [PRISM](https://arxiv.org/pdf/2605.19382)). Ders: geometri kontrolünü kodla (sembolik) yap, görsel değerlendiriciyi yalnızca estetik için kullan.
3. **Kamera dili düz yazıyla değil, sabit sözlüklü alanlarla aktarılır.** Video üretim araçlarının hepsi çekim listesini alanlara bölüyor: çekim boyu, açı, hareket, hız, özne/eylem, objektif, ışık, ses, süre. Bu alanların düz yazıya göre çok daha tutarlı kamera davranışı verdiği bildiriliyor ([LTX](https://ltx.studio/blog/json-prompting-for-video-image-generation), [Runway](https://runway.com/resources/ai-shot-list), [Kling](https://kling.ai/blog/shot-list)). Önerilen desen: "içeride yapılandırılmış, dışarıda düz yazı" ([HF forum](https://discuss.huggingface.co/t/structuring-a-multi-shot-anime-prompt-a-train-scene/180355)).
4. **Uzun kural belgeleri risklidir, örnek kod güçlüdür.** Uzun bağlamın ortasındaki bilgi daha az kullanılıyor ("lost in the middle", [Liu vd.](https://arxiv.org/abs/2307.03172)). Etkinin şiddeti sonraki çalışmalarda tartışmalı ([2508.07479](https://arxiv.org/html/2508.07479v1)). Az sayıda iyi seçilmiş örnek kodun doğruluğu artırdığı ([2412.20545](https://arxiv.org/html/2412.20545v2)), ama örnek seçiminin sonucu çok etkilediği gösterilmiş ([2412.02906](https://arxiv.org/pdf/2412.02906)). Yalnızca kurallar modeli kelimesi kelimesine, savunmacı ve uzun koda itiyor ([3 örnek > 10 kural](https://dev.to/zxpmail/less-is-more-why-3-code-examples-beat-10-rules-for-llm-code-generation-3n08)). Ders: **kısa çekirdek kural + 1–2 altın örnek + ayrıntılı başvuru eki**.
5. **Profesyonellik kamerayı fark ettirmemekte ve zamanlamadadır.** Layout iyi yapılırsa seyirci kameranın varlığını fark etmez. Kamera hareketini aksiyondan birkaç kare sonra başlatmak daha doğal görünür ([CG Channel, layout](https://www.cgchannel.com/2018/10/10-essential-tips-to-improve-your-cg-layout-work/)). Disney layout'u sinematografi, sahneleme ve kaba animasyonun birleşimi olarak tanımlıyor ([Disney](https://disneyanimation.com/process/layout/)). Hareketin yumuşatılması (easing) algılanan kaliteyi en çok artıran tek şey. Aşmanın (overshoot) kaldırılması ya da yavaşlamanın kısaltılması, varış noktası aynı kalsa bile kaliteyi düşürüyor ([Ramotion QA](https://www.ramotion.com/blog/qa-for-complex-animations/)).

## 2. Test stratejisi (yapay zekâsız, ücretsiz)

| Katman | Ne | Nasıl | Durum |
|---|---|---|---|
| T0 Sözleşme | FILM/SCENES/CHECKS, EV/MUSIC, boyut | `dogrula.py` | ✅ var |
| T1 Çalışma | READY, determinizm, yasak çağrı, WebGL | `kontrol.mjs` | ✅ var |
| T2 **Hat regresyonu** | Betik değişince her şey hâlâ çalışıyor mu? | `testler/` klasörü: örnek filmler + **her hata kodu için kasıtlı bozuk film** (beklenen kodlar dosyada). `test.yml` `scripts/**` değişince hepsini prova eder ve beklenen kodları karşılaştırır. Örnek filmlerin kabul kareleri altın kare olarak saklanır, SSIM ≥ 0,98 aranır (sürüm farkına tolerans için hash yerine SSIM, [DZone](https://dzone.com/articles/visual-regression-frame-buffer-hashing), [Vitest](https://vitest.dev/guide/browser/visual-regression-testing)) | ⏳ |
| T3 **Kalite ölçümleri** | "Çalışıyor ama kötü" sinyalleri | Karelerden: saniye başına hareket enerjisi (≥ 2 sn **ölü an** ve titreme uyarısı), değer merdiveni/kontrast, güvenli alan dışına taşan parlak öğe, ardışık sahnelerde ani renk sıçraması. Sesten: senaryodaki sessizlik aralıklarında gerçekten sessizlik, görüntüde büyük değişim olan karelerde ses olayı var mı (**senkron**), LUFS | ⏳ |
| T4 **Geometri** | Özne kadrajda mı, yeterince büyük mü? | Kod `window.OZNE(t)` ile öznenin kutusunu verir; hat kilit anlarda "özne ≥ kadrajın 1/3'ü, kadraj dışına taşmıyor" kontrolünü yapar (SGA dersi) | ⏳ |
| T5 **Görsel değerlendirme** | Estetik, stile sadakat | Bulutta LLM yok. Rapor, kontak sayfası + kabul ölçütleri + puanlama ölçeğinden bir "**değerlendirme bloğu**" üretir. Kullanıcı bunu aynı sohbete yapıştırır (Gemini/ChatGPT görüntüyü görür). Yanlılığa karşı: yalnızca ölçüt bazında evet/hayır + gerekçe; iki sürüm karşılaştırılırken sıra değiştirilir | ⏳ |
| T6 **İnsan puanı** | Gerçek kalite | Final yorumunda 5 soruluk puan kartı (okunurluk, ritim, ses, stil, duygu; 1–5). Telefonda tek yorumla doldurulur, `puanlar.csv`'ye yazılır. Zamanla hangi kuralın işe yaradığı ölçülür | ⏳ |
| T7 **LLM uyum deneyi** | Kurallar ücretsiz LLM'lerde çalışıyor mu? | Aynı 30 sn'lik senaryo ChatGPT (ücretsiz), Gemini ve Claude (ücretsiz) ile üretilir. Ölçülenler: ilk turda yeşil mi, yeşile kaç tur, hangi hata kodları, kodun boyutu. **En değerli deney bu**: kural dosyalarını bununla düzeltiriz | ⏳ **ilk iş** |

Ek kontroller ([Ramotion](https://www.ramotion.com/blog/qa-for-complex-animations/), [open-design](https://open-design.ai/blog/review-ai-motion-video/)):
- Filmi yarım ve çift hızda izle. Zamanlama ilişkisi yalnızca tek hızda çalışıyorsa yanlıştır.
- Güvenli kenar boşluklarını ve 9:16 kırpmasını kontrol et.
- Kare hızının hat boyunca sabit kaldığını kontrol et.

## 3. Prompt mimarisi (önerilen yeni yapı)

Şu an iki adet ~45 KB'lık kural dosyası var. Önerilen yapı **dört katmanlı**:

```
1. ÇEKİRDEK (≤ 8 KB)         — 20 "asla/her zaman" kuralı, çıktı biçimi; başta VE sonda tekrar (sandviç)
2. ALTIN ÖRNEK (1–2 adet)    — çalıştığı kanıtlı tam kod: 2B (ilk-deneme) ve 3B (fener-adasi)
3. KONSEPT EKİ               — yalnızca seçilen STYLE.md + o aileye özgü tuzaklar (paket zaten yapıyor)
4. BAŞVURU (mevcut uzun dosyalar) — LLM gerektiğinde bakar; hata kodu → bölüm eşlemesi
```

- **İki aşamalı üretim:**
  1. LLM önce **plan** yazar: zaman çizelgesi tablosu, her sahnenin fonksiyon adı, kamera çağrıları.
  2. Ardından kod yazar.

  Plan kod yazılmadan hat tarafından doğrulanabilir.
- **Sahne başına modül:** her sahne ayrı fonksiyon/dosya. Düzeltme turunda bütün film değil, yalnızca bozuk sahne yeniden yazılır. Bu, ücretsiz LLM'lerin çıktı sınırına karşı çok önemli.
- **Hata → bölüm eşlemesi:** "LLM'e yapıştır" bloğu hata kodunun yanında ilgili kural metnini de içersin. Böylece LLM uzun dosyada aramak zorunda kalmaz.
- **Paket küçültme:** paket yalnızca ilgili bölümleri birleştirsin. Bugün 56 KB; hedef ≤ 25 KB.

## 4. Senaryonun net aktarımı: çekim listesi (ara temsil)

Senaryo insan için düz yazı olarak kalır, ama yanına **makine için çekim listesi** eklenir (`cekimler.yaml`). Kod bu listeden üretilir, hat da şemaya göre doğrular:

```yaml
- id: S02-P01
  t: [5.0, 11.0]
  boy: genis            # cok-yakin | yakin | orta | boy | genis | cok-genis
  aci: goz-hizasi        # goz-hizasi | alt | ust | kusbakisi | hollanda
  hareket: {tur: takip, yon: saga, hiz: yavas, gecikme: 0.15}   # sabit | pan | tilt | itme | cekme | takip | orbit | zoom | omuz
  ozne: {ad: kus, konum: [0.62, 0.40], boy_min: 0.12}           # kadraj oranı (üçte bir ızgara)
  eylem: [{t: 5.5, ne: "kanat çırpışı", hazirlik: 0.1, devam: 0.2}]
  isik: "ay sol üst, soğuk; kıvılcım amber"
  ses: [{t: 9.0, tur: whoosh}]
  kabul: {id: S02-K08-1, t: 8.0, olcut: "..."}
```

- **Animatik (LLM'siz, yeni işlem `/animatik`):** hat çekim listesinden gri kutularla bir ön izleme videosu çizer. Kutular özneyi ve kamera çerçevesini gösterir, zamanlamalı ve seslidir. Kullanıcı kodu yazdırmadan önce ritmi ve kadrajı onaylar. Profesyonel stüdyolardaki storyboard → animatik → layout sırasının ücretsiz karşılığı bu.
- Sabit sözlük, SENARYO-KURALLARI'ndaki kamera sözlüğüyle ve kodda **hazır kamera fonksiyonlarıyla** birebir eşleşir (§5).

## 5. Sinematografiyle gelişme

**a) Hazır kamera ve hareket kütüphanesi (`ortak/kamera.js`).** Repo içinde test edilmiş bir kütüphane. LLM sıfırdan kamera matematiği yazmaz, bunları çağırır:
- `itme`, `cekme`, `pan`, `takip`, `orbit`, `el-kamerasi(siddet)`
- `odak-kaydirma` (bulanık katmanlarla)
- `paralaks(katmanlar)`
- `eslesen-kesme`
- Varsayılanlar profesyonel:
  - Yumuşak giriş ve çıkış.
  - Aksiyondan 3–5 kare gecikme.
  - Çapraz harekette yöne dönme.
  - Doruktan önce 0,3–0,6 sn durgunluk.

Aynı mantıkla `ortak/hareket.js` (ezilme/esneme, aşma, hazırlık-eylem-devam yardımcıları) ve `ortak/yazi.js` (altyazı, başlık, okuma süresi) yazılır. Kod küçülür, hata azalır, kalite tabanı yükselir.

**b) Senaryo kurallarına "çekim dili" eklentisi.** Duygu → çekim eşlemesi:
- Yakın çekim iç durumu gösterir, geniş çekim yalnızlığı ve ölçeği.
- Alt açı güç ya da beklenti verir, Hollanda açısı huzursuzluk.
- Yavaş takip gerilim kurar, el kamerası kaos yaratır ([Adobe](https://www.adobe.com/uk/creativecloud/video/production/cinematography/camera-shots-and-angles)).

Kurgu kuralları:
- 180° kuralı ve bakış yönü sürekliliği.
- Aynı özneye ardışık iki çekimde en az 30° ya da bir boy fark (sıçramalı kesme yasak).
- Genelden yakına ilerleme.
- Hareketli kesmede hareket yönünün korunması.
- Kamera hareketinin bir nedeni olmalı.

**c) Kendimizi eğitmek için kaynaklar.**
- Fraser MacLean, *Setting the Scene: The Art & Evolution of Animation Layout* (Pixar'dan Pete Docter'ın önsözüyle; layout'un temel kitabı).
- Animasyonun 12 ilkesinden "sahneleme" bölümü ([Animation Mentor](https://animationmentor.com/blog/staging-the-12-basic-principles-of-animation/)).
- Disney layout süreci ([Disney](https://disneyanimation.com/process/layout/)).
- Pratik yöntem: beğendiğin bir kısa filmin 30 saniyesini kare kare çekim listesine dök (boy/açı/hareket/süre). Ritmin nasıl kurulduğunu en hızlı bu öğretir. Bu listeleri `referans-cekimler/` altında biriktirebiliriz (yalnızca yapı, görüntü değil).

## 6. Yol haritası (öncelik sırasıyla)

| Faz | İş | Neden | Efor |
|---|---|---|---|
| **0** ✅ | ChatGPT Free + Telegram köprüsü (`PROJE-TALIMATI.md`, KOD §20, `kopru/`, `telegram.py`) | Kullanıcı GitHub'a girmeden film üretir, video Telegram'a gelir | Yapıldı |
| **0** ✅ | Kural dosyaları sürüm 2: ÇEKİRDEK + son hatırlatma, yedi aşama, vuruş tablosu, sabit sözlüklü çekim listesi (boy/açı/hareket/miktar), kompozisyon ve kurgu kuralları, `KAMERA` deseni, altın örnek çifti (§3'ün ilk uygulaması) | Free planda dosyalar aranarak okunuyor; çok kural aynı anda uygulanınca uyum düşüyor, sona eklenen hatırlatma bunu kısmen telafi ediyor | Yapıldı |
| 2 | Hazır sahne şablonları + `.film.json` (her filmde baştan kod yazdırmamak) | GPT'nin önerisi; `ortak/` modülleriyle aynı yön | Büyük |
| **1** | T7 LLM uyum deneyi (senin bir senaryonla, 2–3 ücretsiz LLM) | Kuralların gerçekte işe yarayıp yaramadığını yalnızca bu söyler | Sen: 1–2 saat · Ben: sonuçları kurallara işlemek |
| 1 | Final yorumuna puan kartı (T6) | Kaliteyi ölçmeden geliştiremeyiz | Küçük |
| 1 | `testler/` + `test.yml` hat regresyonu (T2) | Her değişiklikte hattın bozulmadığından emin olmak | Orta |
| **2** | `ortak/kamera.js`, `hareket.js`, `yazi.js` + kurallarda kullanım zorunluluğu | Kalite tabanını en hızlı yükselten adım | Orta |
| 2 | Çekim listesi şeması + `/animatik` | Senaryo → kod aktarımında belirsizliği kaldırır | Orta–büyük |
| **3** | Çekirdek kural (≤ 8 KB) + altın örnekler + sahne modülleri | Ücretsiz LLM'lerin uyumunu ve düzeltme hızını artırır | Orta |
| 3 | Kalite ölçümleri (T3) ve geometri kontrolü (T4) | "Çalışıyor ama kötü"yü otomatik yakalar | Orta |
| **4** | Değerlendirme bloğu (T5), gerçek enstrüman sesleri, anlatıcı testi, 60–90 sn 3B süre testi | Cila | Küçük–orta |

**Başarı ölçütü:** ücretsiz bir LLM ile 30–60 saniyelik bir film en fazla **2 düzeltme turunda** yeşile dönmeli ve puan kartı ortalaması **≥ 4/5** olmalı.
