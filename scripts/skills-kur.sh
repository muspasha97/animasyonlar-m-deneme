#!/usr/bin/env bash
# Re-creates .claude/skills/ and araclar/lemo-opuscar/ on a fresh clone (text only, a few MB).
# Only folders are fetched (sparse checkout); no installs, no scripts are run.
set -euo pipefail
export MSYS_NO_PATHCONV=1
root=$(git rev-parse --show-toplevel); cd "$root"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
D=.claude/skills; mkdir -p "$D" araclar

sp() { # repo dir paths...
  local repo=$1 dir=$2; shift 2
  git clone -q --depth 1 --filter=blob:none --sparse "https://github.com/$repo.git" "$tmp/$dir"
  git -C "$tmp/$dir" sparse-checkout set --no-cone "$@"
}

sp remotion-dev/skills remotion /skills/remotion-best-practices/ /skills/remotion-create/ /skills/remotion-render/ /skills/remotion-multimedia/ /skills/remotion-docs/
cp -r "$tmp"/remotion/skills/* "$D/"
sp heygen-com/hyperframes hf /.claude/skills/motion-doctrine/ /.claude/skills/seam-craft/
cp -r "$tmp"/hf/.claude/skills/* "$D/"
sp LottieFiles/motion-design-skill lottie /skills/motion-design/
cp -r "$tmp/lottie/skills/motion-design" "$D/"
sp lucasmarkes/hairline hairline /skills/hairline-create/
cp -r "$tmp/hairline/skills/hairline-create" "$D/"
# claude-animated-shorts: skill + templates only; its private reference frames are not copied
sp mromidev/claude-animated-shorts shorts /SKILL.md /README.md /LICENSE /templates/
mkdir -p "$D/cartoon-3d-short" && cp -r "$tmp"/shorts/{SKILL.md,README.md,LICENSE,templates} "$D/cartoon-3d-short/"
# lemo-opuscar: style texts only (its skill would clone and install the whole library locally)
sp lemomo-ai/lemo-opuscar lemo "/styles/*/STYLE.md" /DIRECTOR.md /TECHNIQUE.md /LICENSE /README.md
mkdir -p araclar/lemo-opuscar && cp -r "$tmp"/lemo/{styles,DIRECTOR.md,TECHNIQUE.md,LICENSE,README.md} araclar/lemo-opuscar/

grep -l '^hooks:' "$D"/*/SKILL.md && echo "WARNING: a skill defines hooks, review it" || echo "skills ready (no hooks): $(ls "$D" | tr '\n' ' ')"
