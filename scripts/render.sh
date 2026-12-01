#!/usr/bin/env bash
# Ask the cloud to render, wait, and download the result. Nothing heavy runs on this PC.
#
#   scripts/render.sh <film> <composition> <mode> [frames]
#     mode:   stills  only the listed frames as JPG (fast look)
#             test    listed frames + full composition at 1080p, with timing (cost measurement)
#             draft   960x540 video + checks + contact sheet
#             final   rendered at 1.5x, downscaled to 1080p, grain, -14 LUFS
#     frames: comma list, e.g. 0,120,480 (required for stills)
#
# Result: teslim/<film>/<mode>-<time>/ (REPORT.txt, stills/, film.mp4, contact.jpg).
# Auth: the GitHub login Git Credential Manager already stores; the token stays in memory only.
set -euo pipefail
export MSYS_NO_PATHCONV=1

film=${1:?film}; comp=${2:?composition}; mode=${3:?mode}; frames=${4:-}
root=$(git rev-parse --show-toplevel); cd "$root"
remote=$(git remote get-url origin)
repo=$(echo "$remote" | sed -E 's#(https://github.com/|git@github.com:)##; s#\.git$##')

token=$(printf 'protocol=https\nhost=github.com\n\n' | git credential fill 2>/dev/null | sed -n 's/^password=//p')
[ -n "$token" ] || { echo "No stored GitHub login. Run 'git push' once and sign in, then retry."; exit 1; }
py() { python "$@" | sed 's/[[:cntrl:]]$//'; }  # Windows python ends lines with CR
api() { curl -fsSL -H "Authorization: Bearer $token" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/$repo/$1"; }

cat > render-request.json <<EOF
{
  "film": "$film",
  "composition": "$comp",
  "mode": "$mode",
  "frames": "$frames",
  "requested": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
git add -A
git commit -q -m "render: $film $comp $mode ${frames:+[$frames]}"
git push -q origin HEAD:main
sha=$(git rev-parse HEAD)
echo "pushed $sha — waiting for the cloud run"

# wait for the run to appear, then to finish (checks once a minute; max 6 h)
run_id=""; status=""; conclusion=""
for i in $(seq 1 360); do
  sleep $([ -z "$run_id" ] && echo 15 || echo 60)
  json=$(api "actions/runs?head_sha=$sha&per_page=1" || true)
  run_id=$(echo "$json" | py -c "import json,sys;r=json.load(sys.stdin).get('workflow_runs',[]);print(r[0]['id'] if r else '')" 2>/dev/null || true)
  [ -z "$run_id" ] && continue
  read -r status conclusion < <(api "actions/runs/$run_id" | py -c "import json,sys;d=json.load(sys.stdin);print(d['status'], d['conclusion'] or '-')")
  echo "$(date +%H:%M) run $run_id: $status $conclusion"
  [ "$status" = "completed" ] && break
done

if [ "$conclusion" != "success" ]; then
  echo "RUN FAILED ($conclusion). Failed step and log tail:"
  api "actions/runs/$run_id/jobs" | py -c "
import json,sys
for j in json.load(sys.stdin)['jobs']:
  for s in j['steps']:
    if s['conclusion'] not in ('success','skipped',None): print('  job',j['id'],'step:',s['name'])
  print('JOB_ID',j['id'])" | tee /dev/stderr | sed -n 's/^JOB_ID //p' | head -1 | while read -r job; do
    curl -fsSL -H "Authorization: Bearer $token" "https://api.github.com/repos/$repo/actions/jobs/$job/logs" | tail -n 80
  done
  exit 2
fi

dest="teslim/$film/$mode-$(date +%Y%m%d-%H%M)"
mkdir -p "$dest"
git fetch -q origin "renders/$film"
git archive FETCH_HEAD | tar -x -C "$dest"
grep -q "$sha" <(git log -1 --format=%s FETCH_HEAD) || echo "warning: renders/$film is not from $sha"
echo "DONE -> $dest"
cat "$dest/REPORT.txt"
