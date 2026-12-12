#!/usr/bin/env bash
# Film üretimi (Actions içinde; yapay zekâ yok). Ortam: FILM, ISLEM (prova|final), KONSEPT.
# Aşamalar: kopyala → fontlar → kontrol → doğrula → render → ses → birleştir → okuma kontrolü → ölçüm → kontak sayfası
# Her aşamanın günlüğü cikti/<aşama>.log; durulan aşama cikti/durum.txt; rapor.py bunları okur.
set -uo pipefail
KOK=$(pwd)
LIB="$KOK/lib"
OUT="$KOK/cikti"
PY="$LIB/.venv/bin/python"
D="films/$FILM"
KAYNAK="${KAYNAK:-filmler}"   # test iş akışı ornekler/ verir
rm -rf "$OUT"; mkdir -p "$OUT/kareler"
durum() { echo "$1" > "$OUT/durum.txt"; echo "::notice::aşama: $1"; }
bitir() { echo "$1" > "$OUT/durum.txt"; echo "::warning::durdu: $1"; exit 0; }

# fon nesneleri (yapay zekâ görseli → 2.5B arka plan): resim yoksa üret, derinliğini çıkar (film klasörüne yazılır)
if grep -qE "tur:[[:space:]]*['\"]fon['\"]" "$KOK/$KAYNAK/$FILM/index.html" 2>/dev/null; then
  durum gorsel
  "$PY" "$KOK/scripts/gorsel.py" film --film "$KOK/$KAYNAK/$FILM" > "$OUT/gorsel.log" 2>&1 || { cat "$OUT/gorsel.log"; bitir "gorsel"; }
fi

durum kopyala
rm -rf "${LIB:?}/$D"; mkdir -p "$LIB/films"
cp -r "$KOK/$KAYNAK/$FILM" "$LIB/$D" || bitir "kopyala"
rm -f "$LIB/$D/LLM-PAKETI.md"
# ortak kütüphane (film motoru): sayfalar /ortak/... ile içe aktarır
rm -rf "${LIB:?}/ortak"; [ -d "$KOK/ortak" ] && cp -r "$KOK/ortak" "$LIB/ortak"
# Poly Haven (CC0) modelleri / HDRI / dokular: filmde başvuru varsa indir (önbellek ~/.cache/polyhaven)
if grep -qE "polyhaven:|hdri[[:space:]]*:|[dD]oku[[:space:]]*:[[:space:]]*['\"]" "$KOK/$KAYNAK/$FILM/index.html" 2>/dev/null; then
  durum varlik
  python3 "$KOK/scripts/polyhaven.py" "$LIB/$D" "$LIB/ortak" > "$OUT/varlik.log" 2>&1 || { cat "$OUT/varlik.log"; bitir "varlik"; }
fi

durum fontlar
"$PY" "$KOK/scripts/fontlar.py" "$LIB/$D" > "$OUT/fontlar.log" 2>&1 || echo "fontlar.py hata verdi" >> "$OUT/fontlar.log"

durum kontrol
cp "$KOK/scripts/kontrol.mjs" "$LIB/kontrol.mjs"
( cd "$LIB" && timeout 900 node kontrol.mjs "$D" --out "$OUT" --islem "$ISLEM" ) > "$OUT/kontrol.log" 2>&1
echo $? > "$OUT/kontrol.exit"

durum dogrulama
"$PY" "$KOK/scripts/dogrula.py" --film "$KOK/$KAYNAK/$FILM" --cikti "$OUT" --islem "$ISLEM" --konsept "${KONSEPT:-senaryodaki}" --lib "$LIB" > "$OUT/dogrulama.log" 2>&1
DOG=$?
cat "$OUT/dogrulama.log"
[ "$DOG" -eq 0 ] || bitir "dogrulama"
# shellcheck disable=SC1091
. "$OUT/ayar.env"
# yönetmen döngüsü: yalnız kontrol + doğrulama + kareler (render yok, hızlı tur)
if [ "${SADECE_KONTROL:-0}" = "1" ]; then
  cp "$KOK/$KAYNAK/$FILM/senaryo.md" "$OUT/" 2>/dev/null || true
  durum kontrol-tamam
  exit 0
