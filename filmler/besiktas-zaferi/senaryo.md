---
film_id: besiktas-zaferi
baslik: "Dolmabahçe'de Kupa Gecesi"
revizyon: r03
durum: Üretime hazır
istek: prova
konsept: urban-sketch
sure: 18
kadraj: "16:9"
fps: 24
dil: tr
anlatici: yok
altyazi: yok
muzik: var
onay: "r03 — kamera ve sahneleme revizyonu: 3 farklı çekim boyu uygulandı (geniş stadyum → ceza sahası ve skorboard → zafer kucaklaşması yakın portre planı); Vlahovic, Trossard ve Orkun yüzleriyle kadrajın merkezine alındı"
---

# Dolmabahçe'de Kupa Gecesi

- Film kimliği: besiktas-zaferi · Revizyon: r03 / 2026-12-01
- Senaryo durumu: Üretime hazır · Çalışma isteği: Prova
- Prova durumu: Otomatik üretim koşulu (prova hatasızsa final)
- Onaylanan senaryo ve prova sürümü: r03

## Logline ve yapı
- Logline: Dolmabahçe Tüpraş Stadyumu'nda Beşiktaş, Leverkusen karşısında Orkun'un 90+2'deki golüyle 3-0 öne geçip Avrupa şampiyonu olurken; geniş stadyum mimarisinden ceza sahasındaki gole, ardından Vlahovic, Trossard ve Orkun'un yakın plan zafer kucaklaşmasına uzanan dinamik bir kentsel eskiz doğar.
- Kavis: S01 (Çok Geniş) Dolmabahçe ve stadyum çatı strüktürünün mürekkep ve suluboyayla kuruluşu → S02 (Orta) Orkun'un ceza sahası dışından füzesi, filelerin sarsılışı ve skorboardda parlayan 3-0 → S03 (Yakın Plan / Portre) Vlahovic, Trossard ve Orkun'un yüzleri, saçları ve siyah formalarıyla kadrajı dolduran sevinç kucaklaşması; arkada alevlenen kırmızı meşaleler ve beste coşkusu.
- Seçilen yapı: Çekim boyu merdiveni (G1): Çok Geniş (Stadyum) → Orta (Gol & Skorboard) → Yakın Plan Portre (Üç yıldızın sarılması).
- İmza an: 10.5 sn — Yakın plana kesme; Vlahovic, Trossard ve Orkun kadrajın %60'ını kaplayarak sevinçle haykırır, skorboard ve meşaleler arkalarında ışıldar.
- İmza çekim: S03-P01 — Üç futbolcunun yüz hatları, saçları ve formalarının belirgin şekilde okunduğu yakın plan kentsel eskiz portresi.

## Vuruş tablosu

