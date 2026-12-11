# Gelişim günlüğü

Her oturumda yapılan geliştirmeler; en yenisi en üstte. Durum işaretleri: ✅ denendi ve çalışıyor · ⏳ yapıldı, henüz denenmedi · ❌ sorun var.

---

## 2026-12-10 / 12 — Film motoru, bulut yönetmeni, görselden animasyon

**Büyük değişiklik:** Filmler artık hazır bir film motoruyla (`ortak/motor/`) yapılıyor; yapay zekâ yalnızca "ne olacak"ı yazıyor (sahne, nesneler, karakterler, çekimler). Işık, gölge, fizik, kamera ve ses motorda.

| Ne | Durum |
|---|---|
| Film motoru: ışık hazırları, gök, su (yansıma, yağmur halkası), hava, lamba (ışık + koni + havuz tek noktada), karakter (yürüme, oturma, yatağa oturup uzanma, bakış, ifade), kamera planı | ✅ 4 örnek filmde |
| Bulut yönetmeni: fikir → Gemini (ücretsiz) senaryo + kod yazar → hat dener → hata ya da kare sayfası geri gider → en çok 3 düzeltme → prova | ✅ sonbahar-parki |
| Aynı karenin her seferinde farklı çizilmesi (alan derinliği efekti yaprakları rastgele boyutta çiziyordu) | ✅ düzeldi |
| Kamera bir engele takılınca özneye yapışıp karakterin içine giriyordu; artık önce açık bir açı arıyor | ✅ |
| Videoda ara ara ekranı kaplayan beyaz leke (tek bozuk pikselin parlamayla yayılması) | ✅ düzeldi |
| Kamera ışık konisinin içine girince koni ekranı dolduruyordu | ✅ |
| Saç alnı ve kaşları örtüyordu | ✅ |
| Arka plan dağı tek koniydi → sırtlı sıradağ | ✅ |
| Ağır sahnede render takılırsa daha az paralel sayfayla kendiliğinden yeniden dener | ✅ |
| **Görselden animasyon:** resim + derinlik haritası (Depth Anything) → sahneyi saran 2.5B panorama; önünde motorun karakterleri ve nesneleri | ✅ geçici resimle |
| Resmi yapay zekânın üretmesi (Cloudflare FLUX, ücretsiz kota) | ⏳ köprü yayınlanınca |
| Telegram: düz mesajla fikir + görünüm düğmeleri, fotoğrafla tarz, `/duzelt` | ⏳ köprü yayınlanınca |

---

## 2026-12-01 (akşam) — İlk gerçek film ve kurallar sürüm 3

### 1. Telegram köprüsü
| # | Sorun | Yapılan | Durum |
|---|---|---|---|
| 1.1 | Bot her mesaja "Sohbet kimliğin…" diyordu, gönderimi kabul etmiyordu | Köprü kurulumu (`kopru`) sohbet kimliği eklenmeden önce çalışmıştı; yeniden çalıştırıldı | ✅ "Köprü hazır" mesajı geldi |
| 1.2 | 📋 Yapıştır sayfasında masaüstü Telegram'da gönder düğmesi çalışmıyordu | Sayfaya görünür **🚀 Gönder** düğmesi; gönderilemezse nedeni kırmızı satırda yazıyor (``` işareti düşmüş / dosya bloğu yok / film_id yok); sayfa önbelleğe alınmıyor | ✅ yayında (sürüm 2) ama düğme yine çalışmadı |
| 1.3 | Aynı sorunun kökü: sayfa betiği Telegram'ın kurulum satırında duruyordu | Sayfa sürümü 3: Telegram'ın alt düğmesi kaldırıldı, kendi düğmeler önce bağlanıyor, Telegram hatası sayfayı durdurmuyor ve ekrana yazılıyor | ⏳ GitHub'da; Actions › kopru çalıştırılınca yayına girer |
| 1.4 | — | **Dosya ile gönderim**: GPT'nin verdiği `.film.md` dosyası bota atıldı, prova başladı | ✅ asıl yol bu oldu |

### 2. İlk gerçek film: `isiga-dogru` r01 (watercolor, 15 sn)
- ChatGPT yazdı, dosya olarak verdi, bota atıldı. Prova **ilk turda yeşil**: doğrulama 0 hata, 0 uyarı. Ses −15,2 LUFS (hedef −14; küçük uyarı).
- Hikâye, ritim, kamera ve kabul kareleri beğenildi.
- Bulunan üç sorun (kodda nedenleri):
  1. **Işık ile lamba uyuşmuyor:** lamba x ≈ 1430'da, ışık havuzu x = 1085 → 937'de; ikisi ayrı sayılarla yazılmış.
  2. **Kâğıt tekne fiziğe aykırı:** konum ve açı elle anahtar karelerle yazılmış; 0,25 sn'de 13°'den −2°'ye savruluyor, suyla birlikte inip çıkmıyor, hızı akıntı çizgileriyle uyuşmuyor, yansıması yanlış açıda.
  3. **Sesler doğal değil:** hattaki `damla` sesi kayan saf bir sinüstü ("bluup"); her damla aynıydı.

