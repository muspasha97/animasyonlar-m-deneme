---
film_id: fener-adasi
baslik: "Fener"
revizyon: r01
durum: Üretime hazır
istek: prova
konsept: lowpoly-island
sure: 8
kadraj: "16:9"
fps: 24
dil: tr
anlatici: yok
altyazi: yok
muzik: var
onay: "r01 — 3B (three.js) hat denemesi; tümü devredildi"
---

# Fener

- Film kimliği: fener-adasi · Revizyon: r01 / 2026-12-01
- Senaryo durumu: Üretime hazır · Çalışma isteği: Prova
- Amaç: 🟡 3B konseptlerin bulutta (GPU'suz, swiftshader) üretildiğini gösteren kısa örnek.

## Logline ve yapı
- Logline: Gün batarken küçük bir adada bir fener parça parça kurulur; gece olunca lambası yanar ve ışığı denizi taramaya başlar.
- Kavis: kurulum (her parça bir nota) → karanlık → ışık.
- İmza an: 5.0 sn — müzik bir an susar, lamba yanar, huzme ilk turuna başlar ("karanlıkta yanan blok" hamlesi).
- Demo farkı: 6/6 (tek fener, ada büyümez, şehir yok, gün doğumu değil gece sonu).

## Film genelindeki kararlar

| Kural | Başlık | Değer ve sınırlar | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| F01 | Hikâye, amaç, izleyici ve son an | Işığın gelişi; son kare: gece, fener yanık, huzme denizde, kulübe penceresi yanık. | ✓ Devredildi | |
| F02 | Toplam süre, kadraj, dil ve teslim biçimi | 8 sn · 16:9 (1920×1080) · 24 fps · tr · yazı yok · MP4 | ✓ Devredildi | |
| F03 | Görsel stil | lowpoly-island: düz gölgeli altıgen sütunlar, ortografik izometrik kamera, ufuksuz gök gradyanı, pastel. Gece yalnızca sıcak ışıklar parlak. Kaçınılacak: perspektif, siyah kontur, doku. GTAO/bloom yok (bulut bütçesi, KOD C9.4): parıltı 2B katmanda. | ✓ Devredildi | STYLE.md §1–§3 |
| F04 | Süreklilik | A01 fener (merkez kaya), A02 kulübe (sol ön), A03 üç ağaç. Güneş yandan. | ✓ Devredildi | |
| F05 | Üretim yöntemi | three.js r170, kodla kurulan geometri; 🟡 | ✓ Devredildi | |
| F06 | Ses | Dalga yatağı; her parça inişinde thump + pluck notası (pentatonik); ağaçlarda pop; 4.4–5.0 müzik sessizliği; 5.0 ignite + uğultu + pad akoru; gece cırcırı. | ✓ Devredildi | STYLE.md §7 |
| F07 | Prova kapsamı | istek: prova; hatasızsa /final. | ✓ Devredildi | |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Sonraki sahneye geçiş | Hazırlık durumu |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | Kurulum | 0.0–4.0 | kesmesiz, zoom ve akşam renkleri devam | Hazır |
| 2 | S02 | Işık | 4.0–8.0 | son | Hazır |

## Sahne kartı · S01 · Kurulum

Gün batımı. Kamera adanın etrafında döner (turntable). Fener beş parça hâlinde düşer, zıplar, oturur (0.8 / 1.25 / 1.7 / 2.15 / 2.6). Her iniş bir nota. 3.2–3.7 üç ağaç "pop" ile çıkar.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K04 | Kamera | 0.0–4.2 turntable (azimut ~40°); 3.4–5.4 ortografik zoom-out | ✓ Devredildi | STYLE.md §6 |
| K06 | Ses | thump ×5, son parça clack; pluck C5 D5 E5 G5 A5; pop ×3 | ✓ Devredildi | |

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S01-K08-1 | 2.00 | Ada gün batımı renklerinde, kamera izometrik; fenerin en az 3 parçası oturmuş | Perspektif bozulması; boş kare | | Bekliyor |

## Sahne kartı · S02 · Işık

Gök geceye döner (3.6–5.2). 4.4–5.0 müzik susar. 5.0 lamba yanar, huzme döner; 5.6 kulübe penceresi yanar. 4.2–6.2 kamera yükselir, 6.2–8.0 sabit.

| Kural | Sahne kararı | Değer | Durum | Karar kaynağı |
| --- | --- | --- | --- | --- |
| K04 | Kamera | 4.2–6.2 yükseklik değişimi; 6.2–8.0 sabit geniş | ✓ Devredildi | STYLE.md §6 |
| K06 | Ses | 4.4–5.0 müzik sessizliği; 5.0 ignite + drone; 5.6 click | ✓ Devredildi | |

| Ölçüt kimliği | Kontrol anı (sn) | Koşul | İstenmeyen sonuç | Gözlenen sonuç | Durum |
| --- | --- | --- | --- | --- | --- |
| S02-K08-1 | 7.00 | Gece; fener lambası yanık, huzme denizin üstünde; kulübe penceresi yanık | Siyah kare; huzme yok | | Bekliyor |

## Açık kararlar

| Sahne ve kural | Kullanıcıya sorulacak kısa soru | Ne etkileniyor? | Hangi adımı durduruyor? |
| --- | --- | --- | --- |
| — | — | — | Hiçbiri |