fi

durum render
# gerçekçi sahnelerde (PBR dokular, iskeletli insan) SwiftShader karesi 30 sn'yi aşabilir: ekran görüntüsü sınırı 180 sn
sed -i "s/page.screenshot({ type: 'jpeg', quality: 95 })/page.screenshot({ type: 'jpeg', quality: 95, timeout: 180000 })/" "$LIB/core/render/video.mjs" 2>/dev/null || true
WK=$(nproc); [ "$WK" -gt 6 ] && WK=6
# yazılım GPU'su (SwiftShader) paralel sayfalarla tıkanabilir (kare başına 30 sn sınırı): başarısızsa 2 sayfayla bir kez daha
if ! ( cd "$LIB" && node core/render/video.mjs "$D" --fps "$FPS" --workers "$WK" --size "${W}x${H}" --out "$OUT/video.mp4" ) > "$OUT/render.log" 2>&1; then
  echo "::warning::render $WK sayfayla başarısız; 2 sayfayla yeniden deneniyor"
  mv "$OUT/render.log" "$OUT/render-1.log"
  ( cd "$LIB" && node core/render/video.mjs "$D" --fps "$FPS" --workers 2 --size "${W}x${H}" --out "$OUT/video.mp4" ) > "$OUT/render.log" 2>&1 || bitir "render"
fi
tail -3 "$OUT/render.log"

durum ses
if grep -q '"VO": *\[ *{' "$OUT/meta.json" 2>/dev/null || "$PY" -c "import json,sys;m=json.load(open('$OUT/meta.json'));sys.exit(0 if m.get('VO') else 1)"; then
  "$PY" -m pip install -q edge-tts >> "$OUT/ses.log" 2>&1 || true
fi
"$PY" "$KOK/scripts/ses.py" --meta "$OUT/meta.json" --lib "$LIB" --out "$OUT/mix.wav" >> "$OUT/ses.log" 2>&1 || bitir "ses"
tail -2 "$OUT/ses.log"

durum birlestir
( cd "$LIB" && sh core/render/mux.sh "$OUT/video.mp4" "$OUT/mix.wav" "$OUT/film.mp4" "$FPS" "$GREN" ) > "$OUT/mux.log" 2>&1 || bitir "birlestir"
tail -4 "$OUT/mux.log"

if [ "${TEXTS:-0}" = "1" ]; then
  durum okuma
  ( cd "$LIB" && timeout 900 node core/render/readcheck.mjs "$D" --size "${W}x${H}" ) > "$OUT/okuma.log" 2>&1
  echo $? > "$OUT/okuma.exit"
fi

durum hareket
"$PY" "$KOK/scripts/hareket.py" --video "$OUT/video.mp4" --meta "$OUT/meta.json" --out "$OUT" > "$OUT/hareket.log" 2>&1 || echo "hareket.py hata verdi" >> "$OUT/hareket.log"
tail -3 "$OUT/hareket.log"

durum olcum
{
  echo "--- süre ve akışlar"
  ffprobe -v error -show_entries format=duration:stream=codec_type,width,height,r_frame_rate -of compact "$OUT/film.mp4"
  echo "--- ses seviyesi (ebur128)"
  ffmpeg -nostats -v info -i "$OUT/film.mp4" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary:/,$p'
  echo "--- siyah kare (blackdetect)"
  ffmpeg -nostats -v info -i "$OUT/film.mp4" -vf blackdetect=d=0.4:pix_th=0.05 -an -f null - 2>&1 | grep -o 'black_start.*' || echo "yok"
} > "$OUT/olcum.txt" 2>&1

durum kontak
ls "$OUT"/kareler/aralik_*.jpg > /dev/null 2>&1 && \
  "$PY" "$LIB/core/render/sheet.py" "$OUT/kontak.jpg" "$OUT"/kareler/aralik_*.jpg --cols 5 --w 384 > "$OUT/kontak.log" 2>&1

cp "$KOK/$KAYNAK/$FILM/senaryo.md" "$OUT/" 2>/dev/null || true
durum tamam
