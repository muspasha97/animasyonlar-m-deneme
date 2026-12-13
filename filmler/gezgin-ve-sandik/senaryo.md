---
film_id: gezgin-ve-sandik
baslik: "Ormanın Kalbindeki Sandık"
revizyon: r02
durum: Üretime hazır
istek: prova
konsept: pixel-rpg
sure: 14
kadraj: "16:9"
fps: 24
dil: tr
anlatici: yok
altyazi: var
muzik: var
ses_stili: stilize
onay: "r02 — hata düzeltmesi: eksik eo içe aktarması eklendi"
---

# Ormanın Kalbindeki Sandık

- Film kimliği: gezgin-ve-sandik · Revizyon: r02 / 2026-12-01
- Senaryo durumu: Üretime hazır · Çalışma isteği: Prova
- Prova durumu: Prova
- Onaylanan senaryo ve prova sürümü: r02 — hata düzeltmesi

## Logline ve yapı
- Logline: Kızıl atkılı küçük bir piksel gezgin sabah köyünden ayrılır, güneş huzmeli kadim ormandan geçer ve yosunlu bir açıklıkta eski bir hazine sandığını açar.
- Kavis: köy kapısından çıkış (merak) → derin ormanda parıltı izi (keşif) → açıklıkta kadim sandığın açılması (ödül).
- Aday yapılar: (1) Üç duraklı yatay RPG yolculuğu: köy → orman → hazine. (2) Üstten harita turu. → Seçilen: 1, çünkü karakterin 8 fps yürüyüşünü, portreli diyalog kutusunu ve katmanlı paralaksı 14 saniyede en net biçimde taşıyor.
- Kıyas eseri: 16-bit konsol RPG'lerinin diyalog kutusu ve paralaks yan kaydırma grameri — Öğrenilecek: indeksli palet ışığı, Bayer titreşimi, portre oyunculuğu. / Alınmayacak: mevcut oyun adları, karakterler veya melodiler.
- İmza an: 11.50 sn — sandık kapağı açılır, Bayer titreşimli altın ışık huzmesi yükselir, korunan altın emanet döner ve zafer fanfarı çalar.
- İmza çekim: S03-P01 — açıklıkta kilitli kadrajda sandığın açılıp palet ışık tablosunu ısıtması.

## Vuruş tablosu

| Vuruş | Zaman (sn) | Görülen | Duygu | Ses |
| --- | --- | --- | --- | --- |
| Kanca | 0.0–1.0 | Taş köy evinin oymalı kapısı açılır, kızıl atkılı gezgin yola çıkar | merak, tazelik | kapı gıcırtısı, sabah kuşları, köy ezgisi |
| Kurulum | 1.0–4.5 | Gezgin köy yolu boyunca yürür, diyalog kutusunda portre belirir | sıcaklık, yola koyulma | adımlar, metin tıkları, mozaik geçiş |
| Tırmanış | 4.5–9.5 | Derin orman, diyagonal Bayer ışık huzmeleri, yapraklar; 7.1'de [!] balonu | gizem, beklenti | rüzgâr, orman teması, pop, adımlar |
| Durgunluk | 9.5–11.5 | Gezgin yosunlu açıklıktaki sandığa yaklaşır ve elini uzatır | gerilim, nefes tutma | sakin akor, sandık mandalı tıkı |
| Doruk / imza an | 11.5–13.0 | Sandık açılır; altın parıltılar yükselir, gezgin dönen altın emaneti kaldırır | sevinç, hayranlık | gıcırtı, parıltı, ding, zafer fanfarı |
| Çözülme ve yankı | 13.0–14.0 | Portre gülümser, altın ışık açıklığı ısıtır | tamamlanma | fanfar son akoru, kuşlar |

## Film genelindeki kararlar

