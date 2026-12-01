#!/usr/bin/env bash
# Sonuçları yayınlar: kareler ve kontak sayfası → 'ciktilar' dalı (<film>/), video → Release 'film-<film>'.
# Ortam: FILM, ISLEM, GH_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_ID. Çıktı: cikti/yayin.env (IMG_BASE, VIDEO_URL)
set -uo pipefail
KOK=$(pwd); OUT="$KOK/cikti"; REPO="$GITHUB_REPOSITORY"
[ -d "$OUT" ] || exit 0
IMG_BASE=""; VIDEO_URL=""

# 1) kareler → ciktilar dalı
if ls "$OUT"/kareler/*.jpg > /dev/null 2>&1; then
  TMP=$(mktemp -d)
  (
    cd "$TMP" || exit 1
    git init -q
    git config user.name "film-bot"; git config user.email "film-bot@users.noreply.github.com"
    git remote add origin "https://x-access-token:${GH_TOKEN}@github.com/${REPO}.git"
    for deneme in 1 2 3; do
      if git fetch -q --depth 1 origin ciktilar 2>/dev/null; then git checkout -q -B ciktilar FETCH_HEAD; else git checkout -q --orphan ciktilar; git rm -rq . 2>/dev/null || true; fi
      rm -rf "./$FILM"; mkdir -p "./$FILM"
      cp "$OUT"/kareler/*.jpg "./$FILM/"
      [ -f "$OUT/kontak.jpg" ] && cp "$OUT/kontak.jpg" "./$FILM/"
      [ -f README.md ] || printf '# Çıktılar\n\nActions tarafından üretilen prova kareleri. Her film bir klasör; her çalışmada yenilenir.\n' > README.md
      git add -A
      git commit -q -m "kareler: $FILM ($ISLEM, run $GITHUB_RUN_ID)" || true
      if git push -q origin ciktilar; then git rev-parse HEAD > "$OUT/ciktilar.sha"; break; fi
      sleep 4
    done
  )
  # Linkler commit SHA'sıyla verilir: dal adıyla verilen raw linkini CDN dakikalarca önbellekte tutar
  # (sorgu parametresini yok sayar), düzeltmeden sonra Issue'da eski kareler görünürdü.
  if [ -s "$OUT/ciktilar.sha" ]; then IMG_BASE="https://raw.githubusercontent.com/${REPO}/$(cat "$OUT/ciktilar.sha")/${FILM}"; fi
  rm -rf "$TMP"
fi

# 2) video → Release
if [ -f "$OUT/film.mp4" ]; then
  TAG="film-$FILM"; AD="$FILM-$ISLEM.mp4"
  cp "$OUT/film.mp4" "$OUT/$AD"
  if ! gh release view "$TAG" -R "$REPO" > /dev/null 2>&1; then
    gh release create "$TAG" -R "$REPO" --title "Film: $FILM" --prerelease \
      --notes "Actions tarafından üretildi. Prova: \`$FILM-prova.mp4\` · Final: \`$FILM-final.mp4\`" > /dev/null
  fi
  gh release upload "$TAG" "$OUT/$AD" -R "$REPO" --clobber && VIDEO_URL="https://github.com/${REPO}/releases/download/${TAG}/${AD}"
fi

{ echo "IMG_BASE=$IMG_BASE"; echo "VIDEO_URL=$VIDEO_URL"; } > "$OUT/yayin.env"
cat "$OUT/yayin.env"
