# KAMERA VE YAŞAYAN DÜNYA REHBERİ · sürüm 1

Bu rehber bulut yönetmeninin ve Blender yolunun bağlayıcı kamera, sahneleme, ışık, renk ve "yaşayan dünya" kurallarıdır. Çekim, sahneleme ve ışık ilkeleri `wuwangzhang1216/DirectorSKILL` (MIT lisanslı) bilgi deposundan özetlenip bu hatta uyarlanmıştır. Kural kimlikleri (G1…) yeniden numaralanmaz, yeni kural sona eklenir.

Altın kural: **Gerçek yaşamdan ayrılma.** Bir şeyi sahneye koyarken "gerçek bir evde/sokakta bu nasıl olurdu?" diye sor, cevabı da sahneye koy.

---

## G1. Çekim önce bir iş yapar
- Her çekim şu soruya cevap vermeli: **izleyici bu çekimde, önceki çekimde bilmediği neyi öğrendi?** Cevap yoksa çekimi at.
- İşlevler: tanıtma (mekân, atmosfer) · ilişki (iki kişi/iki şey arasındaki güç) · yakın plan (karar, duygu) · detay (hikâyeye hizmet eden nesne) · tepki (olayın sonucu) · bakış açısı (kimin gözüyle) · ortaya çıkış (izleyicinin bildiği değişir).
- Çekim boyu merdiveni (6 basamak): 1 çok geniş · 2 geniş (tüm boy + mekân) · 3 orta (bel üstü) · 4 orta yakın (göğüs üstü) · 5 yakın (baş + omuz) · 6 çok yakın (göz, ağız, el, nesne).
- Aynı açıdan kesmede boyu **en az 2 basamak** değiştir; açı 30° ya da daha fazla değişiyorsa 1 basamak yeter. Tek basamaklık aynı açı kesmesi "takılma" gibi görünür.
- Bir sahne en az 3 farklı boyda çekim içermeli. İlk çekim, mekânı tanıtan geniş çekimdir.
- Yüz ifadesi gereken anda (yüz kemikli karakterde) 4–5. basamak; eylem gereken anda 2–3. basamak.

## G2. Kamera yüksekliği ve açı
Yükseklik açıdan ucuz ve etkilidir. Önce yüksekliği seç, sonra açıyı; çoğu zaman bakış ekseni **yatay** kalsın.
| Yükseklik (merceğin eksen yüksekliği) | Anlamı | Ne zaman |
|---|---|---|
| 0–0,3 m | Dünya üstüne gelir | Korku, çocuk/hayvan bakışı; kısa tut |
| 0,6–1,0 m | Anıtsal ama çizgi film değil | Giriş, kahramanın gelişi |
| 1,2–1,4 m | Özneyi hafif yüceltir | Diyalogda sessiz güç kazanımı |
| **1,5–1,7 m** | Eşit, tarafsız (varsayılan) | Günlük sahne |
| 1,8–2,2 m | Gözlenen, biraz küçülmüş | Kurum baskısı, değerlendirilme |
| Tavan | Şema, kader | Yüz önemli değilse |
- Ölçü **öznenin göz hizasına** göredir: oturan özne için tüm değerler yaklaşık 0,4 m aşağı, çocuk için daha fazla iner.
- Karşılıklı konuşmada kamera, **karşıdaki kişinin** göz hizasında durur (ayaktakini oturanın gözünden, oturanı ayaktakinin gözünden çek).
- Alçak açı güç/tehdit, yüksek açı zayıflık/yargı demektir; kahramanı güçlü anında yukarıdan çekme. Eğik (Dutch) açı bir sahnede en fazla 2 kez.
- Profil: bir karar anında, geri durma. Omuz üstü: karşılaşma ve baskı. Arkadan: bilgi saklama (yüz yasak, merak doğar).

