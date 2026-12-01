# Film hattı

Senaryo ver, bitmiş film al. Claude Code bu klasörde açıldığında `CLAUDE.md`'deki süreci izler:
senaryo → çekim listesi → stil kareleri → animatik → canlandırma ve ses → taslak → final MP4.

- Bütün ağır işler (kurulum, 3B render, ffmpeg) **GitHub Actions**'ta yapılır; bilgisayarın yorulmaz.
- Sonuçlar `teslim/<film>/` klasörüne iner.
- Yeni bir bilgisayarda: repoyu klonla, `bash scripts/skills-kur.sh` çalıştır, Claude Code'u bu klasörde aç.

Kullanım: Claude'a "yeni film: <senaryo>" yaz (ya da senaryo dosyasını `filmler/<ad>/` içine koy).
