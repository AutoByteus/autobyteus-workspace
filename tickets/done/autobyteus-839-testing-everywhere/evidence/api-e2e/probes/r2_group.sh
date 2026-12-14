#!/bin/bash
# E-14 recheck: one picked group's real-node suites with the command in Lead Radar TESTING.md "What Runs", as written,
# with the table's inputs for that group. Only extra: reporters (verbose + JSON) to keep the evidence.
# usage: r2_group.sh <scratch folder> <group>   group = real-node | deletion | page | database
S="$1"; group="$2"
C="$S/scripts/clean-env.sh"
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
P="$T/api-e2e-test-progress.md"
OUT="$T/evidence/api-e2e/E-14-r2-what-runs.txt"
inputs=()
case "$group" in
  page)     inputs=("AUTOBYTEUS_WEB_DIR=$S/work/ab/autobyteus-web"); shown=' AUTOBYTEUS_WEB_DIR=<web folder, phone bundle built>' ;;
  database) inputs=("AUTOBYTEUS_BASE_SERVER_DIR=$S/work/ab-base/autobyteus-server-ts" "LEAD_RADAR_110_RELEASE_FILE=$S/work/lr110/release/lead-radar-1.1.0.tar.gz")
            shown=' AUTOBYTEUS_BASE_SERVER_DIR=<base server> LEAD_RADAR_110_RELEASE_FILE=<1.1.0 release>' ;;
  real-node|deletion) shown='' ;;
  *) echo "unknown group $group"; exit 2 ;;
esac
# Shared inputs (TESTING.md "Gated suites"): the release file is release/ from `npm run package:release`; the Codex login
# is a made-up file (no Codex call is made), named because HOME is a temporary folder.
printf '{"OPENAI_API_KEY":"MADE-UP-VALUE"}\n' > "$S/tmp/codex-auth.json"
cd "$S/work/lr" || exit 2
log="$S/logs/r2-$group.log"; json="$S/logs/r2-$group.json"; samples="$S/logs/r2-$group.nodes"
: > "$samples"
( i=0; while :; do
    i=$((i+1)); now=$(date +%s)
    ps -axo pid=,command= | grep -- "--data-dir $S/tmp/" | grep 'dist/app.js' | awk -v i="$i" -v t="$now" '{print i, t, $1}' >> "$samples"
    echo "$i $now -" >> "$samples"
    sleep 0.5
  done ) &
sampler=$!
"$S/scripts/progress-row.sh" "$P" E-14 Checkpoint "" "tests/e2e/$group/ running; log $log"
start=$(date +%s)
"$C" env RUN_LEAD_RADAR_E2E=1 "AUTOBYTEUS_SERVER_DIR=$S/work/ab/autobyteus-server-ts" ${inputs[@]+"${inputs[@]}"} \
  "LEAD_RADAR_E2E_CODEX_AUTH=$S/tmp/codex-auth.json" \
  COREPACK_HOME=/Users/normy/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 npm_config_store_dir=/Users/normy/Library/pnpm/store \
  npx vitest run "tests/e2e/$group/" --no-watch --no-file-parallelism \
  --reporter=verbose --reporter=json "--outputFile.json=$json" > "$log" 2>&1
code=$?
took=$(($(date +%s) - start))
kill $sampler; wait $sampler 2>/dev/null
{
  echo
  echo "## tests/e2e/$group/"
  echo "command: RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<built server>$shown npx vitest run tests/e2e/$group/ --no-watch --no-file-parallelism"
  echo "exit $code after ${took}s; user id $(id -u); load $(uptime | sed 's/.*averages: //')"
  sed $'s/\x1b\\[[0-9;]*m//g' "$log" | grep -E '^ *(✓|✗|×|↓) |Test Files|^ +Tests |Duration|FAIL|Error:|AssertionError|Set AUTOBYTEUS|Build the server|skipp' | cut -c1-220 | head -60
  node "$S/scripts/r2_summary.mjs" "$json" "$samples"
} >> "$OUT" 2>&1
sed -n "/^## tests\/e2e\/$group\//,\$p" "$OUT" | grep -E '^exit |Test Files|^ +Tests |^(FILE|SKIPPED|NODE|MAX|VERDICT)'
