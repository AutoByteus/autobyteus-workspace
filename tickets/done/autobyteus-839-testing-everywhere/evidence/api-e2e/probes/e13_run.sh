#!/bin/bash
# E-13: the upgrade test with everything its own header asks for (TESTING.md names only AUTOBYTEUS_SERVER_DIR).
S=/private/tmp/api839.6Qy2FV
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
E="$T/evidence/api-e2e/E-13-upgrade.txt"
cd "$S/work/lr" || exit 2
printf '{"OPENAI_API_KEY":"MADE-UP-VALUE"}\n' > "$S/tmp/codex-auth.json"
"$S/scripts/clean-env.sh" env RUN_LEAD_RADAR_E2E=1 "AUTOBYTEUS_SERVER_DIR=$S/work/ab/autobyteus-server-ts" \
  "AUTOBYTEUS_BASE_SERVER_DIR=$S/work/ab-base/autobyteus-server-ts" \
  "LEAD_RADAR_110_RELEASE_FILE=$S/work/lr110/release/lead-radar-1.1.0.tar.gz" \
  "LEAD_RADAR_E2E_CODEX_AUTH=$S/tmp/codex-auth.json" \
  npx vitest run tests/e2e/database/ --no-watch --reporter=verbose > "$S/logs/e13.log" 2>&1
code=$?
{
  echo "# E-13 upgrade from 1.1.0 — LR $(git rev-parse --short HEAD), release 1.2.2; node upgraded from AutoByteus c76435dee5 to 1471c10a08; LR 1.1.0 built from bbf2ced"
  echo "# env -i, temp HOME, made-up Codex key file — $(date -u '+%Y-%m-%d %H:%M:%S') UTC"
  echo "# command: RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<new> AUTOBYTEUS_BASE_SERVER_DIR=<base> LEAD_RADAR_110_RELEASE_FILE=<1.1.0> npx vitest run tests/e2e/database/ --no-watch"
  echo "exit $code; load $(uptime | sed 's/.*averages: //')"
  sed $'s/\x1b\\[[0-9;]*m//g' "$S/logs/e13.log" | grep -E '✓|✗|×|↓|Test Files|^ +Tests |Duration|Error|expected|Expected|Received|received|❯ tests' | cut -c1-600 | head -50
} > "$E"
cat "$E"