## G3. Mercek ve mesafe (mm değerleri 35 mm tam kare eşdeğeri; Blender'da doğrudan `lens`)
Mercek tek başına bir kadraj değildir; **mercek + mesafe** birlikte kadrajı verir.
| mm | Yüzde | Mekânda | Ne zaman |
|---|---|---|---|
| 18–24 | Yüze asla (burun şişer) | Oda içine "girmiş" geniş | Dar iç mekânı geniş göster, mekân karakter olsun |
| 28–35 | Dürüst, biraz geniş | Kişi + yer eşit | Günlük sahnenin ana mercek aralığı, iki kişilik |
| 40–50 | En doğal | Odanın bir parçası | Konuşma çekimleri, görünmez kurgu |
| 70–85 | Pohpohlayıcı, arka plan dokuya döner | Mekân kaybolur | Yakın plan, portre, düşünce, itiraf |
| 100–135 | Sıkışık, klinik | Katmanlar üst üste | Detay/el/nesne, uzaktan izleme |
- **Kadraj hesabı (16:9, 36 mm sensör):** yatay kadraj ≈ `36 ÷ mm × mesafe`, dikey kadraj ≈ `20,25 ÷ mm × mesafe`.
  - Baş + omuz (dikey ≈ 0,8 m) için: 50 mm → **2,0 m**, 85 mm → **3,4 m**.
  - Bel üstü (dikey ≈ 1,2 m): 35 mm → 2,1 m; 50 mm → 3,0 m.
  - Tüm boy (dikey ≈ 2,2 m): 28 mm → 3,0 m; 35 mm → 3,8 m.
  - Odanın tamamı (yatay ≈ 6 m): 24 mm → 4 m; 28 mm → 4,7 m.
- Yüze **0,9 m'den yakın** kamera koyma (35 mm üstü merceklerde de kadraj tepeyi keser). "Çok yakın" şikâyeti hemen her zaman bu hesabın atlanmasından gelir.
- Uzun mercek özneyi arka plana yapıştırır (sıkışmışlık), geniş mercek odaya hâkim kılar. Özneyi odanın içinde küçük göstermek için mercek geniş + kamera geri; özneye hâkimiyet vermek için geniş + yakın + özne kadrajda büyük.

## G4. Odak ve alan derinliği
- Her çekimin **tek bir odak noktası** vardır: yüzde göz; eylemde eylemi yapan el/nesne. Karar ver ve odağı oraya koy (Blender: `dof.focus_object`).
- Diyaframı çekime göre seç: geniş ve orta çekim f/4–f/8 (mekân okunsun), orta yakın f/2.8–f/4, yakın f/1.8–f/2.8. Her çekimi f/1.4'te çekme: izolasyon gereken anı harcamış olursun.
- Alan derinliği: mesafe 2 katına çıkarsa 4 kat artar; mercek 2 katına çıkarsa 4 kat azalır. 85 mm f/2'de yüzde göz net, kulak bulanıktır; oyuncu hareket edecekse f/4'e kapat ya da geri çekil.
- Odak değişimi (rack focus) yalnız tek bir düşünceye ait iki düzlem için (yüz → arkasındaki el), bir olay anında başlayıp tepkiden önce biter. Süs için kullanma.
- Arka plan bulanıklığı mekânı silmemeli: arka planda ne olduğu **okunabilsin** (G7 gereği orada yaşam var); sadece öznenin yanında dikkat dağıtmasın.

