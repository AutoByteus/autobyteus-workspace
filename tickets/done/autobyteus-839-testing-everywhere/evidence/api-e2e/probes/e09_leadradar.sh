#!/bin/bash
# E-09: Lead Radar's real-node suites by group folder, with the environment TESTING.md "What Runs" names and no more.
# usage: e09_leadradar.sh <group> [web] ; "web" adds AUTOBYTEUS_WEB_DIR (the guide names it for `page`).
S=/private/tmp/api839.6Qy2FV
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
E="$T/evidence/api-e2e"
group="$1"
extra=(RUN_LEAD_RADAR_E2E=1 "AUTOBYTEUS_SERVER_DIR=$S/work/ab/autobyteus-server-ts" "LEAD_RADAR_E2E_CODEX_AUTH=$S/tmp/codex-auth.json"
  COREPACK_HOME=/Users/normy/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 npm_config_store_dir=/Users/normy/Library/pnpm/store)
[ "$2" = web ] && extra+=("AUTOBYTEUS_WEB_DIR=$S/work/ab/autobyteus-web")
# A made-up Codex key: the suites need a Codex login file for the node's readiness check; no Codex run is made.
printf '{"OPENAI_API_KEY":"MADE-UP-VALUE"}\n' > "$S/tmp/codex-auth.json"
cd "$S/work/lr" || exit 2
log="$S/logs/e09-$group.log"
"$S/scripts/progress-row.sh" "$T/api-e2e-test-progress.md" E-09 Checkpoint "" "tests/e2e/$group/ running; log $log"
start=$(date +%s)
"$S/scripts/clean-env.sh" env "${extra[@]}" npx vitest run "tests/e2e/$group/" --no-watch --reporter=verbose > "$log" 2>&1
code=$?
{
  echo
  echo "## tests/e2e/$group/ — RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<built server>${2:+ AUTOBYTEUS_WEB_DIR=<web>} npx vitest run tests/e2e/$group/ --no-watch"
  echo "exit $code after $(($(date +%s) - start))s; load $(uptime | sed 's/.*averages: //')"
  sed $'s/\x1b\\[[0-9;]*m//g' "$log" | grep -E '^ *(✓|✗|×|↓) |Test Files|^ +Tests |Duration|FAIL|Error:|AssertionError|Set AUTOBYTEUS|Build the server' | cut -c1-260 | head -80
} >> "$E/E-09-real-node.txt"
tail -14 "$E/E-09-real-node.txt"
