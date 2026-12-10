---
film_id: sonbahar-parki
baslik: "Sonbahar Parkı"
revizyon: r04
durum: Üretime hazır
istek: prova
konsept: sinematik
sure: 18
kadraj: "16:9"
fps: 24
dil: tr
anlatici: yok
altyazi: yok
muzik: var
ses_stili: dogal
---

# Sonbahar Parkı (sinematik)

Sonbahar akşamında yaşlı bir adam parktaki ahşap bankta tek başına oturmaktadır. Güneş batarken esen rüzgâr sararmış yaprakları savurur. Hava karardıkça sokak lambaları sırayla yanarak parkı sıcak bir ışıkla doldurur. Yaşlı adam huzurla gülümserek akşamın sessizliğini izler.

## Fizik ve mantık denetimi

| Kimlik | Olgu | İlke | Sayısal bağ | Doğrulama |
| --- | --- | --- | --- | --- |
| FZ-01 | Gün batımı geçişi | P1 | Işık altin-saat'ten mavi-saat'e 18 saniye boyunca lineer geçer. | S01-K08-1 |
| FZ-02 | Rüzgâr ve yapraklar | P4, P6 | Rüzgâr [1.2, 0.3] m/sn; yaprak yoğunluğu 0.5 (belirlenircilik için düşürüldü). | S01-K08-1 |
| FZ-03 | Sokak lambaları | P1 | Lambalar t=7.5 ve t=11.5'te yanar. Işık havuzları lamba konumlarıyla (x: -3.5 ve 3.5) tam uyumludur. | S02-K08-1, S03-K08-1 |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Geçiş | Durum |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | Akşam Üstü Park | 0.0–6.0 | Kesme | Üretime hazır |
| 2 | S02 | Lambaların Uyanışı | 6.0–12.0 | Kesme | Üretime hazır |
| 3 | S03 | Sıcak Işıkta Huzur | 12.0–18.0 | Kararma | Üretime hazır |

## Prova ve kabul

| Ölçüt | Zaman (sn) | Ölçüt |
| --- | --- | --- |
| S01-K08-1 | 3.0 | Yaşlı adam bankta oturuyor; rüzgâr yaprakları savuruyor. |
| S02-K08-1 | 8.5 | Sol taraftaki ilk lamba yanmış; yerde ışık havuzu var. |
| S03-K08-1 | 12.5 | Sağ taraftaki ikinci lamba da yanmış; park aydınlanıyor. |
| S03-K08-2 | 16.0 | Yaşlı adam gülümsüyor; kamera yükselerek kapanıyor. |
