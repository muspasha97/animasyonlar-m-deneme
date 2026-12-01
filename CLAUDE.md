# Film hattı: senaryodan bitmiş filme

Bu repo tekrar kullanılabilir bir animasyon üretim hattıdır. Kullanıcı bir senaryo verdiğinde (metin, dosya ya da klasör, referans görsellerle ya da onlarsız), bu sürecin sonunda **bitmiş bir MP4** teslim edilir. Kullanıcıyla Türkçe konuş; kod ve yorumlar İngilizce.

## Değişmez kurallar
- **Kullanıcının bilgisayarında ağır iş yok.** Yerelde `npm install`, Remotion Studio, render, ffmpeg kodlaması ya da tarayıcı otomasyonu çalıştırma. Bütün kurulum ve render işleri GitHub Actions'ta (`.github/workflows/render.yml`) yapılır. Yerelde yalnızca dosya yazılır, git kullanılır ve `scripts/render.sh` çalıştırılır.
- **Ücretli servis ya da API anahtarı kullanma.** Bir şey gerekiyorsa önce sor.
- **cinecode ve Concat kullanılmaz.**
- Referans görseller konsepttir. Ekrana yapıştırılmaz, pan/zoom slayt gösterisi yapılmaz. Karakterler ve mekânlar three.js ile kodla kurulur; hareket gerçekten canlandırılır.
- Telifli karakterlerin (film, oyun, çizgi roman) kopyası yapılmaz. Arketipten özgün bir tasarım çıkarılır ve kullanıcıya bir satırla bildirilir.
- Yapılamayan bir şey yapılmış gibi sunulmaz. Sınır dürüstçe söylenir (örneğin: "insan figürü stilize olur, fotogerçekçi olmaz").

## Klasörler
| Yol | Ne |
|---|---|
| `filmler/<slug>/` | Girdi: `SENARYO.md` (ya da kullanıcının dosyaları), `referanslar/`, `URETIM.md` (çekim listesi, kararlar, durum) |
| `src/films/<slug>/` | Filmin kodu: `index.ts` (FilmDef), `layout.ts` (ölçüler), sahneler, filme özel karakterler |
| `src/films/registry.ts` | Her film için bir satır |
| `src/engine/` | Ortak motor: `space.ts` (P() koordinatları), `CameraRig.tsx` (mm→FOV, yol), `Cloak.tsx` (yırtık kumaş), `SandHead.tsx` (hacimli parçacık), `film.ts` (tipler). Yeni genel bir parça yazıldığında buraya eklenir. |
| `public/<slug>/` | Sesler (CC0/açık lisans) ve `LICENSES.csv` |
| `render-request.json` | Buluttan istenen iş. `scripts/render.sh` yazar, elle düzenlenmez. |
| `teslim/<slug>/` | İnen sonuçlar (git'e girmez) |
| `.claude/skills/` | Remotion, motion-design, motion-doctrine, seam-craft, hairline-create, cartoon-3d-short. Eksikse `scripts/skills-kur.sh` ile kurulur. |
| `araclar/lemo-opuscar/styles/` | 100 görsel stil tarifi. Görünüm seçerken okunur. |

## Süreç (senaryo gelince)
Senaryo eksiksizse doğrudan üretime geçilir. Yalnızca filmi değiştirecek bir boşluk varsa (süre, en-boy oranı, müzik var mı yok mu) tek seferde sorulur. Kullanıcı aşamaları görmek isterse 3. ve 4. adımlardan sonra onay alınır; varsayılan, sona kadar gidip ara kareleri ilerleme olarak göstermektir.

1. **Kurulum:** `filmler/<slug>/` oluştur. Senaryoyu ve referansları buraya koy. `src/films/<slug>/index.ts` yaz ve `registry.ts`'e ekle.
2. **Çekim listesi** (`filmler/<slug>/URETIM.md`): saniye saniye vuruşlar (kamera, aksiyon, ses), mekânın metre cinsinden düzeni (`layout.ts`, senaryodaki ölçüler ya da makul öneriler), karakter listesi, görünüm (gerekirse lemo-opuscar stilinden), teknik değerler (varsayılan 1920×1080, 24 fps).
3. **Stil kareleri:** her ana bölümden 1–2 kare. `scripts/render.sh <slug> <comp> stills 0,240,...`. Kareleri incele (Read ile aç) ve kullanıcıya göster.
4. **Animatik:** kaba gövdeler, gerçek kamera yolu ve zamanlama. `draft` modunda tam süre. Kontak sayfasına bak.
5. **Canlandırma ve ses:** karakter hareketleri (zamanlamada motion-design ve motion-doctrine ilkeleri), kumaş, parçacık, ışık geçişleri. Sesler CC0 kaynaklardan web üzerinden bulunur, `public/<slug>/` klasörüne konur ve Remotion `<Audio>` ile yerleştirilir. Lisanslar `LICENSES.csv`'ye yazılır.
6. **Taslak:** `draft` modunda tam film. `REPORT.txt` (siyah kare, donma, ses seviyesi) ve kontak sayfası incelenir. Somut hatalar düzeltilir.
7. **Final:** `final` modunda (1,5 kat render, 1080p'ye küçültme, gren, -14 LUFS). Teslim: `teslim/<slug>/final-*/film.mp4`. Kullanıcıya dosya yolu ve kısa bir özet verilir: süre, neler yapıldı, bilinen sınırlar.
8. **Kontrol listesi:** senaryoda bir "son kontrol" listesi varsa madde madde işaretlenir.

## Remotion kuralları (bulutta swangle = ANGLE + SwiftShader ile)
- Bütün animasyon `useCurrentFrame()` ile sürülür. `useFrame()`, `Math.random()` ve saate bağlı kod yasak. Rastgelelik tohumlu (seed) olmalı.
- 3B içerik `<ThreeCanvas width height>` içinde. Canvas içindeki `<Sequence>` her zaman `layout="none"` kullanır.
- Koordinatlar senaryo düzeninde yazılır ve `P(x, y, z)` ile çevrilir (x sağ, y derin, z yukarı).
- Maliyeti düşük tut: tek gölge haritası (1024), bloom ve ekran uzayı efekti yok, en fazla ~20 bin parçacık. Gren, renk ayarı ve ses seviyesi bulutta ffmpeg ile yapılır.
- Her film için bir `<slug>` kompozisyonu (bütün film) olur; ayrıca gerektiğinde `<slug>-<bölüm>` kompozisyonları (hızlı test için).

## Bulut ve kota
- Özel repoda ayda 2000 ücretsiz dakika var. GitHub'ın verdiği sunucu 2 çekirdekli. Her `test`, `draft` ya da `final` çalıştırmasından sonra `REPORT.txt`'teki kare başına saniye not edilir; kalan kotayla bir sonraki işin süresi tahmin edilir. Gereksiz tam render alınmaz; önce `stills`.
- `scripts/render.sh` uzun sürer. Arka planda çalıştırılır; tamamlanınca sonucu okunur.
- Bir iş başarısız olursa betik başarısız adımı ve günlüğün son satırlarını yazar. Önce teşhis edilir, sonra düzeltilir.
