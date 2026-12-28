#!/bin/bash
# usage: 987extra.sh <worktree> <out> <projects|collaboration> <run-history|run-settings> <orgs-e2e unused>
wt="$1"; out="$2"; mkdir -p "$out"; cd "$wt" || exit 2; sum="$out/summary.txt"; : > "$sum"
note() { echo "$*" | tee -a "$sum"; }; tmp() { cd "$(mktemp -d)" && pwd -P; }
find1() { git ls-files | grep "/$1\$"; }
step() { local n="$1" h="$2" s c; shift 2; s=$(date +%s)
 env -i PATH="$PATH" HOME="$h" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright" "$@" > "$out/$n.log" 2>&1; c=$?
 note "$n: exit $c; $(( $(date +%s) - s ))s"; }
note "# commit $(git rev-parse --short=10 HEAD) $(date -u +%FT%TZ)"
for b in message-references-every-view stopped-run-model-config-graphql; do f=$(find1 $b.e2e.test.ts); h=$(tmp)
 step e2e-$b "$h" pnpm -C autobyteus-server-ts exec vitest run "${f#autobyteus-server-ts/}" --no-watch --reporter=default --reporter=json --outputFile.json="$out/e2e-$b.json"; rm -rf -- "$h"; done
for b in person-avatar-probe unlisted-open-run-probe; do f=$(find1 $b.mjs); h=$(tmp)
 step probe-$b "$h" pnpm -C autobyteus-web exec node "${f#autobyteus-web/}" --output-dir="$out/$b"; rm -rf -- "$h"; done
h=$(tmp); step probe-AFS "$h" pnpm -C autobyteus-web exec node tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases AFS-001,AFS-002,AFS-003,AFS-729 --output-dir="$out/AFS"; rm -rf -- "$h"
h=$(tmp); step probe-switch-settings "$h" pnpm -C autobyteus-web exec node tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=all --output-dir="$out/switch-settings"; rm -rf -- "$h"
note done
