---
film_id: ilk-deneme
baslik: "Son Pencere"
revizyon: r01
durum: Üretime hazır
istek: prova
konsept: paper-lantern
sure: 20
kadraj: "16:9"
fps: 30
dil: tr
anlatici: yok
altyazi: yok
muzik: var
onay: "r01 — kullanıcı onayı: «hattı denemek için kısa bir film, sen karar ver» (tümü devredildi)"
---

# Son Pencere

- Film kimliği: ilk-deneme · Revizyon: r01 / 2026-12-01
- Senaryo durumu: Üretime hazır · Çalışma isteği: Prova
- Prova durumu: Otomatik üretim koşulu (prova hatasızsa final)
- Onaylanan senaryo ve prova sürümü: r01 — kullanıcı (tümü devredildi)

## Logline ve yapı
- Logline: Gece kâğıt bir köyde tek bir pencere karanlık kalınca, kâğıt bir kuş aydan bir kıvılcım taşıyıp o pencereyi yakar.
- Kavis: karanlık ve tek bir delik → köy yanar ama bir pencere karanlık → kuş ışığı taşır → son pencere yanar, ışık katmanlara yayılır → kutunun bir lamba olduğu görülür.
- Aday yapılar: (1) Tek yolculuk: ışığın aydan pencereye taşınması. (2) Önce/sonra: karanlık köy / aydınlık köy. (3) Geri sayım: pencereler tek tek söner. → Seçilen: 1, çünkü tek özne (kuş), tek hedef (son pencere) ve tek dönümü (ışığın teslimi) 20 saniyeye sığdırıyor.
- Kıyas eseri: Lotte Reiniger siluet filmleri — Öğrenilecek: eklemli siluetin yalnızca dönmeyle oynaması, net profil. / Alınmayacak: karakterler, hikâyeler, kompozisyonlar.
- İmza an: 12.2 sn — kıvılcım pencereye girer, ışık pencereden çevre katmanlara dalga gibi yayılır ("lamba yanıyor" hamlesinin tek pencereden yapılan hâli).
- Demo farkı: 6/6 (yapı, açılış, imza çekim, kamera yolu, müzik, son farklı; tren, istasyon, viyadük yok).

## Film genelindeki kararlar

| Kural | Başlık | Değer ve sınırlar | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| F01 | Hikâye, amaç, izleyici ve son an | Umut ve paylaşılan ışık; genel izleyici, telefon ekranı. Son kare: kutunun ahşap çerçevesi içinde tüm pencereleri yanık köy, kuş çatıda başı aya dönük, ay sol üstte. | ✓ Devredildi | «sen karar ver» |
| F02 | Toplam süre, kadraj, dil ve teslim biçimi | 20 sn · 16:9 (1920×1080) · 30 fps · dil tr · altyazı yok · teslim MP4 (Releases) | ✓ Devredildi | «sen karar ver» |
| F03 | Görsel stil, referanslar ve kaçınılacak görüntüler | paper-lantern: düz kâğıt katmanlar, arkadan ışık, katmanlar arası yumuşak gölge, üst kenarda sıcak ışık çizgisi. Palet: gök #0a1330, uzak tepe #6a86c2, köy #3f5a92, yakın evler #1c2a55, ön #0e1532, ışık #ffb862, vurgu kırmızı #c8403a (yalnızca kuşun göğsü). Kaçınılacak: ön katmanı açık renk yapmak, bükülen kâğıt, savurma, dijital zoom. | ✓ Devredildi | STYLE.md §1–§3 |
| F04 | Karakter, mekân ve nesne sürekliliği | A01 kuş (eklemli siluet, sağa bakar, kırmızı göğüs); A02 hedef ev (yakın katman, x≈440); A03 ay (gök, sol üst). Işık: gece; ay hep sol üstte. | ✓ Devredildi | |
| F05 | Varlıklar, üretim yöntemi ve render motoru | Her şey kodla çizilir (Canvas2D). 🟢. Font yok (ekranda yazı yok). | ✓ Devredildi | |
| F06 | Diyalog, ses, müzik ve altyazı | Diyalog yok. Ambiyans: oda tonu + gece (cırcır). Foley: kâğıt kanat hışırtısı, düğme tıkı, parıltı, cam. Müzik: synth:bell motifi + synth:pad, 90 BPM, 12.5 sn'de dönümle başlar. Sessizlikler: 11.4–12.2 ve 18.6–19.2. | ✓ Devredildi | STYLE.md §7 |
| F07 | Prova kapsamı, çalışma sınırı ve final tetikleme koşulu | istek: prova; prova hatasızsa /final. | ✓ Devredildi | |

