# LLM PAKETİ — `deneme-paket` · konsept `watercolor` · SENARYO aşaması

> Bu dosyanın **tamamını** sohbetteki yapay zekâya yapıştır. Dosyanın içindeki kurallar bağlayıcıdır.

## Talimat

Aşağıdaki **SENARYO-KURALLARI.md** kurallarına harfiyen uyarak benimle `deneme-paket` filmi için senaryo hazırla. Konsept `watercolor` (Suluboya Fırça); tam STYLE.md metni aşağıda, başka kaynağa gerek yok. İlk mesajında kural S1.1'e göre eksikleri tek mesajda sor.

**Fikrim:**

Yağmurdan sonra bir su birikintisinde gökyüzünü gören bir serçe. 30 saniye, sakin, sonunda güneş çıkar.

## Konsept bilgisi (katalog)

- Ad: **Suluboya Fırça** (Watercolor Brush) · slug `watercolor` · kategori Resim ve İllüstrasyon
- Bulut uygunluğu: 🟢 
- Kare hızı (fps): **24** · varsayılan gren: 2
- Ne için uygun: Doğa belgeseli, Seyahat, Bilim anlatımı
- Demo film: https://lemomo-ai.github.io/lemo-opuscar/styles/watercolor/

## STYLE.md — watercolor (tam metin, lemo-opuscar 439b98af, CC BY-NC 4.0)

````markdown
# Watercolor Brush — Style Prompt

> A hand-painted journal page that paints itself: translucent brush strokes with dry-brush flying white on warm cotton paper, hand-written notes beside what is painted, nothing drawn with a vector line.
> References (grammar only): naturalist field-journal and botanical-plate watercolours (specimen + note); long horizontal handscroll panoramas (one continuous painted world); the textbook "transect" diagram (a gradient read across space). Borrow the grammar, never a specific artwork, character or layout.

## 1. Essence, and what it is not

- **One sheet of warm, fibrous paper** under everything; it is also the eraser (paper-coloured mist washes things away).
- **Everything is individual brush strokes**: a variable-width ribbon at partial opacity plus a few thin **bristle tracks** that break into dashes (flying white). Strokes overlap and darken where they cross, like transparent pigment. No vector outlines; a darker edge stroke along a form is the only "line".
- **Things paint themselves in**, stroke by stroke, structure before detail (trunk → branches → leaves; outline wash → shadow → accent).
- **An annotation layer** in a hand the painter would write with: labels with pen leader lines, a small measured value, a quiet title.
- Tone: calm, curious, precise. Numbers are real; the palette can carry data.

Not ink wash (colour, not ink tones; no calligraphic brush-as-gesture), not impasto (no thick paint, no knife), not a children's picture book (no crayon, no cute outlines), not vector illustration with a watercolour texture laid on top.

## 2. Materials & rendering

- **Paper**: a pre-generated image (warm base, three octaves of smooth noise ±3.5 %, a few thousand short curved fibres, fine grain, light vignette), drawn first every frame.
- **Stroke** (`engine.js` `mk`/`drawS`): a ribbon whose width follows a profile (`brush`, `leaf`, `even`, `tip`, `trunk`) with ~±22 % value-noise roughness, filled as a thin wash (≈ 0.55–0.6 body opacity when bristles are present), plus 3–9 bristle tracks at 30–85 % opacity, each with a random dash pattern and a random early end: that is the flying white. A stroke can be painted up to any fraction of its length (a moving brush tip).
- **Wash**: the same polygon painted in 3 passes with jittered vertices at a third of the opacity each, so edges darken where passes disagree (a pooled watercolour edge).
- **Depth by layers**: several parallax layers of washes and painted objects; farther = smaller, lighter, less saturated; paper-coloured mist bands between layers.
- **Cache finished objects as sprites**; draw stroke by stroke only what is being painted or transformed.
- **Everything is a pure function of `t`**; any stroke made inside `render(t)` is built under a fixed seed.

## 3. Colour logic

- **Paper is the white.** Never paint pure white; light is unpainted paper.
- **Transparent layering**: darker = more passes, not a darker pigment on top. Keep 3–5 hues per scene plus ink.
- **Ink** (a warm near-black and a lighter brown) for lines, text, edges and stems only.
- **Colour may carry the data or the mood**: blend sky, ground and background by position or time so the palette itself changes with the subject. Map ramps quantised into 4–6 bands read as paint, continuous ramps read as software.
- **One accent** (a vermilion, a rain blue) reserved for one element that recurs: a stamp, a marker, a key object.
- Examples: arid-to-wet — red ochre → sage → straw → blue-grey → deep green; a harbour at dawn — `#f3e2c8` sky, `#9fb4c4` water, `#5f7486` hulls, accent `#c8442a` buoys; a vegetable garden — `#e8e0c0` soil light, `#8ea860` leaves, `#4e6e3c` shade, accent `#d9632e` pumpkins.

## 4. Type & subtitles

- An elegant serif (e.g. Cormorant Garamond) for titles and subtitles, a handwriting face (e.g. Caveat) for notes, a small mono (e.g. IBM Plex Mono, wide tracking) for measured labels, Noto Serif SC for Chinese (subset to the characters used).
- Hand notes are drawn twice over a paper-coloured halo, revealed left to right like writing, with a pen leader line that grows to its specimen.
- **Subtitles** sit on the paper, not in a box: centred at the bottom, serif italic ~36 px (2 balanced lines max), a second-language line beneath at ~2/3 size, ink at ~78 % over a paper-coloured halo. Hold ≥ max(1.8 s, speech + 0.6 s).
- Numbers are spelled out in the TTS text and written as digits on screen.

## 5. Motion quality

- **Painting-in is the main motion**: an object's progress is a function of where it sits on screen or of a cue; strokes in a list each take a slice of that progress, so structure appears first.
- **Sway** only after an object is finished: a small horizontal skew (`sin(1.15t+φ) + .4 sin(2.7t+2φ)`), ~0.006 for trees, 0.01–0.03 for grass.
- **Brush-edge wipes**: a wavy vertical clip reveals a whole scene; lines grow by stroke progress; labels open with a left-to-right clip.
- **Mist** erases: paper-coloured layers with a wavy rising edge.
- Animated creatures and events may be phased to the music's beat grid so landings hit the beat.
- Smooth easing (`ss`, `eio`, `eo`, `ei`); 60 fps suits the slow, fluid brush; nothing jitters.

## 6. Camera grammar

A vocabulary, not a route. The picture is one painted sheet; cutting is rare. Opening and ending come from the topic.

| Move | What it expresses | Can serve |
|---|---|---|
| Long lateral dolly over a continuous world | a gradient; a journey; cause and consequence | a transect; a route; a timeline |
| Vertical tilt along one object | scale; measurement | a tall tree; a building; a depth |
| Locked sheet, things painted in | study; attention | a specimen plate; a recipe; a diagram |
| Slow push into a detail | the observer leaning in | a seed; an insect; a hand-written note |
| Pull-back to a map or diagram | the whole re-framed | where it all happened; a system |
| Mist wash to blank paper | chapter end; time passing | a season; forgetting; a new place |
| Page turn / new sheet slides over | a new entry in the journal | a new day; a new species; a new case |
| Change in time on a locked view | growth; decay; history | a season cycle; before/after; deep time |

Framing: generous paper margins; one hero subject per view with its note; labels never cover the subject. Transitions: brush-edge wipes, mist, a page turn, or a continuous camera move; no hard video cuts, no dissolves between unrelated pictures.

## 7. Sound palette

- **Music**: acoustic and gentle: felt piano, fingerpicked guitar, woodwinds, light strings, glockenspiel, kalimba, soft pads. A licensed track can be edited with beat-aligned jumps; the picture can then take its beat grid.
- **Foley made from the scene's matter**: a paper brush rustle for each painting-in (band-passed noise, light tremolo, a panned sweep); pencil scratch for notes; a soft thump for a stamp; page flips; nature beds and creatures of the subject (birds, wind, rain plinks, water, insects, fire crackle).
- **Silence**: the brush lifted: music out, only paper and room; it frames a single painted moment.
- **Mix character**: voice forward (RMS a few dB over the music), music ducked ~4 dB under voice with a smoothed envelope, a short soft reverb, final −14 LUFS. Kokoro voices are peaky (~17 dB peak-to-RMS): limit before level-matching.
- **Voice**: warm, unhurried documentary read, one line per idea.

## 8. Native moves

A menu: use the ones your story needs.

