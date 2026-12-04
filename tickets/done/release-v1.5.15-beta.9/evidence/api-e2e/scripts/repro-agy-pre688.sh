#!/bin/bash
set -uo pipefail
# Reproduce the release smoke's antigravity step from a fresh start: the whole agy-linked-skills-transport file in the
# step's own environment (release_smoke.py step_environment: PATH, TMPDIR, a scratch HOME, the scripted AGY gate).
C=/tmp/730-api/pre688/autobyteus-server-ts; L=/tmp/730-api/logs/$1.log; shift
cd "$C"
echo "start $(date +%T) commit $(git -C .. rev-parse --short HEAD) load: $(uptime | sed 's/.*averages: //')" > "$L"
env -i PATH="$PATH" TMPDIR="$(cd "$TMPDIR" && pwd -P)/" HOME="$(cd "$(mktemp -d)" && pwd -P)" \
  RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND="$C/tests/fixtures/agy-failure-cli.mjs" "$@" \
  node_modules/.bin/vitest run --no-watch --maxWorkers=1 tests/e2e/runtime/agy-linked-skills-transport.e2e.test.ts >> "$L" 2>&1
echo "exit $? end $(date +%T)" >> "$L"
sed -i '' 's/\x1b\[[0-9;]*m//g' "$L"
grep -a -E '^ *(✓|×)|Tests  |^exit|Error: Timed out|AssertionError' "$L" | cut -c1-220 | head -30
