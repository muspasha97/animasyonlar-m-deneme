---
film_id: manzara-penceresi
baslik: "Manzara Penceresi"
revizyon: r03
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

# Manzara Penceresi (sinematik)

İki katlı bir evin üst katındaki odada kamera önce pencereden dışarıdaki akşam manzarasını (vadi, göl, orman ve dağlar) gösterir. Ardından ev sahibi Kerem, elinde kahve fincanıyla yürüyerek kadraja girer; kamera el hizasından yavaşça yukarı çıkarak onu camın kenarında dışarıdaki manzarayı izlerken gösterir.

## Fizik ve mantık denetimi

| Kimlik | Olgu | İlke | Sayısal bağ | Doğrulama |
| --- | --- | --- | --- | --- |
| FZ-01 | Akşam güneşi ve iç mekân gölgeleri | P1, P2 | `ic-aksam` ışığı arka duvardaki pencereden (`z = -2,25`) içeri girer; gölgeler pencereden odaya (`+z`) düşer. | S01-K08-1 |
| FZ-02 | Komodin lambası | P1 | Sıcak ışık masa lambasının ampulünden yayılır. | S04-K08-1 |
| FZ-03 | Yürüyüş ve kahve fincanı | P8, P10 | Kerem 3,0 m yolu 3,6 sn'de (`0,83 m/sn`) yürür; fincan sağ el konumuna (`[-0.25, 0.86, 0.16]` yerel) bağlıdır. | S02-K08-1 |
| FZ-04 | İkinci kat perspektifi | P11 | Vadi tabanı ve göl `y = -5,0 m` kotunda, ağaçlar ve uzak evler vadi tabanında, dağ silsileleri `z = -46..-76 m` geridedir. | S03-K08-1 |

## Zaman çizelgesi

| Sıra | Sahne kimliği | Sahne adı | Zaman aralığı (sn) | Geçiş | Durum |
| --- | --- | --- | --- | --- | --- |
| 1 | S01 | Camdan manzara | 0.0–4.0 | Kesme | Üretime hazır |
| 2 | S02 | Kadraja giriş | 4.0–8.2 | Kesme | Üretime hazır |
| 3 | S03 | Yükselen bakış | 8.2–13.4 | Kesme | Üretime hazır |
| 4 | S04 | Akşam huzuru | 13.4–18.0 | Kararma | Üretime hazır |

## Prova ve kabul

| Ölçüt | Zaman (sn) | Ölçüt |
| --- | --- | --- |
| S01-K08-1 | 2.0 | Pencere odanın içinden görünür; dışarıdaki göl, orman ve dağ manzarası seçilir, karakter henüz kadrajda değildir. |
| S02-K08-1 | 6.2 | Kamera el hizasında; Kerem arkadan yürüyerek kadraja girmiş, sağ elinde kahve fincanı görünür. |
| S03-K08-1 | 11.5 | Kamera omuz hizasına yükselmiş; Kerem camın kenarında durmuş dışarıdaki manzaraya bakar. |
| S04-K08-1 | 15.5 | Sağ-arka açıdan Kerem sağda elinde kahve fincanıyla, solda camdan vadi ve göl manzarası görünür. |
