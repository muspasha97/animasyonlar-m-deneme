# Animasyon Fabrikası — Claude Code için notlar

Bu repo, ücretsiz bir yapay zekâ sohbetinde yazılan film kodunu **GitHub Actions'ta yapay zekâsız** filme çeviren bir hattır. Kullanıcıyla Türkçe konuş.

**Son durum ve sıradaki işler: `docs/DEVAM-NOTU.md`** (yeni sohbette önce onu oku).

## Değişmez kurallar
- **Kullanıcının bilgisayarında ağır iş yok.** Yerelde render, `npm install`, tarayıcı otomasyonu ya da ffmpeg kodlaması çalıştırma. Her üretim Actions'ta (`.github/workflows/film.yml`) yapılır. Yerelde yalnızca dosya düzenle, sözdizimi denetle (`node --check`, `py_compile`), git kullan.
- **Ücretli servis yok.** Bulutta yalnız ücretsiz katman LLM (kullanıcı onayladı, 2026-12-10): Gemini (`GEMINI_API_KEY`), yedek OpenRouter `:free` / Groq. Kota dolarsa film beklemeye kalır; bu kabul edildi.
- Bir film için kural dosyaları bağlayıcıdır: `KURALLAR/SENARYO-KURALLARI.md`, `KURALLAR/KOD-KURALLARI.md`, motor yolunda `KURALLAR/MOTOR-KILAVUZU.md` (varsayılan yol: KOD §22, SENARYO §19); bulut yönetmeni ayrıca `KURALLAR/YONETMEN-TALIMATI.md`. Film kodu yazarken bunlara harfiyen uy. Hat (scripts/) bu sözleşmeyi uygular; kural değişirse betikleri de güncelle, tersi de geçerli.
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
| `scripts/katalog.py` | 99 konseptlik katalog (README, Issue formu, film.yml seçenekleri); sonunda `kurallar.py`'yi çağırır |
| `scripts/kurallar.py` | Kural dosyalarının üretilen bölümleri: SENARYO Ek C (örnek senaryo) ve Ek D (katalog), KOD Ek A (örnek kod), kaynak `filmler/ilk-deneme/` |
| `scripts/telegram.py` | Actions → Telegram: başladı, rapor + kontak + video + düğmeler, istek hatası, paket dosyası. Sır yoksa sessizce atlar |
| `ortak/motor/` | Film motoru (three.js): `film({...})` tanımından ışık, gölge, gök, su (yansıma, yağmur halkası), hava, fizik (`yuzer`, `duser`), karakter, kamera planı (referans an, engel), ses zamanlaması. Kılavuz `KURALLAR/MOTOR-KILAVUZU.md` |
| `ornekler/` | Motor örnek filmleri (gece-tekne sinematik, iyi-geceler çizgi film, parkta-top basit); yönetmene örnek olarak da verilir |
| `scripts/hareket.py` | Videodan E23 beklenmeyen kesme, E24 ani belirme, E25 durağanlık |
| `scripts/yonetmen.py` + `yonet.yml` | Bulut yönetmeni: fikir → LLM senaryo + motor kodu → hızlı deneme (`SADECE_KONTROL=1 uret.sh`) → hata/kontak sayfası LLM'e → ≤3 tur → commit → film.yml prova |
| `test.yml` | `ortak/`, `ornekler/`, `scripts/` değişince örnek filmleri prova eder (artifact `test-<film>`); `.github/actions/hazirlik` ortak kurulum |
| `kopru/worker.js` | Telegram ↔ GitHub köprüsü (Cloudflare Worker, LLM yok): 📋 Yapıştır Mini App'i, belge alma → `gelen/` commit, düğmeler/komutlar → workflow_dispatch. Kurulum `kopru.yml` + `kopru/kur.py` |

## Ana giriş yolu: ChatGPT Free + Telegram
- Kullanıcı ChatGPT projesine iki kural dosyasını ekler, `KURALLAR/PROJE-TALIMATI.md` metnini proje talimatına yapıştırır. Bunun nedeni, Free planda projeye en fazla 5 dosya ve günde 3 yükleme hakkı olması. ChatGPT proje dosyalarında arama yapar, her mesajda bütünüyle okumaz; bu yüzden kurallar başta ÇEKİRDEK, sonda son hatırlatma biçiminde. GPT tek cevap verir (KOD-KURALLARI §20 biçimi) ve aynısını `<film_id>.film.md` dosyası olarak verir; kullanıcı dosyayı bota atar (doğrulanan yol; 📋 Yapıştır yedek). Kurallar sürüm 3: fizik denetimi (SENARYO §18, KOD §21) ve doğal ses (S9.11, §15.8).
- Kural dosyalarındaki kural kimlikleri (S…, C…, §numaraları) hatta ve raporlarda geçer: yeniden numaralandırma, yeni kural sona eklenir. Senaryodaki front matter, "Zaman çizelgesi" ve "Prova ve kabul" satır biçimleri `dogrula.py` tarafından okunur.
- Köprü `gelen/<zaman>-<film>.film.md` commit'ler (kullanıcının PAT'ı, bu yüzden push film.yml'yi tetikler). `issue_al.py` dosyayı `filmler/<id>/`'ye dağıtır, `gelen/` dosyası bot commit'inde silinir.
- Teslim biçimi değişirse üç yeri birlikte güncelle: KOD-KURALLARI §20 + PROJE-TALIMATI.md, `issue_al.py` (`teslim_oku`, `kod_bloklari`), `kopru/worker.js` (`incele`).
- Sırlar: `TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`, `KOPRU_GH_TOKEN` (fine-grained: contents + actions write), `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Token'lar asla sohbete, loga ya da dosyaya yazılmaz.
- ChatGPT Free GitHub'a yazamaz (Codex Cloud ücretli); bu yüzden köprü var.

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
- Telegram istemcileri ters tırnak, `**`, `__` işaretlerini biçimlendirmeye çevirir: kod asla düz mesajla alınmaz, yalnızca Mini App (`/yapistir`) ya da belge.
- Kabuktaki heredoc'la Türkçe/ters bölü içeren Python betiği yazma (kaçışlar bozuluyor); Write/Edit aracını kullan.
