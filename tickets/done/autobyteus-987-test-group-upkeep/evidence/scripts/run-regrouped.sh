#!/bin/bash
# AC-005, round 2: runs every moved test once and keeps each test's name and status.
# usage: run-regrouped.sh <worktree> <out-dir> <layers.json>   (layers.json: layer key -> files, as `pnpm test-catalog:files` prints them)
wt="$1"; out="$2"; mkdir -p "$out"; out="$(cd "$out" && pwd)"; layers="$(cd "$(dirname "$3")" && pwd)/$(basename "$3")"; cd "$wt" || exit 2
sum="$out/summary.txt"; note() { echo "$*" | tee -a "$sum"; }
get() { python3 -c "import json,sys;d=json.load(open('$layers'));print('\n'.join(f for k,v in d.items() if k.startswith('$1') and (k=='$1' or '$1'=='web-probe-case') for f in v))"; }
step() { local name="$1" home="$2" s code; shift 2; s=$(date +%s)
  env -i PATH="$PATH" HOME="$home" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" "$@" > "$out/$name.log" 2>&1; code=$?
  note "$name: exit $code; $(( $(date +%s) - s ))s"; }
tmp() { cd "$(mktemp -d)" && pwd -P; }
: > "$sum"; note "# commit $(git rev-parse --short=10 HEAD); $(uname -sm); Node $(node -v); env -i; no gate variable; $(date -u +%Y-%m-%dT%H:%M:%SZ)"
R="--reporter=default --reporter=json"
step server-unit "$HOME" pnpm -C autobyteus-server-ts exec vitest run $(get server-unit | sed 's#^autobyteus-server-ts/##') --no-watch $R --outputFile.json="$out/server-unit.json"
step web-nuxt "$HOME" pnpm -C autobyteus-web test:nuxt $(get web-nuxt | sed 's#^autobyteus-web/##') --run --maxWorkers=2 $R --outputFile.json="$out/web-nuxt.json"
step web-electron "$HOME" pnpm -C autobyteus-web test:electron $(get web-electron | sed 's#^autobyteus-web/##') --run $R --outputFile.json="$out/web-electron.json"
for f in $(get server-e2e); do n=e2e-$(basename "$f" .e2e.test.ts); h="$(tmp)"
  step "$n" "$h" pnpm -C autobyteus-server-ts exec vitest run "${f#autobyteus-server-ts/}" --no-watch $R --outputFile.json="$out/$n.json"; rm -rf -- "$h"; done
for f in $(get web-probe); do n=probe-$(basename "$f" .mjs); h="$(tmp)"
  step "$n" "$h" pnpm -C autobyteus-web exec node "${f#autobyteus-web/}" --output-dir="$out/$n"; rm -rf -- "$h"; done
h="$(tmp)"; step probe-registered-cases "$h" pnpm -C autobyteus-web exec node tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases LRL-001,LRL-002,LRL-003,LRL-004,LRL-005,RXM-001,RXM-002,RXM-003 --output-dir="$out/probe-registered-cases"; rm -rf -- "$h"
note done