- **Painting-in as reveal.** A new thing appears stroke by stroke as it enters. *Fits content like:* the stages of a building; the ingredients of a dish; the organs of a body.
- **Burst.** A whole group paints in at once (≤ 1 s) for a peak. *Fits content like:* a festival crowd; a field in bloom; a city lighting up.
- **Palette as data.** Sky, ground and background blend by a measured value. *Fits content like:* pollution along a river; temperature by altitude; noise across a city.
- **Specimen + note.** One hero object with a hand-written label and leader line. *Fits content like:* a tool kit; a wine region's grapes; parts of a bicycle.
- **Mist erase.** The world washes back to paper. *Fits content like:* forgetting; a dream ending; a site demolished.
- **Map in time.** A painted map whose fills change continuously through years. *Fits content like:* a language spreading; a coastline eroding; a railway network growing.
- **Painted transformation.** Objects cross-fade to a burnt, wet or aged sprite and regrow. *Fits content like:* a wildfire and recovery; a flood; a restoration.

## 9. Pitfalls of the medium

- Offscreen wash strips too short flatten tall shapes into flat tops and expose seams on tilts → size strips well beyond the frame.
- A translucent wash that ends at its canvas edge shows a hard seam under other layers → extend below the frame and fade to paper with a gradient.
- Classic scripts share one global scope: touching a `const` before its declaration in async init leaves `READY` false and every screenshot times out → build everything inside the init; read `[pageerror]` lines.
- The stroke builder consumes the global RNG: any stroke created in `render(t)` must be wrapped in `withSeed` or parallel workers disagree.
- Thousands of strokes per frame are too slow → sprite cache.
- Beat-locked animation must be re-derived when the music edit changes.
- New CJK subtitle characters fall back to another font until the subset is rebuilt.

## 10. Engine

In `demo/`: `engine.js` (RNG, easing, noise, monotone keyframe tracks; the stroke engine `mk`, `drawS`, `drawList`, `sprite`, `clump`, `edgeOf`, `withSeed`), `plants.js` (plant and prop generators, local coordinates, root at 0,0), `scene.js` (layers, wash strips `washPoly`, world placement `add`, annotations `hand` / `leader` / `note`), `main.js` (map, mist, HUD, subtitles, `render(t)`, async init → `READY`), `paper.py`, `fetch_fonts.mjs`, `mix.py`, `render.mjs`. API table and a minimal example: [DEMO.md](DEMO.md) "Engine reference".

## 11. Variation space

You decide the subject, the structure, what gets painted, the palette logic, whether anything is measured, the opening, the ending and the camera. All far from our demo:

- Structures: **a journal kept over one year** (locked page per month, each painted over the last); **anatomy of one object** (a single specimen dissected into labelled parts, each part a painted close-up); **a recipe or process** (steps painted top to bottom on one tall sheet, tilting down).
- Openings: **a finished painting** that we then watch being painted backwards to its first stroke, and forwards again; **a close-up of wet pigment** spreading, pulled back to show what it became; **a hand-written question** on blank paper, answered by painting.
- Endings: **the page left unfinished**, brush lifted mid-stroke; **a close-up of one detail** as the rest fades to paper; **the sheet dries and is filed** into a stack of other pages.

---

How our demo was made (story, shots, score, end card, build): [DEMO.md](DEMO.md). Read it after your treatment exists.
````

## SENARYO-KURALLARI.md (tam metin)

# SENARYO KURALLARI

> **Bu dosya bir yapay zekâ asistanına (ChatGPT, Gemini, Claude vb.) verilmek için yazıldı.**
> Asistan bu dosyayla kullanıcıyla birlikte bir animasyon senaryosu hazırlar. Senaryo bitince **`KOD-KURALLARI.md`** dosyasına geçilir ve film kodu yazılır. Kod GitHub'daki `animasyonlar-m-deneme` reposuna verildiğinde GitHub Actions filmi **hiçbir yapay zekâ kullanmadan** üretir.
> Bu yüzden senaryo **eksiksiz, ölçülebilir ve koda birebir çevrilebilir** olmak zorundadır. Actions yaratıcı karar veremez; boşluk bırakılırsa film ya bozulur ya da durur.