## Referanslar ve varlıklar

| Varlık | Kullanım | Dosya yolu veya kaynak | Durum | Geçici kullanım ve sınırı |
| --- | --- | --- | --- | --- |
| A01 | Kâğıt kuş (eklemli siluet) | kodla çizilecek | Üretilecek | — |
| A02 | Hedef ev ve son pencere | kodla çizilecek | Üretilecek | — |
| A03 | Ay | kodla çizilecek | Üretilecek | — |

## Ses planı (cue haritası)

- Tempo: 90 BPM · Ölçü: 4/4 · 1 vuruş = 0.667 sn
- Enstrümanlar: synth:bell (müzik kutusu), synth:pad (yumuşak zemin) — indirme yok
- Ana motif: E5 G5 B5 A5 G5 E5 D5 (inen bir soru gibi)

| Bölüm | Zaman | Müzik durumu | Ambiyans | Kilit foley | Sessizlik |
| --- | --- | --- | --- | --- | --- |
| S01 | 0.0–5.0 | yok | oda + gece (0.6'dan) | parıltı (delik açılır), pencere tıkları | — |
| S02 | 5.0–11.0 | yok | gece | kanat hışırtıları, whoosh 9.0 | — |
| S03 | 11.0–16.0 | 12.5'te başlar | gece 12.5'ten | tık + parıltı 12.2, cam ×3, iniş 14.0 | 11.4–12.2 |
| S04 | 16.0–20.0 | motif biter, 19.2 son akor | gece 18.6'da biter | whoosh 16.0, ding 19.2 | 18.6–19.2 |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Sonraki sahneye geçiş | Hazırlık durumu |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | Delik ve ay | 0.0–5.0 | kesmesiz, kamera kaymaya başlar | Hazır |
| 2 | S02 | Kuşun uçuşu | 5.0–11.0 | kesmesiz, kayma içeri-kaymaya döner | Hazır |
| 3 | S03 | Son pencere | 11.0–16.0 | kesmesiz | Hazır |
| 4 | S04 | Lamba | 16.0–20.0 | son | Hazır |

## Sahne kartı · S01 · Delik ve ay

**Sahne özeti**
Tam karanlık. 0.3 sn'de sol üstte bir iğne deliği belirir, 3.0 sn'de dolunay olur. Katmanlar arkadan öne 0.4 sn arayla aydınlanır (1.2–2.8), sonra köyde pencereler tek tek yanar (3.2–4.7). Sağdaki bir evin penceresi karanlık kalır.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş ve süre | Dünyayı ve eksik ışığı kurmak. 0.0–5.0. Başta siyah, sonda ay + yanık pencereler + bir karanlık pencere. | ✓ Devredildi | |
| K02 | Mekân, kadraj, yönler ve konumlar | Tam kadraj (kutunun içi). Ay sol üst (x %21, y %22). Hedef ev sağ alt üçte bir. | ✓ Devredildi | |
| K03 | Hareket, bakış, ifade ve temas | Karakter yok; hareket ışıktır. | Uygulanmaz — ışık sahnesi | |
| K04 | Kamera hareketi, sabit an ve geçiş | 0.0–5.0 sabit (≤0.6 birim el titremesi). Neden: bekleyiş. | ✓ Devredildi | |
| K05 | Işık, renk ve efekt (karanlık: evet) | Karanlık: evet (kasıtlı, 0–1.6). Ay sıcak beyaz, katmanlar 0.4 sn arayla, pencereler amber titreşimle. | ✓ Devredildi | STYLE.md §5 |
| K06 | Ses, diyalog, müzik ve sessizlik | 0.0 oda tonu; 0.3 parıltı (sol); 0.6 gece ambiyansı girer; 3.2–4.7 her pencere için yumuşak tık (konumuna göre pan). | ✓ Devredildi | |
| K07 | Referans kimliği ve süreklilik | A02, A03. Sahne sonu: hedef pencere karanlık. | ✓ Devredildi | |
| K08 | Görüntü ve ses için kabul ölçütleri | Aşağıda | ✓ Devredildi | |

### Planlar ve olaylar

| Plan veya olay | Süre veya an (sn) | Kamera ve hareket | Ses (tür, konum, şiddet) | Bağlayıcı ayrıntı |
| --- | --- | --- | --- | --- |
| S01-P01 | 0.0–5.0 | sabit | oda tonu, gece | — |
| S01-E01 | 0.30 | — | parıltı, sol, alçak | delik açılır |
| S01-E02 | 3.20–4.70 | — | tık ×6, alçak | pencereler yanar |

### Prova ve kabul

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S01-K08-1 | 3.00 | Ay dolunay, sol üstte; uzak tepeler açık mavi, ön katman en koyu (değer merdiveni) | Ön katman açık renk; ay kadraj dışında | | Bekliyor |

## Sahne kartı · S02 · Kuşun uçuşu

**Sahne özeti**
5.0'da ayın parıltısından kâğıt bir kuş çıkar, gagasında küçük bir kıvılcım. Kanat çırparak köyün üstünden sağdaki karanlık pencereye uçar. Kamera onu yavaşça sağa takip eder.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş ve süre | Işığı taşımak. 5.0–11.0. Sonda kuş pencerenin solunda süzülür. | ✓ Devredildi | |
| K02 | Mekân, kadraj, yönler ve konumlar | Kuş soldan sağa (izleyiciye göre) uçar; boy ≈ kadraj yüksekliğinin %12'si. | ✓ Devredildi | |
| K03 | Hareket, bakış, ifade ve temas | Kanatlar 0.5 sn'de bir çırpar (5.5–11.0), yalnızca omuz ekleminde dönme; gövde çırpışla hafif yükselir. 11.0'dan sonra süzülür. | ✓ Devredildi | STYLE.md §5 |
| K04 | Kamera hareketi, sabit an ve geçiş | 5.0–11.0 yatay-kaydırma sağa (paralaks: yakın katman hızlı, uzak yavaş). Neden: yolculuk. | ✓ Devredildi | |
| K05 | Işık, renk ve efekt (karanlık: hayır) | Kıvılcım amber, iz bırakır; kuşun göğsü kırmızı. | ✓ Devredildi | |
| K06 | Ses, diyalog, müzik ve sessizlik | Her kanat inişinde kâğıt hışırtısı (konuma göre pan); 9.0 whoosh. | ✓ Devredildi | |
| K07 | Referans kimliği ve süreklilik | A01 kuş. Sahne sonu: kuş pencerenin solunda, kanatlar açık. | ✓ Devredildi | |
| K08 | Görüntü ve ses için kabul ölçütleri | Aşağıda | ✓ Devredildi | |

### Planlar ve olaylar

| Plan veya olay | Süre veya an (sn) | Kamera ve hareket | Ses (tür, konum, şiddet) | Bağlayıcı ayrıntı |
| --- | --- | --- | --- | --- |
| S02-P01 | 5.0–11.0 | yatay-kaydırma sağa | kanat hışırtıları | kuş soldan sağa |
| S02-E01 | 9.00 | — | whoosh, orta, alçak | kuş köyün üstünden geçer |

### Prova ve kabul

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S02-K08-1 | 8.00 | Kuş silueti kanatları açık, ay ile sağdaki karanlık pencere arasında; gagasında amber kıvılcım | Kuş kadraj dışında ya da kıvılcım yok | | Bekliyor |

## Sahne kartı · S03 · Son pencere

**Sahne özeti**
11.4'te her şey susar (sessizlik). 12.2'de kıvılcım pencereye girer: tık, parıltı. Pencere yanar, sıcak ışık dalga gibi katmanlara yayılır (imza an). Müzik başlar. Kuş çatıya uçar ve 14.0'te konar; 15.0'te başını aya çevirir.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş ve süre | Dönüm: ışığın teslimi. 11.0–16.0. | ✓ Devredildi | |
| K02 | Mekân, kadraj, yönler ve konumlar | Kamera hedef eve yaklaşır; pencere ve kuş kadrajın sağ yarısında, kuş ≥ kadrajın %15'i. | ✓ Devredildi | |
| K03 | Hareket, bakış, ifade ve temas | 12.2 kıvılcım gagadan pencereye (0.3 sn). 12.4–13.4 üç çırpışla çatıya; 13.6–14.2 kanatlar katlanır, 14.0 konar (yaylanarak oturur). 15.0 dönüş (kâğıt dikey eksende döner, 0.3 sn). | ✓ Devredildi | |
| K04 | Kamera hareketi, sabit an ve geçiş | 11.0–13.0 içeri-kayma %12 (yakınlık); 13.0–16.0 sabit. | ✓ Devredildi | |
| K05 | Işık, renk ve efekt (karanlık: hayır) | 12.2'den sonra amber ışık pencereden 1.6 sn içinde katmanlara yayılır; pencere titreşir. | ✓ Devredildi | STYLE.md §5 |
| K06 | Ses, diyalog, müzik ve sessizlik | 11.4–12.2 sessizlik (yalnızca çok alçak oda tonu). 12.2 tık (sağ) + parıltı; 12.6/13.0/13.4 cam; 12.4/12.9/13.4 kanat; 12.5 gece ambiyansı döner; 12.5 müzik motifi başlar; 14.0 hafif iniş. | ✓ Devredildi | |
| K07 | Referans kimliği ve süreklilik | A01, A02. Sahne sonu: kuş çatıda, başı aya dönük. | ✓ Devredildi | |
| K08 | Görüntü ve ses için kabul ölçütleri | Aşağıda | ✓ Devredildi | |

### Planlar ve olaylar

| Plan veya olay | Süre veya an (sn) | Kamera ve hareket | Ses (tür, konum, şiddet) | Bağlayıcı ayrıntı |
| --- | --- | --- | --- | --- |
| S03-P01 | 11.0–13.0 | içeri-kayma %12 | sessizlik 11.4–12.2 | — |
| S03-E01 | 12.20 | — | tık + parıltı, sağ, orta | pencere yanar |
| S03-P02 | 13.0–16.0 | sabit | müzik, gece | kuş çatıda |

### Prova ve kabul

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S03-K08-1 | 13.00 | Son pencere amber yanıyor; sıcak ışık çevre katmanlara yayılmış; kuş pencerenin üstünde | Pencere karanlık; ışık yalnız pencerede kalmış | | Bekliyor |

## Sahne kartı · S04 · Lamba

**Sahne özeti**
Kamera geri çekilir; sahnenin bir kâğıt ışık kutusunun içi olduğu görülür: ahşap çerçeve, dışında karanlık oda. Motif biter, 18.6–19.2 sessizlik, 19.2 tek bir ding ve son akor.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K01 | Amaç, başlangıç, bitiş ve süre | Ölçeği göstermek: bir ev eşyası, saklanan bir hikâye. 16.0–20.0. | ✓ Devredildi | |
| K02 | Mekân, kadraj, yönler ve konumlar | Kutu çerçevesi 17.6'dan itibaren kadrajın dört kenarında tamamen görünür. | ✓ Devredildi | STYLE.md §6 |
| K03 | Hareket, bakış, ifade ve temas | Kuş hareketsiz, başı aya dönük. | ✓ Devredildi | |
| K04 | Kamera hareketi, sabit an ve geçiş | 16.0–19.2 dışarı-kayma (kutudan dışarı); 19.2–20.0 sabit. | ✓ Devredildi | |
| K05 | Işık, renk ve efekt (karanlık: hayır) | Kutu dışındaki oda çok koyu; çerçevenin altında sıcak ışık sızıntısı. | ✓ Devredildi | |
| K06 | Ses, diyalog, müzik ve sessizlik | 16.0 yumuşak whoosh; gece ambiyansı 18.6'da biter; 18.6–19.2 sessizlik; 19.2 ding + son akor. | ✓ Devredildi | |
| K07 | Referans kimliği ve süreklilik | A01, A02, A03. Son kare F01. | ✓ Devredildi | |
| K08 | Görüntü ve ses için kabul ölçütleri | Aşağıda | ✓ Devredildi | |

### Planlar ve olaylar

| Plan veya olay | Süre veya an (sn) | Kamera ve hareket | Ses (tür, konum, şiddet) | Bağlayıcı ayrıntı |
| --- | --- | --- | --- | --- |
| S04-P01 | 16.0–19.2 | dışarı-kayma | whoosh 16.0 | çerçeve görünür |
| S04-E01 | 19.20 | sabit | ding + akor | son |

### Prova ve kabul

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S04-K08-1 | 19.80 | Kutunun ahşap çerçevesi kadrajın dört kenarında; içeride tüm pencereler yanık, kuş çatıda | Çerçeve yarım görünüyor; içerik çerçeveden taşıyor | | Bekliyor |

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
r01, 20 sn, 4 sahne, tümü devredildi. Prova; hatasızsa final.

## Revizyon geçmişi

| Revizyon | Değişen karar | Etkilenen sahne veya varlık | Onay kaynağı |
| --- | --- | --- | --- |
| r01 | İlk kayıt | Tümü | «sen karar ver» |