| Vuruş | Zaman (sn) | Görülen | Duygu | Ses |
| --- | --- | --- | --- | --- |
| Kanca | 0.0–3.5 | Tüpraş Stadyumu'nun iç mimarisi: çatı gergi kabloları, tarihi kule ve Boğaz açıklığı sepya mürekkeple çizilir | ihtişam, odak | kâğıt lifi hışırtısı, tempolu kalem çizgisi |
| Kurulum | 3.5–6.0 | Zümrüt yeşili çim ve siyah-beyaz tribün suluboyaları yayılır; atmosfer canlanır | beklenti | stadyum uğultusu, tekmelik ve krampon sesleri |
| Tırmanış (3. Gol) | 6.0–10.0 | Kamera ceza sahasına yaklaşır: Orkun topa vurur, top 90 çatalına girer; skorboard "BJK 3 - 0 LEV"e döner | patlama, şok | sert şut darbesi (thump), file hışırtısı, düdük |
| Doruk / İmza an | 10.0–14.5 | KESME: YAKIN PLAN PORTRE. Vlahovic (#9), Trossard (#11) ve Orkun (#10) yüzleri ve formalarıyla devasa şekilde kadrajda kucaklaşır | zafer, gurur | taraftar bestesi davul ve trompeti, meşale ateşi |
| Çözülme ve yankı | 14.5–18.0 | Arka planda kırmızı meşaleler tüter; sayfa kenarında mürekkepli şampiyonluk notu düşülür | ebediyet, mutluluk | beste yankısı, defter kapanış sesi |

## Film genelindeki kararlar

| Kural | Başlık | Değer ve sınırlar | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| F01 | Hikâye, amaç, izleyici ve son an | Beşiktaş'ın Leverkusen zaferini, stadyum mimarisinin ötesinde futbolcuların gerçek yüz ve saç karakterleriyle yakın planda kutlamak. Son kare: defter köşesinde şampiyonluk notu, arkada üç yıldız ve meşaleler. | ✓ Tamam | Kullanıcı isteği |
| F02 | Toplam süre, kadraj, dil ve teslim biçimi | 18 sn · 16:9 (1920×1080) · 24 fps · dil tr · teslim MP4 | ✓ Tamam | Kullanıcı isteği |
| F03 | Görsel stil ve renkler | urban-sketch: soğuk pres kâğıt (#f5f0e3), sepya fineliner (#251b15), zümrüt çim (#367a39), BJK siyahı (#101013), forma beyazı (#ede9dc), meşale kırmızısı (#d32b20), ten tonları (#dfb18b). | ✓ Tamam | STYLE.md |
| F04 | Karakter ve mekân sürekliliği | Mekân: Tüpraş Stadyumu (kablo çatı, kolonlar, tarihi kule). Karakterler: Dušan Vlahović (uzun boy, arkaya toplanmış saçlar, 9 numara), Leandro Trossard (dalgalı açık kahve saç, keskin yüz, 11 numara), Orkun Kökçü (kirli sakal, lider duruş, 10 numara). S03'te boyları kadrajın %60'ından büyüktür. | ✓ Tamam | Karakter gerçekliği |
| F05 | Varlıklar ve render motoru | Saf Canvas2D; 12 fps boil, prosedürel kâğıt ve suluboya lekelenmesi. | ✓ Tamam | KOD-KURALLARI |
| F06 | Ses ve müzik | Kalem sesi (`kagit`), stadyum ambiyansı (`amb:kalabalik`), şut (`thump`), düdük (`click`), meşale kükremesi (`roar`), "Gücüne Güç Katmaya Geldik" ezgisi (`synth:lead`, `synth:kick`, `synth:tick`, `synth:pad`). | ✓ Tamam | STYLE.md §7 |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Sonraki sahneye geçiş |
| --- | --- | --- | --- | --- |
| 1 | S01 | Dolmabahçe Mabedi | 0.0–6.0 | Kamera ceza sahasına zum yaparak geçiş |
| 2 | S02 | Ceza Sahası ve 3. Gol | 6.0–10.0 | Kesme ile yakın plana geçiş |
| 3 | S03 | Üç Yıldızın Kucaklaşması | 10.0–18.0 | Son plan |

## Fizik ve mantık denetimi

| Kimlik | İlke | Olay ve değişkenler | Matematiksel / Fiziksel Karşılık | Beklenen Sonuç |
| --- | --- | --- | --- | --- |
| FZ-01 | P1, P2 | Projektör ışıkları (`ISIK_SOL`, `ISIK_SAG`) ↔ Zemin aydınlanması | `ISIK_SOL={x:-580, y:-380}`, `ISIK_SAG={x:580, y:-380}`; eliptik radyal ışık konileri | Stadyum ışığı tek odaktan sahaya akar |
| FZ-02 | P4, P6 | Orkun'un şutu ve topun parabolik gidişi | `y(t) = y0 + vy*t - 0.5*g*t^2` (`sutAni: 6.6`, `golAni: 7.6`) | Top falso alarak doksana asılır |
| FZ-03 | P7, P8 | Filelerin esnemesi ve darbe tepkisi | File düğüm noktaları `t >= 7.6` anında `exp(-decay*t)*sin(freq*t)` ile salınır | Top çarptığında ağlar doğal esner |
| FZ-04 | P8, P11 | Meşale dumanlarının yükselişi | `dy = -vy * dt`, `dx = sin(t*2)*rüzgar` formülüyle göğe kıvrılır | Kırmızı dumanlar arka planda organik yükselir |

## Sahne kartı · S01 · Dolmabahçe Mabedi
- **0.0–6.0 sn**: Çok geniş açı (Plan boyu 1). Tüpraş Stadyumu'nun iç mimarisi, çatı kabloları, tarihi taş kule ve Boğaz açıklığı sepya mürekkep çizgileriyle kurulur. 3.0'da zümrüt çim ve tribün suluboyaları yayılır.

## Sahne kartı · S02 · Ceza Sahası ve 3. Gol
- **6.0–10.0 sn**: Orta plan (Plan boyu 3). Kamera ceza yayına ve kaleye odaklanır. Orkun topa gelişine vurur; top 90'a gider, fileler sarsılır. Skorboard aydınlanır: "BJK 3 - 0 LEV".

## Sahne kartı · S03 · Üç Yıldızın Kucaklaşması
- **10.0–18.0 sn**: Yakın Plan / Portre (Plan boyu 5). Kesme ile Orkun, Vlahovic ve Trossard'ın yüzlerine gelinir. Oyuncular kadrajın %60'ından büyüktür. Vlahovic'in arkaya taranmış saçı, Trossard'ın açık renk dalgalı saçları ve Orkun'un sakallı yüzü net eskizlerle seçilir. Siyah formaları üzerindedir. Arkada meşaleler yanar, beste başlar ve şampiyonluk notu düşülür.

### Prova ve kabul ölçütleri

| Ölçüt kimliği | Kontrol anı (sn) | Koşul |
| --- | --- | --- |
| S01-K08-1 | 3.20 | Tüpraş Stadyumu iç mimarisi (çatı gergi kabloları, çift katlı tribünler, Boğaz açıklığı) zengin sepya çizgilerle kadrajı doldurur |
| S02-K08-1 | 8.80 | Orkun'un şutu filelerdeyken skorboardda büyük "BJK 3 - 0 LEV" yazısı net okunur |
| S03-K08-1 | 13.50 | Vlahovic, Trossard ve Orkun'un yüzleri, saç stilleri ve siyah formaları yakın planda (kadrajın en az yarısı) belirgin olarak sarılırken görülür |
| S03-K08-2 | 17.20 | Tribünlerde kırmızı meşale dumanları tüter, beste ritmi sürer, defter köşesinde el yazısı şampiyonluk notu yer alır |
