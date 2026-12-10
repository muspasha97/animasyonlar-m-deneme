---
film_id: parkta-top
baslik: "Parkta Top"
revizyon: r01
durum: Üretime hazır
istek: prova
konsept: basit
sure: 10
kadraj: "16:9"
fps: 24
dil: tr
anlatici: yok
altyazi: yok
muzik: yok
ses_stili: dogal
---

# Parkta Top (motor örneği · basit)

Top sekip yuvarlanır; Can peşinden koşar, topa eğilir ve kameraya el sallar.

## Fizik ve mantık denetimi

| Kimlik | Olgu | İlke | Sayısal bağ | Doğrulama |
| --- | --- | --- | --- | --- |
| FZ-01 | Topun düşüşü | P9 | g = 9,81; sekme 0,5; temas anlarında otomatik "thump". | S01-K08-1 |
| FZ-02 | Koşu | P8 | Adım fazı mesafeden; topun durduğu yere (≈3,7; 1,1) koşar. | S02-K08-1 |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Geçiş | Durum |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | Top | 0.0–2.0 | Kesme | Üretime hazır |
| 2 | S02 | Can | 2.0–10.0 | Kararma | Üretime hazır |

## Prova ve kabul

| Ölçüt | Zaman (sn) | Ölçüt |
| --- | --- | --- |
| S01-K08-1 | 1.0 | Top havada ya da sekerken. |
| S02-K08-1 | 4 | Can topa koşuyor. |
| S02-K08-2 | 8 | Can el sallıyor. |
