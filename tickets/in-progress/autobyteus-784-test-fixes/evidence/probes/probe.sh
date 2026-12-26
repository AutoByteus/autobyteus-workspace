#!/bin/bash
# probe.sh <label> <file relative to autobyteus-web/tests/e2e> [args]: one browser probe in a clean environment, against the worktree in $WT
WT=${WT:-/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-test-fixes}; L=$1; F=$2; shift 2
OUT=/private/tmp/sd784/probes/$L; rm -rf "$OUT"; mkdir -p "$OUT"; H=$(cd "$(mktemp -d)" && pwd -P)
S=$(date +%s); cd $WT/autobyteus-web
env -i PATH="/Users/normy/.nvm/versions/node/v22.21.1/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin" HOME="$H" TMPDIR="$TMPDIR" COREPACK_HOME=/Users/normy/.cache/node/corepack NUXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_CHROME_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" perl -e 'alarm 3000; exec @ARGV' node tests/e2e/$F --output-dir "$OUT/out" --output-dir="$OUT/out2" "$@" > "$OUT/log.txt" 2>&1
echo "$L exit $? $(( $(date +%s)-S ))s" | tee -a /private/tmp/sd784/probes/summary.txt