## G5. Kadraj (kompozisyon)
- Üçte kural: özne ya da gözler üçte çizgilerinden birinde.
- **Bakış boşluğu:** karakter nereye bakıyorsa kadrajın o tarafı geniş bırakılır (kadrajın yaklaşık 2/3'ü). Yüz kadrajın dibine, bakış yönünde duvara yapışmasın.
- Baş üstü boşluğu %5–10; yakın planda kesme çizgisi boyun/omuz hizası olsun, **eklem hizasından kesme** (diz, bilek, dirsek).
- Pencere, kapı, kolon kadraj içinde çerçeve olarak kullanılır ama **dikey bir kasa başın ya da yüzün içinden geçmesin**.
- Ön planda büyük bulanık bir şey (omuz, mobilya) ancak bilerek ve her zaman kadrajın bir kenarında olur; kadrajın %30'undan fazlasını kaplamaz.
- Silüet (arkadan ışık, yüz karanlık) yalnız bilinçli bir anda; yüzün okunması gereken çekimde dolgu ışığı ver.

## G6. Sahneleme: insanlar uzayda nasıl durur ve hareket eder
- **Önce sahneleme, sonra kamera:** insanlar nerede, ne yapıyor? Kamera bedenleri izler.
- Mesafe diyalogdur: 0–0,45 m yakınlık/tehdit · 0,45–1,2 m kişisel (dostluk, itiraf) · 1,2–3,6 m sosyal (iş, yabancı) · 3,6 m+ kamusal. Sahne içinde bölge değiştirmek en güçlü olaydır. Hareketi **metre ve saniye** ile yaz: "2,4 m → 0,6 m, 4 sn".
- Yaklaşan istiyordur; yerinde duran güçlüdür. Eşiğe (kapı, pencere) gelip duran henüz karar vermemiştir. Çıkışa yakın olan sahneyi bitirebilir.
- Yükseklik farkı güç demektir: ayakta ↔ sandalyede ≈ 0,4 m, yerde oturan ≈ 0,8 m.
- Yürüyüş hızı yaklaşık 1,3 m/sn; bir adım ≈ 0,7 m. Bir klipte **tek baskın kamera hareketi**; kamera ve özne aynı anda büyük hareket etmesin.
- Karakter bir şeye bakıyorsa o şey kadrajda ya da bir sonraki çekimde gösterilir (bakış–karşı çekim).
- 180° çizgisini koru; ekran yönü (soldan sağa yürüyen karakter) kesmede değişmesin.

## G7. YAŞAYAN DÜNYA (zorunlu)
**Boş duvar, boş raf, boş masa, boş sokak yasaktır.** Her mekân/nesne için üç soruyu sor ve cevabı sahneye koy:
1. Bu yerde gerçekte ne bulunur?
2. Bu nesnenin içinde/üstünde ne durur?
3. Birinin burada yaşadığına dair iz var mı? (kullanılmış fincan, yatık kitap, çıkarılmış ayakkabı…)

Mekân başına asgari donanım (Poly Haven seçkisinden kimlikle):
| Mekân | Asgari |
|---|---|
| Oturma odası | Duvarda **en az 3** asılı şey (farklı boy tablo `hanging_picture_frame_01..03`, `fancy_picture_frame_*`, ayna `ornate_mirror_01`, saat `wall_clock`); **kitaplık dolu** (raf başına 8–20 kitap, farklı renk, boy ve eğim; üstünde süs/bitki); kanepede **≥2 yastık** (`throw_pillows_01`) ve battaniye; sehpada fincan/kitap/vazo; halı; en az 1 lamba; 1–2 bitki; pencerede perde |
| Yatak odası | Yatak + yastık + battaniye (dağınıklık payı), komodin + lamba + saat, duvarda 2–3 çerçeve, zeminde terlik/ayakkabı, bitki |
| Mutfak | Tezgâhta su ısıtıcı (`vintage_electric_kettle`), kâse, şişe; asılı kap/saat; masada tabak ve bardak; tabure/sandalye |
| Çalışma odası/ofis | Masada laptop (`classic_laptop`), defter, lamba (`desk_lamp_arm_01`), kitap yığını; duvarda pano/harita/çerçeve; sandalye, bitki |
| Kafe/restoran | Masalarda şişe, tabak, bardak; arka planda **3–6 insan** (oturan, konuşan, yürüyen); duvarda çerçeve ve lamba |
| Sokak | Duvar + lamba (`street_lamp_*`) + bank; **3–8 yürüyen insan** (yakın/uzak, farklı yönlerde, farklı hızlarda), park etmiş araç, çöp kutusu, bitki; ışıklar yanıyor |
| Park/doğa | Farklı boyda ağaç ve çalı katmanları, yürüyüş yapan/bankta oturan insanlar, köpek, çiçek |

- **Düzensizlik payı:** simetri yok. Kitapların bir kısmı yatık, yastıklar farklı açıda, bir sandalye masadan hafif çekik, kapının yanında ayakkabı. Her şey "yerleştirilmiş" gibi dik durmasın.
- **Temas:** nesneler zemine/duvara/rafa değer; havada asılı ya da duvara gömülü nesne yok. Ölçek gerçekçi (kapı 2 m, masa 0,75 m).
- **Arka plan insanları** ana eylemle yarışmaz: ana odağın gerisinde, daha küçük/bulanık, farklı renk ve eylemde. Ana karakterin giysi rengi arka planın baskın renginden ayrışsın.
- Her sahnede yönetmen, kurulumdan önce **"Yaşam listesi"** yazar: odada kaç duvar/raf/masa var ve her birine ne konulacak. Liste boşsa film kurulmaz.

## G8. Işık
- **Kaynağı adlandır, ruh hali değil:** "pencereden giren alçak gün batımı güneşi, soldan", "abajur, sağ yarı". Kaynak yönü sahne boyunca sabit kalır; değişen yalnız oran olabilir.
- Üç rol: anahtar (şekil, yön) · dolgu (gölge detayı, oran) · **kenar ışığı** (özneyi arka plandan ayırır; "çamurlu" görüntünün ilk nedeni eksikliğidir) · göz ışığı (gözde küçük parlama; yoksa yüz ölü görünür).
- Yüzde oran (aydınlık:gölge): 1:1 sitcom, **2:1 günlük sahne**, 4:1 dramatik/gerilim, 8:1 gizlenen bir şey var, 16:1 yarı yok. Oranı sahne içinde oynat (2:1 → 8:1: biri yalan söylüyor).
- Yön: 45° üç çeyrek önden = anlatı varsayılanı; yandan 90° = bölünmüş; arkadan = saklı; alttan ışık yalnız bir kez ve hak ettiği anda.
- Zaman: **altın saat** = sıcak anahtar + soğuk gökyüzü dolgusu (turuncu–mavi karşıtlığı), uzun sert gölgeler. Karakter pencereye karşı duruyorsa yüzünü dolguyla kurtar (G5).
- Sert ışık için gölgeyi tarif et ("pencere kasasının sert gölgesi zeminde"), yumuşak için gölgeyi kaldır ("bulutlu", "beyaz duvardan yansıyan").

## G9. Renk
- Her sahnede **2 ana renk + 1 vurgu**. Sıcak ışık + soğuk gölge karşıtlığı (turuncu/mavi) en güvenli canlı görünümdür.
- **Nötr gri/boz duvar yasak:** duvar doygun bir boya rengi olsun; ışık sıcaksa duvar soğuk (mavi-yeşil, adaçayı, petrol), ışık soğuksa duvar sıcak (hardal, terakota, şeftali). Poly Haven duvar dokusu renkle çarpılır.
- Doygunluk: Blender'da bileşimde %10–20 artır (`doygunluk 1.1–1.2`), "AgX Punchy" bakışı; mat gri görüntü çıkarsa düzelt.
- Renk, hikâyeyi taşır: sıcak = güven/ev, soğuk = yabancılık/mesafe. Sahne içinde bir kez değişebilir.
- Giysi, duvar ve ışık aynı değerde (aynı koyuluk) olmasın; karakter arka plandan **değer ya da renk zıtlığıyla** ayrışmalı.

## G10. Kurgu ve tempo
- Mekân tanıtma 2–4 sn; konuşma/tepki çekimleri 2–5 sn; yakın planda bir kararı taşıyan çekim 3–6 sn.
- Her çekim bitişinde **bir şey olur** (bakış değişir, kapı açılır, biri girer). Hiçbir şey olmayan çekim kesilir.
- Kamera hareketi anlam taşır: yavaş ileri (baskı, fark ediş), yavaş geri (yalnızlık), takip (yolculuk), el kamerası (panik; kontrol sahnesinde kullanma), sabit (kontrol, sessizlik).
- Bir sahnede kamera hareketli çekimle sabit çekim dengeli karışır; üst üste 3 hareketli çekim koyma.

## G11. Bitirmeden önce kontrol listesi (kontak sayfasında kareler için)
- [ ] Boş duvar, boş raf, boş masa var mı? (G7)
- [ ] Mekânda yaşayan insan/yaşam izi var mı?
- [ ] Hangi çekimde kamera yüze 0,9 m'den yakın ya da tepe kesiliyor? (G3, G5)
- [ ] Her çekimde odak tek ve doğru yerde mi? (G4)
- [ ] Bakış yönünde boşluk var mı, baş kadrajın kenarına yapışmış mı? (G5)
- [ ] Kenar ışığı/göz ışığı var mı, yüz okunuyor mu? (G8)
- [ ] Duvar renkleri nötr gri/boz mu, görüntü soluk mu? (G9)
- [ ] Çekim boyları ve açılar çeşitli mi, ilk çekim mekânı tanıtıyor mu? (G1)
- [ ] Ana karakter arka plandan renk/değerle ayrışıyor mu? (G9)

## G12. Hikâye kümeleri (dekor rastgele doldurulmaz)
Kaynak fikir: `arjun988/blender-skills` set-dressing (MIT).
- Dekoru küçük **kümeler** halinde kur: önce küçük bir olay seç ("yarım kalmış kahve", "yeni okunmuş kitap"), o olayı anlatan 3–7 nesneyi birlikte koy, 1–2 kullanılmışlık izi ekle ve dur.
- Yoğunluk: ana eylem bölgesi az ama anlamlı nesne; orta plan destekleyen kümeler; arka plan seyrek ve okunur siluet.
- Yürüme yolu ve kamera görüşü açık kalır. Her yüzeyi aynı yoğunlukta doldurma; kapı ve pencereyi sebepsiz kapatma.