### 3. Kural dosyaları sürüm 3
**SENARYO-KURALLARI**
- ÇEKİRDEK'e iki değişmez kural: **13** fizik ve mantık tutarlılığı, **14** doğal ses. Yedinci aşama artık "Kabul, fizik ve devir".
- Yeni **§18 Fizik ve mantık denetimi**:
  - 12 temel ilke: P1 ışık kaynağı, P2 gölge, P3 yansıma, P4 yerçekimi, P5 yüzme, P6 akıntı, P7 eylemsizlik, P8 neden–sonuç, P9 ölçek, P10 süreklilik, P11 perspektif, P12 ses fiziği.
  - Kurallar S18.1–S18.6: senaryoda FZ tablosu zorunlu; bağlı iki şey tek sayıyla yazılır; cansız nesneler kuvvetle tarif edilir; abartı serbest ama yön, sıra ve konum bozulmaz; devirden önce denetim; kritik bağ bir kabul ölçütüne bağlanır.
  - Örnek FZ tablosu.
- **S8.13:** cansız nesnenin hareketi kuvvetten gelir; elle açı dizisi yazılmaz.
- **S9.11–S9.14 doğal ses:**
  - her ses gerçek kaynağının sesidir (kaynak · malzeme · eylem · büyüklük · mesafe)
  - tekrar eden sesler farklıdır
  - büyük kaynak pes, uzak kaynak boğuk
  - ambiyans görüntüdeki ortamla aynıdır
- **S11.8:** her ışığın kaynağı var ve konumu kaynaktan türetilir.
- Şablona (Ek A) `ses_stili: dogal | stilize` alanı ve "Fizik ve mantık denetimi" tablosu eklendi. Devir listesine, sık hatalara ve son hatırlatmaya ilgili maddeler eklendi.

**KOD-KURALLARI**
- ÇEKİRDEK'e üç değişmez kural:
  - **16** ışık tek kaynaktan
  - **17** fiziksel hareket benzetimle
  - **18** sesler doğal

  Akışa "FİZİK DENETİMİ" adımı eklendi.
- Yeni **§21 Fizik ve mantık** (C21.1–C21.9):
  - Işık kaynağı tek sabit (`ISIK`); lamba resmi, havuz, şerit ve gölge ondan hesaplanır.
  - Yansıma ayna kuralıyla çizilir.
  - `benzet()`: film başlamadan sabit adımla bir kez hesaplanan basit fizik (kaldırma, sürükleme, sönüm). Ayrı bir fizik motoru gerekmez.
  - Su yüzeyi, damla halkaları ve akıntı fonksiyonu: dar kanalda su hızlanır.
  - Hedef konuma akıntı hızı ayarlanarak varılır.
  - Teslimde FİZİK DENETİMİ bloğu yazılır.
  - Örnek kod Node'da denendi: tekne hiç geri gitmiyor, ani savrulma yok, sonuç her seferinde aynı.
- Yeni **§15.8 Doğal ses** (C15.11–C15.14): doğal ve yapay ses türlerinin listesi, her tekrarda perde/şiddet farkı (örnek kod), büyüklük ve mesafe, ortam sesi.
- **C19.4:** kullanıcı fizik, mantık ya da ses hatası bildirirse bütün film o ilkeye göre yeniden denetlenir.
- **C20.4 artık zorunlu:** GPT cevabı `<film_id>.film.md` dosyası olarak da verir. Kapanış cümlesi: "dosyayı bota gönder".
- Ses tablosuna yeni türler ve `uzak` parametresi eklendi; yapay türler işaretlendi.

**PROJE-TALIMATI:** §18, §21, FİZİK DENETİMİ ve dosya teslimi eklendi (1355 karakter).

### 4. Üretim hattı (Actions)
| Dosya | Değişiklik | Durum |
|---|---|---|
| `scripts/ses.py` | `damla` yeniden yazıldı: çarpma + kısa sıçrama + kabarcık sesi, her damla biraz farklı, iri damla için `buyuk` | ⏳ |
| `scripts/ses.py` | Yeni sesler: `sicrama` (suya düşen cisim), `amb:akinti` (akan su), `amb:yagmur` + `yuzey: 'su'` (suya düşen yağmur) | ⏳ |
| `scripts/ses.py` | Her seste `uzak` (0–1): uzak ses kısık ve boğuk | ⏳ |
| `scripts/dogrula.py` | Yeni ses türleri tanınıyor | ⏳ |
| `scripts/dogrula.py` | **E21** uyarısı: senaryoda fizik denetimi tablosu yok. **E22** uyarısı: yapay ses var ama ses stili doğal | ⏳ |

### 5. Sıradaki kontrol (T7 tur 2)
1. Yeni iki kural dosyasını ve talimatı ChatGPT projesine yükle; GPT'den `isiga-dogru` r02'yi iste.
2. r02 gelince bak:
   - [ ] Senaryoda "Fizik ve mantık denetimi" tablosu (FZ-01…) var mı?
   - [ ] Cevapta FİZİK DENETİMİ bloğu var mı, dosya olarak verdi mi?
   - [ ] Işık havuzu lambanın altında mı?
   - [ ] Tekne suyla birlikte iniyor-çıkıyor mu, akıntıya uyuyor mu, ani savrulma yok mu, yansıması doğru mu?
   - [ ] Damla ve yağmur sesleri doğal mı, her damla farklı mı?
   - [ ] Raporda E21/E22 uyarısı çıktı mı?
3. Mini App sürüm 3'ü yayına al (Actions › kopru) ve masaüstünde 📋 Yapıştır'ı dene.

Commit'ler: `80aeedb`, `cdceb6b`, `e0948e3` (köprü) · `0ebd132` (kurallar sürüm 3 + ses + doğrulama).
