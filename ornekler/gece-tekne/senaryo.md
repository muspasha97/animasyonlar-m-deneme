---
film_id: gece-tekne
baslik: "Gece Tekne"
revizyon: r01
durum: Üretime hazır
istek: prova
konsept: sinematik
sure: 14
kadraj: "16:9"
fps: 24
dil: tr
anlatici: yok
altyazi: yok
muzik: yok
ses_stili: dogal
---

# Gece Tekne (motor örneği · sinematik)

Yağmurlu bir gecede kâğıt tekne taş kanalda akıntıyla sürüklenir ve sokak lambasının ışığına girer.

## Fizik ve mantık denetimi

| Kimlik | Olgu | İlke | Sayısal bağ | Doğrulama |
| --- | --- | --- | --- | --- |
| FZ-01 | Lamba ve ışık havuzu | P1 | Işık, lambanın başındaki spot ışıktan gelir (motor: tek nesne). | S03-K08-2 |
| FZ-02 | Teknenin yüzmesi | P5–P7 | Akıntı 0,6 m/sn; tekne yuzer benzetimiyle sürüklenir, kanal duvarına çarparsa seker. | S02-K08-1 |
| FZ-03 | Yağmur | P4 | Rüzgâr 0,6 m/sn +x; damlalar lamba yakınında ışığı yakalar. | S01-K08-1 |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Geçiş | Durum |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | Yağmurlu sokak | 0.0–4.0 | Kesme | Üretime hazır |
| 2 | S02 | Akıntı | 4.0–8.0 | Kesme | Üretime hazır |
| 3 | S03 | Işığın altında | 8.0–14.0 | Kararma | Üretime hazır |

## Prova ve kabul

| Ölçüt | Zaman (sn) | Ölçüt |
| --- | --- | --- |
| S01-K08-1 | 2 | Kanal, yağmur, sokak lambası ve kâğıt tekne aynı kadrajda. |
| S02-K08-1 | 6 | Tekne kadrajın ortasında; yağmur ve akış görünür. |
| S03-K08-1 | 10.5 | Tekne ışık havuzuna giriyor; arka plan bulanık. |
| S03-K08-2 | 13 | Lamba başı, ışık konisi ve aydınlık su aynı dikeyde. |
