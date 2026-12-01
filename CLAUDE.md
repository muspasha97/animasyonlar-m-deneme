# Animasyon Fabrikası — Claude Code için notlar

Bu repo, ücretsiz bir yapay zekâ sohbetinde yazılan film kodunu **GitHub Actions'ta yapay zekâsız** filme çeviren bir hattır. Kullanıcıyla Türkçe konuş.

## Değişmez kurallar
- **Kullanıcının bilgisayarında ağır iş yok.** Yerelde render, `npm install`, tarayıcı otomasyonu ya da ffmpeg kodlaması çalıştırma. Her üretim Actions'ta (`.github/workflows/film.yml`) yapılır. Yerelde yalnızca dosya düzenle, sözdizimi denetle (`node --check`, `py_compile`), git kullan.
- **Ücretli servis yok.** Bulutta LLM yok (GitHub Models Temmuz 2026'da kapandı; gerek de yok).
- Bir film için **iki kural dosyası** bağlayıcıdır: `KURALLAR/SENARYO-KURALLARI.md`, `KURALLAR/KOD-KURALLARI.md`. Film kodu yazarken bunlara harfiyen uy. Hat (scripts/) bu sözleşmeyi uygular; kural değişirse betikleri de güncelle, tersi de geçerli.
- cinecode ve Concat kullanılmaz. Remotion ile yapılan eski çalışma `arsiv/remotion-kabus` dalındadır.

## Hat
| Parça | Görev |
|---|---|
| `scripts/issue_al.py` | Issue formu / yorum / elle / push isteğini okur, kodu `filmler/<id>/`'ye yazar |
| `scripts/paket.py` | `LLM-PAKETI.md`: kurallar + konseptin STYLE.md metni + senaryo (aşamaya göre) |
| `scripts/uret.sh` | kopyala → `fontlar.py` → `kontrol.mjs` → `dogrula.py` → render (lemo `video.mjs`) → `ses.py` → `mux.sh` → okuma kontrolü → ölçüm → kontak sayfası |
| `scripts/kontrol.mjs` | Sayfayı lemo `page.mjs` ile açar; sözleşme, tuval boyutu, yasak çağrılar, determinizm, kareler |
| `scripts/dogrula.py` | Senaryo ↔ kod uyumu, EV/MUSIC, parlaklık, süre tahmini; hata kodları E01–E20 |
| `scripts/ses.py` | EV (lemo sfx + ek efektler + ambiyans), MUSIC (synth:* + lemo sampler), VO (edge-tts) |
| `scripts/yayinla.sh`, `scripts/rapor.py` | Video → Release, kareler → `ciktilar` dalı, Issue yorumu |
| `scripts/katalog.py` | 99 konseptlik katalog (README, Issue formu, film.yml seçenekleri) |

- Kütüphane: lemo-opuscar, sabit sürüm `konseptler/lemo-surumu.txt`. Actions bunu `lib/` altına klonlar; film `lib/films/<id>/` olarak sunulur.
- Bulutta GPU yok: `LEMO_ANGLE=swiftshader`. ffmpeg 8 statik build (lemo 7+ ister).
- Hata kodu eklerken üç yeri birlikte güncelle: KOD-KURALLARI §18, `dogrula.py`/`kontrol.mjs`, `rapor.py`.

## Yeni film (bilgisayardan)
1. `filmler/<film_id>/senaryo.md` (SENARYO-KURALLARI Ek A şablonu) ve `index.html` (KOD-KURALLARI §4 iskeleti) yaz.
2. Push et (`filmler/**` tetikler; işlem senaryodaki `istek` alanından) ya da Actions › film › Run workflow.
3. Sonucu Actions özetinden ya da Releases'tan al.

Örnekler: `filmler/ilk-deneme/` (paper-lantern, Canvas2D, 20 sn) · `filmler/fener-adasi/` (lowpoly-island, three.js 3B, 8 sn).

## Bilinen tuzaklar (hat)
- raw.githubusercontent.com dal adıyla verilen linki dakikalarca önbellekte tutar ve sorgu parametresini yok sayar: kare linkleri commit SHA'lı verilir (`yayinla.sh`).
- `film.yml` checkout'u sığdır: push'ta değişen dosyalar olayın `commits` listesinden okunur (`issue_al.py`).
- Issue formu var olmayan etiketi ekleyemez: `film` etiketi iş akışında oluşturulur; başlığı `[Film]` ile başlayan Issue'lar da kabul edilir.
- `uret.sh` hata olsa da 0 döner (rapor ve yayın çalışsın diye); işi kırmızıya çeviren son adım `Sonuç`'tur.
