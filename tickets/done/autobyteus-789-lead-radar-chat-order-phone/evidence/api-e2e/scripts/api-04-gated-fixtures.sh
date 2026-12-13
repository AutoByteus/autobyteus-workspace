#!/bin/bash
# API-04: the three gated suites whose fixture apps declared frontend contract "6": red with the old fixture, green with "7".
A=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
cd "$A/autobyteus-server-ts"
H=$(mktemp -d /private/tmp/api789/home-api04-XXXX)
run() { # gate file
  env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$H" TMPDIR=/private/tmp/api789 USER="$USER" "$1=1" ./node_modules/.bin/vitest run "$2" --no-watch 2>&1 | sed $'s/\x1b\\[[0-9;]*m//g' | grep -E 'Test Files|Tests |FAIL|✓|×|Unsupported|frontendSdkContractVersion' | head -20
}
for pair in "RUN_BUSY_STOP_NOW_E2E tests/e2e/shutdown/busy-run-stop-now.e2e.test.ts tests/e2e/shutdown/busy-application-terminate-fixture.mjs" \
            "RUN_NATIVE_STANDALONE_SHUTDOWN_E2E tests/e2e/shutdown/native-standalone-host-shutdown.e2e.test.ts tests/e2e/shutdown/native-standalone-host-fixture.mjs" \
            "RUN_DEEPSEEK_HARNESS_STANDALONE_E2E tests/e2e/runtime/deepseek-harness-standalone-host.e2e.test.ts tests/e2e/runtime/fixtures/deepseek-harness-standalone-host-fixture.mjs"; do
  set -- $pair
  cp "$3" /private/tmp/api789/fixture.new
  cp "/private/tmp/api789/$(basename $3).orig" "$3"
  echo "=== $2 with the OLD fixture (contract 6) $(date +%T)"; run $1 $2
  cp /private/tmp/api789/fixture.new "$3"
  echo "=== $2 with the NEW fixture (contract 7) $(date +%T)"; run $1 $2
done
rm -rf "$H" /private/tmp/api789/fixture.new
git -C "$A" diff --stat -- autobyteus-server-ts/tests/e2e
