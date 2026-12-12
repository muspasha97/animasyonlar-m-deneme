---
film_id: dag-evi
baslik: "Dağ Evi"
revizyon: r01
durum: Üretime hazır
istek: prova
konsept: sinematik
sure: 16
kadraj: "16:9"
fps: 24
dil: tr
anlatici: yok
altyazi: yok
muzik: yok
ses_stili: dogal
---

# Dağ Evi (motor örneği · gerçekçi)

Gün batımında dağ evinde bir adam masadaki fincanı alır, pencereye yürür, kahvesinden bir yudum alıp dağlara bakar.
Mobilya, zemin ve duvar Poly Haven (CC0); pencere manzarası ve ışık aynı yerin HDRI'ı; adam Quaternius (CC0) iskeletli insan.

## Fizik ve mantık denetimi

| Kimlik | Olgu | İlke | Sayısal bağ | Doğrulama |
| --- | --- | --- | --- | --- |
| FZ-01 | Güneş pencereden girer | P1, P2 | Güneş karşıdan (azimut 195°, 9°), HDRI'daki güneşle aynı yönde; ışık lekesi yerde. | S01-K08-1 |
| FZ-02 | Fincan elde | P3 | Fincan kavrama anından (4,82 sn) sonra avucun içinde; yürürken ve içerken elle birlikte hareket eder. | S01-K08-2 |
| FZ-03 | Yürüyüş | P8 | Klip fazı katedilen mesafeden (1,3 m / döngü); ayak kaymaz, ayak sesleri adım anlarında. | S01-K08-1 |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Geçiş | Durum |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | Fincan | 0.0–6.6 | Kesme | Üretime hazır |
| 2 | S02 | Pencere | 6.6–16.0 | Kararma | Üretime hazır |

## Prova ve kabul

| Ölçüt | Zaman (sn) | Ölçüt |
| --- | --- | --- |
| S01-K08-1 | 2.5 | Adam masaya yürüyor; pencerede gün batımı ve dağlar. |
| S01-K08-2 | 5.5 | Fincan adamın sağ elinde. |
| S02-K08-1 | 10.0 | Adam pencerenin önünde fincandan içiyor. |
| S02-K08-2 | 14.0 | Adam arkadan; dışarıda gün batımı ve dağlar. |