| Kural | Başlık | Değer ve sınırlar | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| F01 | Hikâye, amaç, izleyici ve son an | Küçük bir yolculuk ve keşif duygusu; genel izleyici. Son kare: açıklıkta açık hazine sandığı, gezgin altın emaneti başının üstünde tutuyor, altta gülen portreli mavi RPG diyalog kutusu. | ✓ Devredildi | kullanıcı isteği |
| F02 | Toplam süre, kadraj, dil ve teslim biçimi | 14 sn · 16:9 (1920×1080) · 24 fps · dil tr · altyazı var (RPG diyalog kutusu) · teslim MP4 | ✓ Devredildi | kullanıcı isteği |
| F03 | Görsel stil, referanslar ve kaçınılacak görüntüler | pixel-rpg: 320×180 yerel piksel, ×6 en-yakın-komşu ölçekleme, 32 renkli indeksli palet, 4×4 Bayer titreşimi, 1-px koyu mürekkep kontur (#181425). Korunan renkler: indeks 30 kızıl atkı (#e43b44) ve indeks 31 parlak altın (#fee761). Kaçınılacak: alfa geçişi, yumuşak gradyan, tarama çizgisi, gren. Renk senaryosu: S01 sıcak sabah mavisi → S02 derin orman yeşili ve güneş huzmeleri → S03 altın ışıkla aydınlanan yosunlu açıklık. | ✓ Devredildi | STYLE.md §1–§3 |
| F04 | Karakter, mekân ve nesne sürekliliği | A01 küçük gezgin (kapüşonlu, sırt çantalı, korunan kızıl atkılı, 26 px); A02 köy (taş evler, çeşme, tabela); A03 orman (katmanlı çam/meşe, mantarlar, güneş huzmeleri); A04 hazine sandığı (demir çemberli meşe sandık + dönen altın emanet). Işık: hep sol üstten (3 tonlu gölgeleme). | ✓ Devredildi | |
| F05 | Varlıklar, üretim yöntemi ve render motoru | Her şey kodla çizilir (Canvas2D üzerinde 320×180 indeksli çerçeve tamponu). 🟢. Özgün 5×7 piksel yazı tipi (Türkçe karakterli). | ✓ Devredildi | |
| F06 | Diyalog, ses, müzik ve altyazı | Sesli anlatıcı yok; 16-bit RPG diyalog kutusu + .srt altyazı. Ambiyans: kuş, rüzgâr. Foley: adım, kapı gıcırtısı, mandal tıkı, metin tıkları, pop, whoosh, parıltı, ding. Müzik: 120 BPM çiptun (synth:pluck, synth:lead, synth:pad, synth:bass, synth:bell, synth:tick). | ✓ Devredildi | STYLE.md §7 |
| F07 | Prova kapsamı, çalışma sınırı ve final tetikleme koşulu | istek: prova; hatasızsa final. | ✓ Devredildi | |

## Referanslar ve varlıklar

| Varlık | Kullanım | Dosya yolu veya kaynak | Durum | Geçici kullanım ve sınırı |
| --- | --- | --- | --- | --- |
| A01 | Küçük gezgin (8 fps yürüyüş + 32×32 portre) | kodla çizilecek | Üretilecek | — |
| A02 | Köy kapısı ve yol sahnesi | kodla çizilecek | Üretilecek | — |
| A03 | Fısıltılı orman katmanları | kodla çizilecek | Üretilecek | — |
| A04 | Eski hazine sandığı ve altın emanet | kodla çizilecek | Üretilecek | — |

## Ses planı (cue haritası)

- Tempo: 120 BPM · Ölçü: 4/4 · 1 vuruş = 0.50 sn
- Enstrümanlar: synth:pluck, synth:lead, synth:pad, synth:bass, synth:bell, synth:tick — indirme yok
- Ana motif: C5–E5–G5–E5 (köy) → D5–F5–A5–E5 (orman) → C5–E5–G5–C6 (hazine fanfarı)

| Bölüm | Zaman | Müzik durumu | Ambiyans | Kilit foley | Sessizlik |
| --- | --- | --- | --- | --- | --- |
| S01 | 0.0–4.5 | köy ezgisi (0.4'ten) | sabah kuşları | kapı gıcırtısı 0.25, adımlar, metin tıkları, mozaik whoosh 4.5 | — |
| S02 | 4.5–9.5 | orman teması | orman rüzgârı | adımlar, ünlem pop 7.1, metin tıkları, mozaik whoosh 9.5 | — |
| S03 | 9.5–14.0 | dingin pad → 11.5 zafer fanfarı | kuşlar | adımlar, mandal 11.2, sandık gıcırtı 11.5, parıltı + ding | 11.25–11.50 |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Sonraki sahneye geçiş | Hazırlık durumu |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | Köy kapısı | 0.0–4.5 | mozaik çapraz geçiş (4.3–4.7) | Hazır |
| 2 | S02 | Fısıltılı orman | 4.5–9.5 | mozaik çapraz geçiş (9.3–9.7) | Hazır |
| 3 | S03 | Eski hazine sandığı | 9.5–14.0 | son | Hazır |

## Fizik ve mantık denetimi

| Kimlik | İlke | Sahne | Denetlenen ilişki | Koddaki karşılık |
| --- | --- | --- | --- | --- |
| FZ-01 | P1, P2 | S01–S03 | Işık hep sol üstten gelir: sprite 3-ton gölgelemesi, ağaç gölgeleri ve diyagonal güneş huzmeleri aynı yönden; sandık parıltısı sandığın merkezinden yayılır | `ISIK_YON = { x: -1, y: -1 }`, `SANDIK` konumu, `pDitherGlow` |
| FZ-02 | P4, P5, P7 | S02–S03 | Orman yaprakları ve altın toz/parıltı parçacıkları elle anahtar kare yerine rüzgâr + kaldırma + sürükleme kuvvetleriyle hareket eder | `benzet()` (dt = 1/240) ile hazırlanan `YAPRAKLAR` ve `PARILTILAR` |
| FZ-03 | P12 | S01–S03 | Gezginin yürüyüş adım döngüsü (8 fps) ve `ayak` ses olayları gezilen yatay mesafeyle eşzamanlıdır | `faz = mesafe / ADIM_BOYU`, `EV` adım zamanları ve `pan` |

## Sahne kartı · S01 · Köy kapısı

**Sahne özeti**
0.25 sn'de ahşap panelli köy evinin kapısı açılır; küçük gezgin çıkıp sağa döner ve taş yoldan doğu geçidine yürür. Arka planda bacası tüten evler, su kuyusu, yön tabelası, el sallayan köylü ve uzakta dağlar vardır. Altta 16-bit mavi diyalog kutusunda portre belirir: «Yola çıkma vakti.» 4.3–4.7 arası mozaik geçiş başlar.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş ve süre | Gezgini ve yolculuğu tanıtmak. 0.0–4.5. | ✓ Devredildi | |
| K02 | Mekân, kadraj, yönler ve konumlar | 320×180 kadrajda zemin çizgisi y=118 (diyalog kutusu y=132'nin üstünde). Gezgin soldan sağa yürür. | ✓ Devredildi | STYLE.md §6 |
| K03 | Hareket, bakış, ifade ve temas | 8 fps yürüyüş; kızıl atkı adım ritmiyle dalgalanır; köylü el sallar. | ✓ Devredildi | |
| K04 | Kamera hareketi, sabit an ve geçiş | 0.0–4.3 tam piksel yatay kaydırma sağa (120 yerel px); katmanlı paralaks. | ✓ Devredildi | |
| K05 | Işık, renk ve efekt (karanlık: hayır) | Karanlık: hayır. Sabah göğü Bayer titreşimli; evlerde 3 tonlu taş ve ahşap. | ✓ Devredildi | |
| K06 | Ses, diyalog, müzik ve sessizlik | 0.25 kapı gıcırtı; 0.4 köy ezgisi + diyalog tıkları; adımlar konuma göre pan. | ✓ Devredildi | |
| K07 | Referans kimliği ve süreklilik | A01, A02. | ✓ Devredildi | |
| K08 | Görüntü ve ses için kabul ölçütleri | Aşağıda | ✓ Devredildi | |

### Planlar ve olaylar

| Plan veya olay | Zaman (sn) | Boy · açı | Kamera (hareket, miktar, yumuşatma) | Özne ve kadraj konumu | Ses (tür, konum, şiddet) | Neden / bağlayıcı ayrıntı |
| --- | --- | --- | --- | --- | --- | --- |
| S01-P01 | 0.0–4.5 | genis · goz-hizasi | yatay-kaydirma sağa, 120 yerel px, yumuşak; tam piksel | gezgin y=118 çizgisinde sağa yürür; evler ve tabela | kuşlar, köy ezgisi, adımlar | yolculuğun başlangıcı |
| S01-E01 | 0.40–4.10 | — | — | alt diyalog kutusu + 32×32 portre | metin tıkları | «Yola çıkma vakti.» |

### Prova ve kabul

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S01-K08-1 | 2.20 | Kızıl atkılı gezgin taş köy yolunda sağa yürüyor; arkada evler ve tabela, altta portreli mavi RPG diyalog kutusu okunaklı | Karakter kutunun arkasında kalıyor; boş ekran | | Bekliyor |

## Sahne kartı · S02 · Fısıltılı orman

**Sahne özeti**
Gezgin derin orman patikasında yürür. Katmanlı gövdeler, mantarlar, eğrelti otları ve diyagonal 50%/25% Bayer güneş huzmeleri arasından geçer; yapraklar benzetimle süzülür. 7.1 sn'de ilerideki parıltıyı fark eder: başının üstünde [!] balonu belirir ve diyalog kutusu «Ormanda bir parıltı var!» yazar. 7.7'de adımlarını hızlandırır.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş ve süre | Yolculuk engeli ve keşif ipucu. 4.5–9.5. | ✓ Devredildi | |
| K02 | Mekân, kadraj, yönler ve konumlar | Orman patikası y=118; uzak ağaçlar (0.3), orta gövdeler (0.65), ön yaprak/çalı (1.25). | ✓ Devredildi | |
| K03 | Hareket, bakış, ifade ve temas | 4.7–7.0 yürüyüş; 7.1–7.7 duraklama + [!] balonu + meraklı portre; 7.7–9.3 hızlı yürüyüş. | ✓ Devredildi | |
| K04 | Kamera hareketi, sabit an ve geçiş | 4.5 kesme + mozaik bitişi; 4.7–7.0 yatay-kaydırma sağa (80 px); 7.0–7.7 sabit; 7.7–9.3 yatay-kaydırma sağa (60 px). | ✓ Devredildi | |
| K05 | Işık, renk ve efekt (karanlık: hayır) | Karanlık: hayır. Diyagonal %50/%25 dama güneş huzmeleri; benzetimle süzülen yapraklar. | ✓ Devredildi | STYLE.md §2 |
| K06 | Ses, diyalog, müzik ve sessizlik | Rüzgâr ambiyansı; orman müziği; 7.1 pop; adımlar ve metin tıkları. | ✓ Devredildi | |
| K07 | Referans kimliği ve süreklilik | A01, A03. | ✓ Devredildi | |
| K08 | Görüntü ve ses için kabul ölçütleri | Aşağıda | ✓ Devredildi | |

### Planlar ve olaylar

| Plan veya olay | Zaman (sn) | Boy · açı | Kamera (hareket, miktar, yumuşatma) | Özne ve kadraj konumu | Ses (tür, konum, şiddet) | Neden / bağlayıcı ayrıntı |
| --- | --- | --- | --- | --- | --- | --- |
| S02-P01 | 4.5–7.0 | genis · goz-hizasi | kesme (4.5) + yatay-kaydirma sağa, 80 yerel px, yumuşak | gezgin orman patikasında sağa ilerler | rüzgâr, orman teması, adımlar | yolculuğun orta bölümü |
| S02-P02 | 7.0–9.5 | genis · goz-hizasi | 7.0–7.7 sabit, 7.7–9.5 yatay-kaydırma sağa 60 px | 7.1'de gezgin durur, tepesinde [!] | 7.1 pop, metin tıkları | ışık izini fark ediş |

### Prova ve kabul

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S02-K08-1 | 7.20 | Gezgin ormanda durmuş, tepesinde [!] balonu; diyagonal dama güneş huzmeleri, mantarlar ve süzülen yapraklar görünür | Güneş huzmesi yumuşak gradyan; yaprak donuk | | Bekliyor |

## Sahne kartı · S03 · Eski hazine sandığı

**Sahne özeti**
Gezgin yosunlu taş sunağın bulunduğu orman açıklığına girer. Sağda demir çemberli eski bir hazine sandığı durmaktadır. 10.8'de sandığın önünde durur, 11.2'de kilide dokunur. 11.5'te sandık açılır; altın ışık Bayer halkalarıyla açıklığı aydınlatır, parıltılar yükselir ve gezgin dönen altın bir emaneti havaya kaldırır. Kutuda «Eski hazine sandığı!» yazar ve portre gülümser.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş ve süre | Doruk ve ödül. 9.5–14.0. | ✓ Devredildi | |
| K02 | Mekân, kadraj, yönler ve konumlar | Taş sütunlu açıklık; sandık x=214, y=118; gezgin x=174'te durur (ikisi de y=132 kutusunun üstünde). | ✓ Devredildi | |
| K03 | Hareket, bakış, ifade ve temas | 9.6–10.8 yürüyüş; 11.2 zıplama/dokunma; 11.5–14.0 altın emaneti kaldırma, dönen 3B görünümlü piksel emanet. | ✓ Devredildi | |
| K04 | Kamera hareketi, sabit an ve geçiş | 9.5 kesme; 9.7–11.4 yatay-kaydırma sağa 20 px; 11.4–14.0 kilitli sabit kadraj. | ✓ Devredildi | |
| K05 | Işık, renk ve efekt (karanlık: hayır) | Karanlık: hayır. 11.5'te 3 karelik LIGHT[] palet aydınlanması ve sürekli Bayer altın hale. | ✓ Devredildi | STYLE.md §2 |
| K06 | Ses, diyalog, müzik ve sessizlik | 11.2 clack; 11.25–11.50 kısa nefes; 11.50 gıcırtı + parıltı + ding + zafer fanfarı. | ✓ Devredildi | |
| K07 | Referans kimliği ve süreklilik | A01, A04. Son kare F01. | ✓ Devredildi | |
| K08 | Görüntü ve ses için kabul ölçütleri | Aşağıda | ✓ Devredildi | |

### Planlar ve olaylar

| Plan veya olay | Zaman (sn) | Boy · açı | Kamera (hareket, miktar, yumuşatma) | Özne ve kadraj konumu | Ses (tür, konum, şiddet) | Neden / bağlayıcı ayrıntı |
| --- | --- | --- | --- | --- | --- | --- |
| S03-P01 | 9.5–14.0 | orta · goz-hizasi | kesme (9.5), 9.7–11.4 kaydırma 20 px, sonra sabit | gezgin solda, sandık sağda, altın emanet yukarıda | mandal 11.2, gıcırtı+parıltı+fanfar 11.5 | imza an: sandığın açılması |

### Prova ve kabul

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S03-K08-1 | 12.80 | Sandık açık, Bayer altın parıltılar yükseliyor, gezgin parlak altın emaneti kaldırmış, altta gülen portreli diyalog kutusu | Sandık kapalı; karakter kadraj dışında | | Bekliyor |

## Açık kararlar

| Sahne ve kural | Kullanıcıya sorulacak kısa soru | Ne etkileniyor? | Hangi adımı durduruyor? |
| --- | --- | --- | --- |
| — | — | — | Hiçbiri |

## Üretime devir kaydı

- [x] Film genelindeki ve sahne bazındaki zorunlu kararlar tamamlandı.
- [x] Sahne sırası, toplam süre ve geçişler doğrulandı.
- [x] Kullanıcının zorunlu tercihleri ile devredilen alanların sınırları kaydedildi.
- [x] Gerekli referanslar erişilebilir ve hazır; geçici karşılık yok.
- [x] Finali durduran açık karar ya da varlık eksikliği yok.
- [x] Kullanıcı, üretime hazır olan revizyonu onayladı.

**Devir özeti**
r02, 14 sn, 3 sahne, pixel-rpg konsepti. Hata düzeltmesi (eo import). Prova.

## Revizyon geçmişi

| Revizyon | Değişen karar | Etkilenen sahne veya varlık | Onay kaynağı |
| --- | --- | --- | --- |
| r01 | İlk kayıt | Tümü | kullanıcı isteği |
| r02 | Eksik eo importu düzeltildi | index.html | hata raporu |
