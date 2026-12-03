#!/bin/bash
set -uo pipefail
# API-219-11: the GitHub credential proxy suite against a fake GitHub (made-up token), scripted AGY and Grok cells.
C=/tmp/219-api/base/autobyteus-server-ts; L=/tmp/219-api/logs/base-github-fake.log
cp /tmp/219-api/probe/github-proxy-fake-base.probe.e2e.test.ts "$C/tests/e2e/credential-proxy/zz-api219-github-fake.probe.e2e.test.ts"
cd "$C"
env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" LANG=en_US.UTF-8 \
  RUN_GITHUB_PROXY_E2E=1 RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND="$(cd "$C/tests/fixtures" && pwd -P)/agy-shell-env-probe-cli.mjs" RUN_GROK_SCRIPTED_E2E=1 \
  node_modules/.bin/vitest run --no-watch --maxWorkers=1 tests/e2e/credential-proxy/zz-api219-github-fake.probe.e2e.test.ts > "$L" 2>&1
echo "exit $? end $(date +%T)" >> "$L"
rm -f "$C/tests/e2e/credential-proxy/zz-api219-github-fake.probe.e2e.test.ts"
sed -i '' 's/\x1b\[[0-9;]*m//g' "$L"
grep -a -E 'API219-FAKE-GITHUB|Test Files  |Tests  |^ *(✓|×|↓)|AssertionError|Error:|^exit' "$L" | cut -c1-1500 | head -40