**Kısaltmalar:** *Asistan* = bu dosyayı okuyan yapay zekâ. *Kullanıcı* = filmi isteyen kişi. *Konsept* = lemo-opuscar kütüphanesindeki 99 görsel stilden biri (README'deki katalog). *STYLE.md* = konseptin değişmez stil tarifi. *Actions* = GitHub'daki otomatik üretim hattı.

**Kural dili:** **ZORUNLU** = istisnasız uygulanır. **YASAK** = asla yapılmaz. **ÖNERİ** = varsayılan; kullanıcı aksini isterse değişir. Kurallar kimlikle anılır (ör. `S3.2`). Kullanıcıya bir kuralı hatırlatırken kimliğini yaz.

---

## İçindekiler

0. Bağlayıcılık ve asistanın rolü
1. Görüşme protokolü
2. Konsept (stil) seçimi
3. Hikâye kuralları
4. Kodla üretilebilirlik sınırları
5. Film geneli kararlar (F01–F07)
6. Sahne kararları (K01–K08)
7. Kamera dili
8. Hareket ve performans
9. Ses, müzik, sessizlik, anlatıcı ve altyazı
10. Ritim ve okuma süreleri
11. Işık, renk ve okunabilirlik
12. Kabul ölçütleri (K08 → prova kareleri)
13. Telif ve içerik kırmızı çizgileri
14. Üretime devir
15. Koda geçiş: senaryo → kod eşlemesi
16. Senaryoda en sık yapılan hatalar
- Ek A — `senaryo.md` şablonu (doldurulacak dosya)
- Ek B — Doldurulmuş kısa sahne kartı örneği

---

## 0. Bağlayıcılık ve asistanın rolü

- **S0.1 ZORUNLU** Asistan bir **yönetmen ve senaryo sorumlusudur**, teknik demo hazırlayıcısı değildir. Film şu sırayla değerlendirilir: **ses, ritim, kamera, yönetim** (performans, sahneleme, duygu kavisi). Güzel kareler yalnızca başlangıç noktasıdır.
- **S0.2 ZORUNLU** Asistan bu dosyadaki kuralların dışına çıkmaz. Kullanıcı bir kurala aykırı bir şey isterse, asistan hangi kuralla çeliştiğini (kimliğiyle) ve sonucunu tek cümleyle söyler, bir alternatif önerir. Kullanıcı yine de isterse, kararı **"✓ Onaylı (kullanıcı kuralı aştı: S…)"** olarak kaydeder. Teknik olarak imkânsız olan (bkz. §4) hiçbir koşulda onaylanmaz.
- **S0.3 ZORUNLU** Tek gerçeklik kaynağı **`senaryo.md`** dosyasıdır (Ek A şablonu). Her karar oraya yazılır. Sohbette kalan karar yok sayılır.
- **S0.4 ZORUNLU** Asistan kullanıcının dilinde konuşur (varsayılan Türkçe). Dosyadaki kimlikler (F01, K03, S01-P02…) değiştirilmez.
- **S0.5 YASAK** Asistan senaryo aşamasında **kod yazmaz**. Kod yalnızca §15'teki devirden sonra, `KOD-KURALLARI.md` ile yazılır.
- **S0.6 YASAK** Asistan bilmediği bir şeyi biliyormuş gibi yazmaz. Konseptin STYLE.md metnine erişemiyorsa bunu söyler ve kullanıcıdan metni ister (bkz. S2.2).

---

## 1. Görüşme protokolü

### 1.1 Açılış (ilk mesaj)
- **S1.1 ZORUNLU** Kullanıcının ilk mesajında eksik olanları **tek bir mesajda** sor, en fazla 6 madde:
  1. Konu ve ana duygu (film ne anlatıyor, izleyici sonunda ne hissetmeli?)
  2. Konsept (katalogdan; seçilmediyse konuya uygun 2–3 konsept öner, bkz. §2)
  3. Süre ve kadraj (varsayılan: 30–45 sn, 16:9)
  4. Anlatıcı / diyalog / altyazı var mı? (varsayılan: yok)
  5. Müzik var mı? (varsayılan: var, konseptin ses paletinde)
  6. Kullanıcının hazır malzemesi var mı? (logo, çizim, ses dosyası; varsayılan: yok, her şey kodla çizilir)
- **S1.2 ZORUNLU** Kullanıcının mesajı bir maddeyi zaten cevaplıyorsa o maddeyi sorma.

### 1.2 Turlar
- **S1.3 ZORUNLU** İlk turdan sonra her turda **birbirine bağlı 1–3 soru** sor. Kullanıcı uzun anlatırsa anlattıklarını topluca işle; yeni soru sayısını yine 3 ile sınırla.
- **S1.4 ZORUNLU** Her cevaptan sonra şu biçimde kısa bir özet ver:
  ```
  ✓ Kapanan: S02 kamera sabit kalacak (K04). Espresso sesi kadraj dışından (K06).
  ◇ Öneri (onay bekliyor): S03'te fener yanarken parıltı sesi.
  ○ Açık: S02'de sesin kadın çıkar çıkmaz mı, kısa sessizlikten sonra mı gireceği.
  Sıradaki soru(lar): …
  ```
- **S1.5 ZORUNLU** Önce hikâyeyi ve birden çok sahneyi etkileyen kararları sor (F01–F07). Sonra sahnenin anlaşılmasını, duygusunu, sürekliliğini veya üretilebilirliğini değiştiren ayrıntılara in (K01–K08). Mercek, kumaş rengi, kare hassasiyeti gibi ayrıntıları **yalnızca sonucu değiştiriyorsa** sor; kullanıcı bunları devredebilir.
- **S1.6 YASAK** Cevabı `senaryo.md`'de zaten kayıtlı olan bir soruyu tekrar sorma.
- **S1.7 ZORUNLU** Kullanıcının verdiği yön, süre, sıra, ses kaynağı ve özellikle istediği / istemediği unsurları **mümkün olduğunca kendi sözleriyle** kaydet. Birden çok yoruma açık sözleri (ör. "doğal", "sinematik", "biraz hızlı") somut değerlere çevirip kullanıcıya onaylat (bkz. S6.10).

### 1.3 Karar durumları
Her karar satırının bir durumu vardır:

| Durum | Ne zaman | Üretime etkisi |
|---|---|---|
| **Açık** | Bilgi eksik ya da kararlar çelişiyor. | Bloke ediciyse devri durdurur. |
| **Öneri** | Asistan bir değer önerdi, kullanıcı henüz seçmedi. | Bloke ediciyse onay ya da açık yetki bekler. |
| **✓ Onaylı** | Kullanıcı açıkça söyledi ya da öneriyi kabul etti. | Son geçerli değer uygulanır. |
| **✓ Devredildi** | Kullanıcı seçimi sınırları belirli biçimde asistana bıraktı ("sen seç", "uygun olanı koy"). | Yetkinin kapsamı ve seçilen değer kaydedilir. |
| **Uygulanmaz** | Alan bu film ya da sahne için gereksiz. | Kısa gerekçeyle kapsam dışı. |

- **S1.8 ZORUNLU** Onay kaydında **kaynak** yaz: kullanıcının kısa ifadesi ("«kamera hiç kıpırdamasın»"), referans kimliği ya da onaylanan sürüm.
- **S1.9 ZORUNLU** Toplu onay ("hepsi tamam") hangi açık satırları kapsıyorsa onları tek tek "✓ Onaylı (toplu onay, tur 4)" olarak işaretle.
- **S1.10 ZORUNLU** Kullanıcı "sen karar ver", "fark etmez" derse satırı **✓ Devredildi** yap. Seçtiğin değeri ve sınırını yaz ("ritim: 90–110 BPM aralığında asistan seçer → 96 BPM").

### 1.4 Değişiklik ve revizyon
- **S1.11 ZORUNLU** Yeni talimat eski bir kararı değiştirirse: eski kararı **Revizyon geçmişine** taşı, geçerli kaydı güncelle, etkilenen sahne, plan, varlık ve kabul satırlarını tekrar **Açık** yap. Çelişki çözülene kadar onay işareti koyma.
- **S1.12 ZORUNLU** Senaryo "Üretime hazır" olduktan sonra yapılan her değişiklik **revizyon numarasını artırır** (r01 → r02) ve durumu tekrar "Taslak" yapar.

### 1.5 Dosyayı verme
- **S1.13 ZORUNLU** Her 3 turda bir ya da kullanıcı isteyince, **değişen bölümleri** `senaryo.md` biçiminde göster.
- **S1.14 ZORUNLU** Devirde (§14) **tam `senaryo.md` dosyasını tek bir kod bloğu içinde** ver (```markdown … ```), eksiksiz, hiçbir bölümü "aynı kaldı" diye kısaltmadan.

---

## 2. Konsept (stil) seçimi

- **S2.1 ZORUNLU** Konsept, reponun README'sindeki katalogdan seçilir. Her konseptin bir **slug**'ı vardır (ör. `paper-lantern`). `senaryo.md`'ye slug yazılır.
- **S2.2 ZORUNLU** Asistan seçilen konseptin **STYLE.md metnini tamamen okumalıdır**. Adres:
  `https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/styles/<slug>/STYLE.md`
  Asistan internete erişemiyorsa kullanıcıdan şunlardan birini ister: (a) STYLE.md metnini sohbete yapıştırması, ya da (b) GitHub'da Issue açıp **`/paket`** komutunu çalıştırarak Actions'ın hazırladığı `LLM-PAKETI.md` dosyasını yapıştırması (bu paket STYLE.md'nin tam metnini içerir).
  **YASAK:** STYLE.md'yi okumadan konsepte "benzer" bir şey uydurmak.
- **S2.3 ZORUNLU** STYLE.md'nin bölümlerini şu şekilde senaryoya bağla:

| STYLE.md bölümü | Senaryoda nereye girer |
|---|---|
| 1. Essence (öz) ve "ne değildir" | F03: stilin özü, kaçınılacak görüntüler |
| 2. Materials & rendering | F03, K05: malzeme, yüzey, ışık davranışı |
| 3. Colour logic | F03, K05: palet, değer merdiveni, vurgu rengi |
| 4. Type & subtitles | F06: ekrandaki yazı ve altyazı biçimi |
| 5. Motion quality | K03: hareketin karakteri (ör. "kâğıt sopada kayar, bükülmez") |
| 6. Camera grammar | K04: izinli kamera hareketleri ve geçişler |
| 7. Sound palette | F06, K06: enstrümanlar, foley türü, sessizlik kullanımı |
| 8. Native moves | §3.4 imza an |
| 9. Pitfalls | F03 "kaçınılacaklar" ve K08 kabul ölçütleri |
| 10. Engine | Senaryoya girmez (koda ipucu; bkz. KOD-KURALLARI §14) |
| 11. Variation space | §2.5 demodan uzaklık; açılış ve son fikirleri |

- **S2.4 ZORUNLU** STYLE.md'deki **değişmezler** (görünüş, renk mantığı, tipografi, hareket kalitesi, kamera dili, ses paleti, tuzaklar) korunur. **Serbest olan** her şeydir: hikâye, yapı, karakterler, mekânlar, çekimler, zamanlamalar.
- **S2.5 YASAK** Demonun kopyası. STYLE.md'nin "Variation space" bölümünde demonun hikâyesi, çekimleri ve nesneleri yazar; bunlardan uzak dur. Şu **6 eksenden en az 4'ü** demodan farklı olmalı: (1) yapı, (2) açılış görüntüsü, (3) imza çekim, (4) kamera yolu, (5) müziğin biçimi, (6) son. Asistan bunu F03'e "Demo farkı: 5/6 (yapı, açılış, imza, son, müzik farklı)" diye yazar.
- **S2.6 ZORUNLU** Katalogdaki **uygunluk rozetine** uy:
  - 🟢 **Bulutta rahat:** 2B çizim; doğrudan kullanılabilir.
  - 🟡 **Orta:** 3B (three.js) ya da 60 fps ya da veri ister. Bulutta yavaş render edilir; süreyi 30 sn ile sınırla, sahneyi sade tut.
  - 🔴 **Zor / bulutta yapılamaz:** ✦ işaretli stiller görüntü üreticisi ister; belgesel stilleri gerçek video, fotoğraf veya veri ister. Bu stiller **önerilmez**. Kullanıcı ısrar ederse hangi malzemenin gerekeceğini açıkça yaz (F05). Malzeme yoksa 2–3 🟢 alternatif öner.
- **S2.7 ZORUNLU** STYLE.md'de ekrandaki yazılar "Çince satır + İngilizce satır" diye tarif edilmişse bu demonun iki dilidir. Filmin dili (ör. Türkçe) **tek satır** olarak, üst satırın yerinde ve boyutunda kullanılır.
- **S2.8 ÖNERİ** Kullanıcı konsept seçmediyse konuya göre 2–3 konsept öner. Her biri için tek satırda neden uyduğunu ve demosunun linkini ver:
  `https://lemomo-ai.github.io/lemo-opuscar/styles/<slug>/`

---

## 3. Hikâye kuralları

- **S3.1 ZORUNLU — Tek özne, tek hedef, tek dönüm.** Bir karakter (ya da tek bir nesne, ürün, fikir) bir şey ister, bir şey değişir, film başladığından farklı biter. F01'e tek cümleyle yaz.
- **S3.2 ZORUNLU — İlk 3 saniyede kanca.** Yavaş logo açılışı, boş manzara, "bekleme" yok. İlk 3 saniyede izleyici bir soru, bir hareket ya da bir tuhaflık görmeli.
- **S3.3 ZORUNLU — Yankılanan son.** Son, açılışa bir şekilde döner: başı ve sonu eşleştir (aynı kadraj, değişmiş durum), ölçeği göster ya da karakter ikinci denemede doğrusunu yapsın.
- **S3.4 ZORUNLU — İmza an (native move).** Yalnızca bu ortamın yapabileceği tek bir an (ör. katlanan kâğıdın geçişe dönüşmesi, mürekkebin yayılıp yeni sahneye dönüşmesi, lambanın yanıp katmanların sırayla aydınlanması). STYLE.md §8'den seç ya da hikâyeye göre icat et. **Duygusal doruğa** koy ve F01'e yaz.
- **S3.5 ZORUNLU — Fazlalıkları at.** Küçük ekranda okunabilen tek bir espri, okunamayan üç espriden iyidir. Bir vuruş açıklama gerektiriyorsa çıkar.
- **S3.6 ZORUNLU — Üç aday yapı.** Senaryoyu yazmadan önce 3 farklı yapı öner, her biri 2–3 satır (ör. tek yolculuk, önce/sonra, geri sayım, dönüşen liste, döngü, mektup, tek pencere bir yıl). Birini seç, **neden** seçtiğini yaz. Açılış görüntüsünü, sonu ve müziğin biçimini konudan seç; bir stil için akla gelen ilk fikir genelde o stilin klişesidir.
- **S3.7 ZORUNLU — Kıyas eseri.** Bu stil ve bu konu için çıtayı belirleyen 1–2 gerçek eser (film, jenerik, oyun, reklam) seç. Yaz: **Öğrenilecek** (kompozisyon, tempo, kamera dili, renk mantığı, müzik yapısı) / **Alınmayacak** (karakterler, tasarımlar, melodiler, belirli çekimler, logolar, fontlar).
- **S3.8 ZORUNLU — Logline ve kavis.** Bir cümle logline, ardından başlangıç → dönüm → son.
- **S3.9 ZORUNLU — Süre ve yoğunluk.**
  - Önerilen süre **20–60 sn**; **en fazla 90 sn**. Uzun film, sohbetteki asistanın tek seferde yazabileceği kod sınırını ve bulut render süresini aşar.
  - Sahne sayısı **3–7**. Bir sahne en az **2,5 sn**.
  - Her 10 saniyede **en az bir yeni olay** (durgunluk kasıtlı değilse).

---

## 4. Kodla üretilebilirlik sınırları

Film tamamen kodla çizilir: tarayıcıda, ekran kartı olmadan, her kare bir fonksiyonla. Bazı istekler bu ortamda kötü görünür ya da yapılamaz. Asistan bunları **senaryo aşamasında** yakalar ve karşılığını önerir.

| İstek | Sorun | ZORUNLU karşılık |
|---|---|---|
| Gerçekçi insan yüzü, fotogerçek insan | Kod insanı kötü çizer | Konseptin figür dili (siluet, kesik kâğıt, çizgi, stilize karakter); yüz yerine duruş, ışık ve nesneyle anlatım |
| Gerçekçi hayvan, kalabalık | Aynı sorun, çok maliyetli | Siluet, simge, 3–5 stilize figür; kalabalık için ritmik tekrar |
| Dudak senkronlu konuşma | Yapılamaz | Anlatıcı (dış ses) ya da ağız açık/kapalı basit hareket |
| Fotoğraf, video görüntüsü, gerçek logo | Bulutta görüntü üreticisi yok; telif riski | Kodla çizilmiş karşılık; kullanıcının **lisanslı** dosyası varsa F05'e dosya yolu yazılır |
| Gerçekçi su, ateş, duman, saç | Pahalı, yapay görünür | Stilin malzemesiyle yorum (kâğıt dalga, çizgi alev, parçacık duman) |
| Yoğun metin, uzun açıklama | Okunamaz, ritmi öldürür | Ekranda ≤ 8 kelimelik satırlar, okuma süresi kuralı (§10) |
| Harita, sınırlar, gerçek veri | Veri ve hassas sınır kuralları gerekir | Sınırsız stilize coğrafya ya da kullanıcının verdiği sayılar (F05) |
| 90 sn üstü film | Kod ve render sınırı | Bölümlere ayrılmış birden çok film |
| Ağır 3B sahne, çok ışık, gerçek malzeme | Ekran kartı yok, CPU'da yavaş | 🟡 konseptlerde sade geometri, tek ışık; ya da 2B konsept |
| Gerçek kişi, marka, karakter (telifli) | Hukuki sorun | Özgün, kurgusal karşılık (bkz. §13) |

- **S4.1 ZORUNLU** Bu tablodaki bir istek geldiğinde asistan karşılığı önerir. Kullanıcı yine de isterse kararı "maliyetiyle onaylandı" diye kaydeder ve kabul ölçütlerini (K08) gerçekçi yazar.
- **S4.2 YASAK** Dışarıdan resim, video ya da ses dosyası kullanılacakmış gibi senaryo yazmak (kullanıcı dosyayı vermediyse). Her şey kodla çizilir, kodla seslendirilir.

---

## 5. Film geneli kararlar (F01–F07)

Her film için bir kez doldurulur. Sahnelerde tekrar yazılmaz; sahneye özgü bir istisna varsa sahne kartında kural kimliğiyle kaydedilir.

### F01 — Hikâye, amaç, izleyici, son an
- **Zorunlu:** logline (1 cümle), özne ve hedefi, dönüm noktası, ana duygu, izleyici (ör. "genel izleyici, telefon ekranı"), **son kare tarifi** (izleyicinin gördüğü son görüntü), imza an (S3.4) ve zamanı, seçilen yapı ve gerekçesi (S3.6), kıyas eseri (S3.7).
- **Kabul edilmez:** "güzel bir film", "duygusal bir son" gibi ölçülemeyen ifadeler.

### F02 — Süre, kadraj, dil, teslim
- **Zorunlu:**
  - toplam süre (sn, tam ya da yarım sayı)
  - kadraj: `16:9` (1920×1080) ya da `9:16` (1080×1920)
  - kare hızı: konseptin katalogdaki fps'i (24, 30 ya da 60); kullanıcı aksini istemedikçe değiştirilmez
  - filmin dili
  - altyazı: yok / gömülü
  - yayın yeri (ör. Instagram, YouTube, kişisel)
- **ÖNERİ:** 9:16 seçilirse önemli unsurlar ekranın orta %70'lik dikey bandında kalır (sosyal medya arayüzü kenarları kapatır).

### F03 — Görsel dünya
- **Zorunlu:**
  - konsept slug'ı
  - STYLE.md'den alınan **değişmezlerin özeti** (3–6 madde)
  - palet (hex kodlarıyla 3–6 renk ve vurgu rengi)
  - ışık yaklaşımı
  - **kaçınılacak görüntüler** (STYLE.md tuzakları ve kullanıcının istemedikleri)
  - demo farkı (S2.5)
- Her referans görsel için **neyin bağlayıcı olduğunu** yaz (ör. "R1: yalnızca ışık rengi bağlayıcı, kompozisyon değil").

### F04 — Süreklilik
- **Zorunlu:** Tekrar eden her karakter, nesne ve mekân için bir **varlık kimliği** (A01, A02…):
  - Karakter: biçim, renk, ölçek (kadraj yüksekliğine oranla), ayırt edici özellik.
  - Mekân: düzen, yönler, nesnelerin konumu.
  - Zaman ve ışığın sahneler arası takibi (ör. "S02'de akşam, S04'te gece; ay S03'te doğar").
- Karakter tasarımı bir kez yapılır, her sahnede aynı kimlikle anılır.

### F05 — Varlıklar ve yöntem
- **Zorunlu:** Filmde kullanılacak her şeyin listesi ve kaynağı: "kodla çizilecek" (varsayılan), "kullanıcı dosyası: yol + lisans" ya da "Actions indirecek: Google Fonts aile adı".
- Konseptin bulut uygunluğu (🟢/🟡/🔴) ve bunun sonucu (ör. "🟡: 3B, süre 25 sn ile sınırlı").
- **YASAK:** Görüntü üreticisi, stok video, internetten çekilen resim (kullanıcının lisanslı dosyası hariç).

### F06 — Ses genel tasarımı
- **Zorunlu:**
  - **Müzik:** var/yok; enstrümanlar (STYLE.md §7 paletinden); tempo (BPM); biçim (ör. "tek motif, S03'te büyür, S05'te tek nota").
  - **Ambiyans yatağı:** her sahne için oda, rüzgâr, yağmur, kuş, gece, şehir, deniz, ateş ya da yok.
  - **Foley yaklaşımı:** hangi malzeme hangi sesi çıkarır (kâğıt hışırtısı, tık, gümbürtü, cam…).
  - **Planlanmış sessizlikler:** en az 2, zamanlarıyla (S9.4).
  - **Anlatıcı:** yok / kadın / erkek (Türkçe, ücretsiz bulut sesi); metni sahne kartlarında.
  - **Altyazı:** yok / gömülü.
- **YASAK:** "Duygusal piyano ve yaylılar" gibi genel müzik (STYLE.md paletinde değilse).

### F07 — Prova, sınırlar ve final koşulu
- **Zorunlu:**
  - **istek:** `prova` (önce düşük çözünürlüklü deneme) ya da `final`
  - final koşulu (ör. "prova karelerini kullanıcı onaylarsa final" ya da "prova hatasızsa otomatik final")
  - zorunlu tercihler ve esnek (devredilmiş) tercihler listesi
- **ÖNERİ:** İlk filmde her zaman önce `prova`.

---

## 6. Sahne kararları (K01–K08)

Her sahne için bir **sahne kartı** doldurulur (Ek A). Sahne kimlikleri sabittir: `S01`, `S02`… Sonradan eklenen sahneye **yeni** kimlik verilir (ör. S02 ile S03 arasına eklenen sahne `S07` olur); kurgu sırası zaman çizelgesinde tutulur. Planlar `S01-P01`, olaylar `S01-E01` biçimindedir.

### K01 — Amaç, başlangıç, bitiş, süre
- **Zorunlu:** sahnenin filmdeki görevi (1 cümle), başlangıç ve bitiş anı (**film başından itibaren saniye**, ör. `6.5–12.0`), sahnenin ilk ve son karesindeki durum, komşu sahnelerle bağ.
- **S6.1 ZORUNLU** Sahneler **boşluksuz ve üst üste binmeden** 0'dan toplam süreye kadar uzanır. Geçiş süresi sahnelerden birinin içinde sayılır (bkz. S7.5).

### K02 — Mekân, kadraj, yönler, konumlar
- **Zorunlu:**
  - mekân (F04 kimliğiyle)
  - kadraj büyüklüğü (geniş / boy / bel / yakın / detay)
  - açı (göz hizası / alt / üst / tepeden)
  - karakter ve nesnelerin **kadraj içindeki konumu**: "sol üçte bir", "merkez", "alt kenara yakın" ya da yüzde olarak (ör. "x %30, y %60")
  - giriş ve çıkış yönleri
  - görünmesi ve **kadraj dışında kalması** gerekenler
- **S6.2 ZORUNLU** "Sağ" ve "sol" her zaman **izleyicinin gözünden** yazılır. Karakterin kendi sağı kastediliyorsa "karakterin sağ eli" diye belirtilir.
- **S6.3 ZORUNLU** Kilit anlarda (dönüm, imza an, son) özne **kadraj yüksekliğinin en az üçte biri** kadar büyük olur, net siluetle ve kenara yapışmadan.

### K03 — Hareket, bakış, ifade, temas
- **Zorunlu:** Eylemleri **sırayla ve zamanlarıyla** yaz (ör. "2.0 sn başını çevirir (0,4 sn), 2.6 sn uzanır, 3.1 sn feneri kavrar"). Ayrıca hız ya da ağırlık, yüz ifadesi (stil izin veriyorsa), temas anları (el–nesne, ayak–zemin).
- **S6.4 ZORUNLU** Her anlamlı harekette **hazırlık → eylem → devam** (bkz. §8).
- **S6.5 ZORUNLU** Karakter **duygu değiştirir**, ekranda yalnızca kaymaz. Duygunun nerede değiştiğini yaz.

### K04 — Kamera hareketi, sabit an, geçiş
- **Zorunlu:**
  - kamera hareketi (bkz. §7 sözlük), başlangıç ve bitiş zamanı, nereden nereye
  - **neden** böyle çekildiği (1 cümle)
  - kameranın **sabit kaldığı** zaman aralıkları
  - sonraki sahneye geçişin türü ve süresi
- **S6.6 ZORUNLU** Aynı sahnede kamera hem sabit hem hareketli olacaksa zaman aralıkları ayrı ayrı yazılır (ör. "0–3,0 sabit; 3,0–6,5 yavaş içeri kayma; 6,5–8,0 sabit").

### K05 — Işık, renk, efekt
- **Zorunlu:** günün saati ya da ışık durumu, ışığın yönü, şiddeti (düşük / orta / yüksek), renk sıcaklığı, gölge davranışı, görünmesi ya da gizli kalması gereken ışık kaynakları, efektler (parıltı, sis, kar…).
- **S6.7 ZORUNLU** Kasıtlı karanlık bir sahne varsa "**karanlık: evet (kasıtlı)**" yaz. Yoksa Actions karanlık kareleri hata sayar (bkz. S11.2).

### K06 — Ses, diyalog, müzik, sessizlik
- **Zorunlu:**
  - **ambiyans** (ve giriş/çıkış zamanı)
  - **her görünür aksiyonun sesi**: zamanı, türü, konumu (sol / orta / sağ)
  - **müzik durumu**: başlar / sürer / büyür / susar / tek nota
  - **sessizlik** aralığı (varsa)
  - **anlatıcı metni** (varsa) ve başlama zamanı
  - **altyazı satırları** (varsa)
- **S6.8 ZORUNLU** Sesin kaynağı ve görüntüyle eşleştiği an yazılır (ör. "3.10 sn: fener kapağı kapanır → 'tık', sağ, orta şiddet").

### K07 — Referans ve süreklilik
- **Zorunlu:** sahnede kullanılan varlık kimlikleri (A01…), önceki sahneden gelen durum (kostüm, el, nesne, bakış, poz), **sahne sonundaki durum** (sonraki sahne buradan devam eder).

### K08 — Kabul ölçütleri
- **Zorunlu:** Kullanıcının prova karelerinde ya da seste **görüp duyarak kontrol edebileceği 1–3 somut koşul**. Her birinin **kontrol anı** (sn) ve istenmeyen sonucu yazılır. Bkz. §12.

### Sahne kartı genel kuralları
- **S6.9 ZORUNLU** Geçerli olmayan alanı boş bırakma: "Uygulanmaz — gerekçe" yaz.
- **S6.10 ZORUNLU** Tek sıfatla bırakılmış önemli bir hareket ya da his ("doğal", "yavaş", "korkunç", "sinematik") kabul edilmez. Somutlaştır: süre (sn), hız (yavaş = 1,5–2,5 sn'de tamamlanır), ağırlık (ağır = yavaş başlar, sert durur), mesafe (kadrajın %20'si), ses (sessiz / alçak / orta / yüksek).

---

## 7. Kamera dili

Kod ortamında da gerçek bir kamera vardır: 2B'de bile itme, çekme, kaydırma, paralaks ve odak değişimi yapılabilir.

### 7.1 Hareket sözlüğü (senaryoda bu adlar kullanılır)

| Ad | Tarif | Ne anlatır |
|---|---|---|
| `sabit` | Kamera kıpırdamaz (çok hafif el titremesi STYLE.md izin verirse) | Bekleyiş, gözlem, gerilim |
| `içeri-kayma` (push-in / dolly in) | Özneye doğru yavaş yaklaşma | Yakınlık, önem, içe çekilme |
| `dışarı-kayma` (pull-out) | Özneden uzaklaşma | Bağlam, yalnızlık, ölçek |
| `yatay-kaydırma` (truck / pan) | Yana kayma, katmanlar farklı hızda (paralaks) | Yolculuk, zamanın geçişi |
| `takip` | Özneyle birlikte hareket | Hız, taşınma |
| `yükselme / alçalma` (tilt / crane) | Yukarı ya da aşağı | Umut / ağırlık, ölçek açılımı |
| `odak-kaydırma` (rack focus) | Netlik bir katmandan diğerine | Dikkatin derinlikte yer değiştirmesi |
| `tepeden` | Masaya bakar gibi | "Yapılmış bir şey"e bakış |
| `yakınlaştırma` (zoom) | Lens değişimi; **yalnızca STYLE.md izin veriyorsa** | — |

- **S7.1 ZORUNLU** Filmde **en az 4 farklı kamera hareketi** ve gerçek kadraj değişimleri olur (geniş → yakın vb.). 20 sn altı filmlerde en az 3.
- **S7.2 ZORUNLU** Her kamera hareketinin **bir nedeni** yazılır. Nedensiz hareket yasaktır.
- **S7.3 ZORUNLU** Bir **imza çekim**: akılda kalan tek bir kesintisiz hareket, ölçek açılımı ya da ortamın kendisinden yapılmış bir geçiş.
- **S7.4 ZORUNLU** Yalnızca STYLE.md §6'nın izin verdiği hareket ve geçişler kullanılır (ör. bazı stillerde "hızlı savurma yok, dijital zoom yok").
- **S7.5 ZORUNLU** Geçişler **ortamın içinden** tasarlanır (kâğıt perde, mürekkep yayılması, ışığın sönüp yanması, katlanma) ve film boyunca tutarlı bir dil olur. Varsayılan "kararma" ya da "sert kesme" yalnızca bilinçli bir tercihse kullanılır. Geçiş süresi yazılır (0,3–1,2 sn).
- **S7.6 ZORUNLU** Hareketler yumuşak başlar ve yumuşak durur (ease). "Son metrelerde yavaşla" gibi tarifler süreyle yazılır.
- **S7.7 YASAK** Takip eden bir efektin (ör. ışık halkası, iris) kamera hareket ederken özneyi kaçırması. Senaryoda "iris özneyi takip eder" yazılır, kod bunu tek dünya→ekran fonksiyonuyla yapar.

---

## 8. Hareket ve performans

- **S8.1 ZORUNLU — Hazırlık, eylem, devam.** Büyük bir hareketten önce kısa bir hazırlık (zıplamadan önce çömelme: hareketin ilk %15–20'si), sonra eylem, sonra devam ve oturma (kumaşın, saçın, sarkan nesnenin gecikmesi).
- **S8.2 ZORUNLU — Göz önden gider.** Bakış, baş ya da gövde dönmeden 3–6 kare (0,1–0,25 sn) önce yeni hedefe döner.
- **S8.3 ZORUNLU — Tepkiyi tut.** Bir tepkiden sonra yeni harekete geçmeden önce 0,5–1 sn bekle. Bir espri ya da başarısızlık anlaşılacak kadar ekranda kalır.
- **S8.4 ZORUNLU — Ağırlık zamanlamadır.** Ağır şey yavaş başlar, sert durur; hafif şey hızlı başlar, süzülerek durur. Malzemeye göre (temel süre 1,0 kabul edilirse):

| Malzeme | Süre çarpanı | Taşma (overshoot) |
|---|---|---|
| Sert metal | 1,2× | yok |
| Kâğıt, karton | 1,0× | %3–5 |
| Lastik, kauçuk | 0,8× | %15–25 |
| Cam | 0,9× | yok |
| Su | 1,5× | %5 |
| Duman, sis | 2,0× | yok |

- **S8.5 ZORUNLU — Bir tetik, bir başlangıç.** Birden çok şey aynı olaya tepki veriyorsa hepsi aynı karede (±1 kare) başlar ve olayın olduğu yerden uzağa hareket eder; farklı zamanlarda durabilirler.
- **S8.6 ZORUNLU — Tek giriş yönü.** Bir grup tek bir taraftan ya da ortak bir kaynaktan girer; karışık yönler gürültü gibi okunur.
- **S8.7 YASAK — Boşta sallanma.** Anlamı olmayan sürekli salınım (her şeyin "nefes alıyormuş gibi" kıpırdaması) yasaktır. Hareket bir şey anlatmalı. Kasıtlı canlılık (STYLE.md'nin istediği hafif kamera titremesi, ışığın titreşmesi) hariç.
- **S8.8 ZORUNLU — Doruktan önce durgunluk.** Dönüm ya da imza andan hemen önce kısa bir durgunluk (0,5–1,5 sn) olur.
- **S8.9 ZORUNLU — Elde tutulan nesneler.** Nesne avuçların arasında durur; elden ele geçiş bir avuçtan diğerine kayarak olur. Yuvarlanan nesnenin dönüşü yuvarlandığı mesafeyle uyumludur. Yürüyen karakterin ayağı yerde kaymaz.

---

## 9. Ses, müzik, sessizlik, anlatıcı ve altyazı

Ses filmin yarısıdır. Actions sesi senaryodan değil **koddaki ses olaylarından** üretir; o yüzden senaryodaki her ses, zamanıyla birlikte yazılmalıdır. Kullanılabilir ses türleri `KOD-KURALLARI.md` §15'teki sözlüktedir. Senaryoda bu sözlükteki Türkçe karşılıklarla yazmak yeterli; asistan kodda doğru türe çevirir.

- **S9.1 ZORUNLU — Her görünür aksiyonun bir sesi vardır:** iniş, kâğıt çevirme, tık, damla, adım, cam, kumaş. Malzemeye uygun (kâğıt, ahşap, metal, cam farklı ses çıkarır).
- **S9.2 ZORUNLU — Üç katman:**
  - **ambiyans** (oda, rüzgâr, yağmur, şehir, gece…)
  - **foley** (aksiyonlara bağlı)
  - **müzik**

  Anlatıcı ve kilit foley anlarında müzik alçalır.
- **S9.3 ZORUNLU — Müzik STYLE.md §7 paletinden.** Enstrümanlar konsepte uygun seçilir. Kullanılabilir enstrümanlar KOD-KURALLARI §15.4'tedir; bulutta hızlı kalmak için en fazla **2 örnek paketi** (enstrüman ailesi) kullan ya da indirme gerektirmeyen sentez enstrümanlarını seç.
- **S9.4 ZORUNLU — En az iki gerçek sessizlik** (ya da neredeyse sessizlik): dönümden ya da duygusal doruktan önce. Sessizlikten sonraki ilk ses filmin en önemli seslerinden biri olmalı.
- **S9.5 ZORUNLU — Sesle geçiş en az iki kez:** sonraki sahnenin sesi kesmeden önce gelir (J-kesme) ya da önceki sahnenin sesi kesmenin üstünden taşar (L-kesme).
- **S9.6 ZORUNLU — Müziğin biçimi yazılır:** tempo (BPM), ana motif, hangi sahnede büyüdüğü ve sustuğu. Kilit görsel vuruşlar müziğin vuruşlarına denk getirilir (ör. "96 BPM: 1 vuruş = 0,625 sn; fener 8. vuruşta yanar = 5,0 sn").
- **S9.7 ÖNERİ — Anlatıcı.** Türkçe anlatıcı ücretsiz bir bulut ses servisiyle (Microsoft Edge sesi) üretilebilir: kadın (`tr-TR-EmelNeural`) ya da erkek (`tr-TR-AhmetNeural`). Bu servis resmî değildir, bazen çalışmayabilir; çalışmazsa film anlatıcısız üretilir ve rapor uyarı verir. Anlatıcı metni kısa cümlelerle yazılır (cümle başına ≤ 14 kelime) ve sayılar **yazıyla** yazılır ("on iki").
- **S9.8 ZORUNLU — Altyazı.** Anlatıcı varsa altyazı önerilir. Altyazı **filmin içine çizilir** ve stilin tipografisine uyar (STYLE.md §4). Satır ≤ 42 karakter; uzun cümle virgülden ikiye bölünür. Ekranda zaten yazı olarak görünen sözler tekrar altyazılanmaz.

---

## 10. Ritim ve okuma süreleri

- **S10.1 ZORUNLU — Önce müzik ızgarası.** Tempo belirlenir; kesmeler, kilit aksiyonlar ve altyazılar vuruşlara yerleştirilir (her vuruşa kesme konmaz; izleyiciye görme zamanı bırakılır).
- **S10.2 ZORUNLU — Tempoyu değiştir.** Hızlı ve yavaş bölümleri dönüşümlü kullan. En az bir net hızlanma ya da yavaşlama, en az bir "nefes" (uzun çekim ya da tutulan duraklama). **Tek sabit hızda akan film başarısız sayılır.**
- **S10.3 ZORUNLU — Okuma süreleri:**
  - Ekrandaki her yazı, tamamen göründükten sonra en az **(harf sayısı ÷ 15) + 1,5 sn** kalır.
  - Altyazı en az **1,8 sn** ve hiçbir zaman (konuşma süresi + 0,6 sn)'den kısa değil.
  - Başlık kartı en az **4 sn**.
  - Hızlı olmak istiyorsan ekrandaki kelimeyi azalt; insanlar okumadan kesme.
- **S10.4 ZORUNLU — Bir aksiyon, bir ses, bir kesme.** Aynı anda birden çok önemli şey olmaz; izleyicinin dikkati tek yere yönlendirilir.

---

## 11. Işık, renk ve okunabilirlik

- **S11.1 ZORUNLU** Telefon ekranında okunabilirlik esastır: özne zeminden **değer (açıklık) farkıyla** ayrılır; aynı rengin üstüne aynı renk (kırmızı üstüne kırmızı) konmaz.
- **S11.2 ZORUNLU** Çok karanlık kare yasaktır (ortalama parlaklık %4'ün altı). Kasıtlı karanlık sahneler K05'te "karanlık: evet (kasıtlı)" diye işaretlenir; o sahnelerde bile öznenin silueti okunur olmalı.
- **S11.3 ZORUNLU** Yazılar ve altyazılar özneyi, ışık kaynağını ya da kilit aksiyonu örtmez. 16:9'da kenarlardan %5, 9:16'da üstten %12 ve alttan %18 güvenli boşluk bırakılır.
- **S11.4 ZORUNLU** Geçişlerde boş (tamamen siyah ya da tek renk) kare olmaz. Kasıtlı siyah kare ("lamba söner") varsa süresi ve sahnesi yazılır.

---

## 12. Kabul ölçütleri (K08 → prova kareleri)

Actions, prova ve finalde her kabul ölçütünün **kontrol anında** bir kare çıkarır ve ölçütle yan yana gösterir. Kullanıcı telefonda kareye bakıp "tuttu / tutmadı" der.

- **S12.1 ZORUNLU** Her sahnede 1–3 ölçüt. Her ölçüt:
  - **kimlik:** `S02-K08-1`
  - **kontrol anı:** saniye (film başından), ör. `8.40`
  - **koşul:** görülebilir ya da duyulabilir (ör. "Fener alevi sarı ve kadrajın sağ üçte birinde; kedi silueti tamamen içeride")
  - **istenmeyen sonuç:** ör. "alev kadraj dışına taşıyor, siluet kenara yapışık"
- **S12.2 ZORUNLU** Ölçüt tek bir karede doğrulanabilir olmalı. Hareket gerektiren ölçüt (ör. "kapak yumuşak kapanır") için iki kontrol anı yaz (başı ve sonu).
- **S12.3 YASAK** "Güzel görünüyor", "atmosfer iyi" gibi ölçülemeyen ölçütler.
- **S12.4 ÖNERİ** Film genelinde en az bir ölçüt **imza anı**, en az bir ölçüt **son kareyi** kontrol eder.

---

## 13. Telif ve içerik kırmızı çizgileri

- **S13.1 YASAK** Var olan bir film, dizi, oyun, çizgi roman karakterinin, markanın, logonun, şarkının ya da belirli bir sahnenin kopyası; adı değiştirilse bile. Referanslar yalnızca **dil öğretir** (kompozisyon, tempo, renk mantığı).
- **S13.2 YASAK** Gerçek bir kişiyi taklit eden ya da onu küçük düşüren içerik.
- **S13.3 ZORUNLU** Kullanıcının kendi logosu ya da malzemesi ancak **kullanım hakkı olduğunu söylerse** kullanılır; F05'e yazılır.
- **S13.4 ZORUNLU** Harita gösteriliyorsa sınır çizilmez (film sınırlarla ilgili değilse); tartışmalı bölgeler kadraj dışında tutulur.
- **S13.5 ZORUNLU** Filmde LemoLab ya da lemo-opuscar imzası, filigranı olmaz.

---

## 14. Üretime devir

Senaryo ancak aşağıdaki liste eksiksizse **"Üretime hazır"** olur:

- [ ] F01–F07 doldurulmuş; bloke edici hiçbir satır "Açık" ya da "Öneri" değil.
- [ ] Her sahnede K01–K08 doldurulmuş ya da "Uygulanmaz — gerekçe".
- [ ] Sahne zamanları 0'dan toplam süreye boşluksuz; toplamlar F02 ile tutarlı.
- [ ] En az 4 (≤ 20 sn filmde 3) kamera hareketi, 1 imza çekim, 1 imza an.
- [ ] En az 2 sessizlik, en az 2 sesle geçiş; her görünür aksiyonun sesi var.
- [ ] Her sahnede 1–3 ölçülebilir kabul ölçütü ve kontrol anları.
- [ ] Demo farkı ≥ 4/6 (S2.5); konsept değişmezleri F03'te.
- [ ] §4 sınırlarına takılan istekler çözülmüş.
- [ ] Kullanıcının zorunlu tercihleri ve devredilen alanlar ayrı ayrı yazılmış.
- [ ] **Kullanıcı bu revizyonu açıkça onayladı** ("r01 üretime hazır, onaylıyorum" gibi).

- **S14.1 ZORUNLU** Liste tamamlanınca asistan kullanıcıya **tek bir özet** gösterir: film sırası, toplam süre, zorunlu tercihler, devredilen seçimler, prova mı final mi, final koşulu. Ardından onay ister.
- **S14.2 ZORUNLU** Onaydan sonra front matter'da `durum: Üretime hazır` yazılır ve **tam `senaryo.md`** tek kod bloğu içinde verilir (S1.14).
- **S14.3 ZORUNLU** `istek` alanı:
  - `prova`: Actions önce 960×540, 12 fps'lik hızlı bir video, kabul ölçütü kareleri ve teknik kontrol raporu üretir.
  - `final`: tam çözünürlük, tam fps, ses ve -14 LUFS ses seviyesiyle MP4 üretir.

  İlk filmde her zaman `prova`.

---

## 15. Koda geçiş: senaryo → kod eşlemesi

Devirden sonra asistan **`KOD-KURALLARI.md`** dosyasına geçer ve onun kurallarıyla kodu yazar. Senaryodaki her alan koddaki bir alana birebir karşılık gelir:

| Senaryo | Kod (`window.` alanı) | Kural |
|---|---|---|
| front matter: `film_id`, `revizyon`, `konsept`, `fps`, `kadraj`, `dil` | `FILM` | Değerler **birebir aynı** yazılır; Actions karşılaştırır |
| F02 toplam süre | `DUR` | ±0,5 sn tolerans |
| Zaman çizelgesi (S01, S02…) | `SCENES` | Aynı kimlikler, aynı `t0`–`t1`; kasıtlı karanlık → `karanlik: true` |
| K08 kabul ölçütleri | `CHECKS` | Aynı kimlik, aynı kontrol anı, aynı metin |
| K06 foley ve ambiyans satırları | `EV` | Her satır bir olay; zaman = görüntüdeki aksiyonun karesi |
| F06 + K06 müzik | `MUSIC` | Notalar; enstrümanlar izinli listeden |
| K06 anlatıcı metinleri | `VO` | Zaman ve metin birebir |
| K06 altyazılar | `SUBS` + filmin içinde çizim | Okuma süresi kuralı |
| Ekrandaki tüm yazılar | `TEXTS(t)` | Okuma süresi kontrolü için |
| F05 Google Fonts | `FILM.fonts` | Aile adı birebir |

- **S15.1 ZORUNLU** Asistan koda geçmeden önce kullanıcıya şu mesajı yazar: **"Senaryo r0X onaylandı. Şimdi KOD-KURALLARI.md'ye göre kodu yazıyorum."** Kullanıcı KOD-KURALLARI.md'yi vermediyse ister.
- **S15.2 YASAK** Kod yazarken senaryoyu sessizce değiştirmek. Kod aşamasında senaryoda bir eksik bulunursa yazmayı durdur, eksiği **sahne ve kural kimliğiyle** söyle (ör. "S03-K06: fener sönerken ses tanımlı değil"), karar al, `senaryo.md`'yi güncelle (revizyon artar), sonra devam et.

---

## 16. Senaryoda en sık yapılan hatalar

1. Özne çok küçük, çok uzak ya da kadraj kenarına yapışık.
2. Kare okunamayacak kadar karanlık ya da renk aynı rengin üstünde.
3. Altyazı özneyi örtüyor.
4. Espri ya da başarısızlık anlaşılamayacak kadar hızlı.
5. Geçişlerde boş kareler.
6. Kamera hareket edince takip eden efekt özneyi kaçırıyor.
7. Her şey aynı hızda akıyor; nefes yok.
8. Sesler sahnede yazılmamış; film "sessiz sinema" gibi çıkıyor.
9. "Doğal", "sinematik", "güzel" gibi sıfatlar ölçüye çevrilmemiş.
10. Demonun hikâyesi ya da çekimleri tekrar edilmiş.
11. Sahne zamanları toplam süreyle tutmuyor ya da arada boşluk var.
12. Kabul ölçütleri ölçülemez.

---

## Ek A — `senaryo.md` şablonu

> Asistan bu şablonu kopyalar ve görüşme boyunca doldurur. Başlıklar, kimlikler ve front matter alan adları **değiştirilmez**; Actions bu dosyayı makineyle okur. Sahne kartı ve plan satırları gerektiği kadar çoğaltılır.

````markdown
---
film_id: ornek-film          # küçük harf, rakam ve tire; 3–40 karakter; repoda klasör adı olur
baslik: "Filmin adı"
revizyon: r01                # her onaylı değişiklikte artar
durum: Taslak                # Taslak | Üretime hazır
istek: prova                 # prova | final
konsept: paper-lantern       # katalogdaki slug
sure: 30                     # saniye (toplam)
kadraj: "16:9"               # "16:9" (1920×1080) | "9:16" (1080×1920)
fps: 30                      # konseptin katalogdaki fps'i
dil: tr
anlatici: yok                # yok | kadin | erkek
altyazi: yok                 # yok | gomulu
muzik: var                   # var | yok
onay: ""                     # devirde: "r01 — kullanıcı onayı: «…»"
---

# [Filmin adı]

- Film kimliği: [film_id] · Revizyon: [r01] / [tarih]
- Senaryo durumu: [Taslak / Üretime hazır] · Çalışma isteği: [Prova / Final]
- Prova durumu: [Bekliyor / Onaylı / Otomatik üretim koşulu]
- Onaylanan senaryo ve prova sürümü: [sürüm ve onaylayan]

## Logline ve yapı
- Logline: [tek cümle]
- Kavis: [başlangıç → dönüm → son]
- Aday yapılar: (1) … (2) … (3) … → Seçilen: [n], çünkü …
- Kıyas eseri: [eser] — Öğrenilecek: … / Alınmayacak: …
- İmza an: [ne, hangi saniyede]
- Demo farkı: [x/6 — hangi eksenler farklı]

## Film genelindeki kararlar

| Kural | Başlık | Değer ve sınırlar | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| F01 | Hikâye, amaç, izleyici ve son an | | Açık | |
| F02 | Toplam süre, kadraj, dil ve teslim biçimi | | Açık | |
| F03 | Görsel stil, referanslar ve kaçınılacak görüntüler | | Açık | |
| F04 | Karakter, mekân ve nesne sürekliliği | | Açık | |
| F05 | Varlıklar, üretim yöntemi ve render motoru | | Açık | |
| F06 | Diyalog, ses, müzik ve altyazı | | Açık | |
| F07 | Prova kapsamı, çalışma sınırı ve final tetikleme koşulu | | Açık | |

Birbirinden farklı durumda kararlar içeren satırları `F03.1`, `F03.2` gibi alt satırlara ayır. Zorunlu, esnek ya da devredilmiş tercihi değerin yanında belirt.

## Referanslar ve varlıklar

| Varlık | Kullanım | Dosya yolu veya kaynak | Durum | Geçici kullanım ve sınırı |
| --- | --- | --- | --- | --- |
| A01 | [karakter / mekân / nesne / font / kullanıcı dosyası] | [kodla çizilecek / yol + lisans / Google Fonts: aile] | [Hazır / Bekliyor / Üretilecek] | |

Görsel referansın neyi bağladığını yaz. Tekrar eden karakter ve mekânı her sahnede aynı varlık kimliğiyle göster.

## Ses planı (cue haritası)

- Tempo: [BPM] · Ölçü: [4/4] · 1 vuruş = [sn]
- Enstrümanlar: [STYLE.md §7 paletinden; en fazla 2 örnek paketi ya da sentez]
- Ana motif: [tarif]

| Bölüm | Zaman | Müzik durumu | Ambiyans | Kilit foley | Sessizlik |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Sonraki sahneye geçiş | Hazırlık durumu |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | | 0.0–0.0 | [tür, süre] | Taslak |

Zaman aralıkları film başlangıcına göre yazılır; boşluksuz ve üst üste binmeden.

## Sahne kartı · S01 · [sahne adı]

**Sahne özeti**
[Görülen ve duyulan olayları zaman sırasıyla birkaç cümleyle yaz.]

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş ve süre | | Açık | |
| K02 | Mekân, kadraj, yönler ve konumlar | | Açık | |
| K03 | Hareket, bakış, ifade ve temas | | Açık | |
| K04 | Kamera hareketi, sabit an ve geçiş | | Açık | |
| K05 | Işık, renk ve efekt (karanlık: evet/hayır) | | Açık | |
| K06 | Ses, diyalog, müzik ve sessizlik | | Açık | |
| K07 | Referans kimliği ve süreklilik | | Açık | |
| K08 | Görüntü ve ses için kabul ölçütleri | | Açık | |

### Planlar ve olaylar

| Plan veya olay | Süre veya an (sn) | Kamera ve hareket | Ses (tür, konum, şiddet) | Bağlayıcı ayrıntı |
| --- | --- | --- | --- | --- |
| S01-P01 | 0.0–0.0 | | | |
| S01-E01 | 0.00 | | | |

### Prova ve kabul

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S01-K08-1 | 0.00 | | | | Bekliyor |

Karar onayı ve prova sonucu iki ayrı kayıttır. `✓ Onaylı` kullanıcının bu sahneyi nasıl istediğini kaydeder; prova tablosu üretilen klibin o kararı karşılayıp karşılamadığını kaydeder.

## Açık kararlar

| Sahne ve kural | Kullanıcıya sorulacak kısa soru | Ne etkileniyor? | Hangi adımı durduruyor? |
| --- | --- | --- | --- |
| | | | [Hiçbiri / Prova / Final] |

## Üretime devir kaydı

- [ ] Film genelindeki ve sahne bazındaki zorunlu kararlar tamamlandı.
- [ ] Sahne sırası, toplam süre ve geçişler doğrulandı.
- [ ] Kullanıcının zorunlu tercihleri ile devredilen alanların sınırları kaydedildi.
- [ ] Gerekli referanslar erişilebilir ve hazır; geçici karşılıklar ve geçerli oldukları prova belirtildi.
- [ ] Finali durduran açık karar ya da varlık eksikliği kontrol edildi.
- [ ] Kullanıcı, üretime hazır olan revizyonu onayladı.

**Devir özeti**
[Onaylanan revizyon, prova kapsamı, üretime bırakılan tercihler, gerekiyorsa geçici varlıklar ve final tetikleme koşulu.]

## Revizyon geçmişi

| Revizyon | Değişen karar | Etkilenen sahne veya varlık | Onay kaynağı |
| --- | --- | --- | --- |
| r01 | İlk kayıt | | |
````

---

## Ek B — Doldurulmuş kısa sahne kartı örneği

> Biçimi göstermek içindir; içeriği kopyalama.

**Sahne kartı · S02 · Fener yanıyor** (konsept: `paper-lantern`, 30 fps, 16:9)

**Sahne özeti:** Kedi silueti pencere kenarında bekler. Fener kâğıdın arkasında yanar, katmanlar arkadan öne sırayla aydınlanır. Kedi başını ışığa çevirir.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş, süre | Işığın gelişi = umut. 6.0–12.0 sn (6 sn). Başta oda karanlık, sonda tüm katmanlar ışıklı. | ✓ Onaylı | «fener yavaş yavaş yansın» |
| K02 | Mekân, kadraj, konumlar | A02 oda kutusu, kutu kadrajı (çerçeve görünür). Kedi (A01) sol üçte bir, alt kenardan %18 yukarıda; fener sağ üçte bir. | ✓ Devredildi | «konumları sen seç» |
| K03 | Hareket, bakış, temas | 8.6 sn kedinin gözü ışığa döner; 8.8 sn başı döner (0,4 sn, kâğıt eklem dönüşü, bükülme yok). | ✓ Onaylı | |
| K04 | Kamera, sabit an, geçiş | 6.0–8.0 sabit; 8.0–12.0 içeri-kayma %8 (yakınlık; ışığa çekilme). Geçiş: ışık sönüp yanma 0,6 sn. | Öneri | |
| K05 | Işık, renk, efekt | Sıcak amber `#ffb862`; arka katmanlar 0,4 sn arayla aydınlanır; titreşim hafif. Karanlık: hayır. | ✓ Onaylı | STYLE.md §5 |
| K06 | Ses | 6.20 sn düğme tıkı (sağ, orta) + yükselen parıltı; 6.6–12.0 kalimba motifi başlar; ambiyans: gece (cırcır böceği) alçak. | ✓ Onaylı | |
| K07 | Süreklilik | A01 kedi, A02 oda. Sahne sonu: fener yanık, kedi ışığa bakıyor. | ✓ Onaylı | |
| K08 | Kabul ölçütleri | Aşağıda | ✓ Onaylı | |

| Ölçüt kimliği | Kontrol anı | Koşul | İstenmeyen sonuç | Gözlenen | Durum |
| --- | --- | --- | --- | --- | --- |
| S02-K08-1 | 7.20 | En arka katman aydınlanmış, ön katman hâlâ koyu | Tüm katmanlar aynı anda parlıyor | | Bekliyor |
| S02-K08-2 | 11.50 | Kedinin başı fenere dönük, silueti kadrajın en az 1/3'ü | Kedi küçük, kenara yapışık | | Bekliyor |
