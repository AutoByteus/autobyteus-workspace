#!/bin/bash
set -uo pipefail
C=/tmp/737-api/clone/autobyteus-server-ts; L=/tmp/737-api/logs
E() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$(cd "$TMPDIR" && pwd -P)/" LANG=en_US.UTF-8 "$@"; }
run() { local name=$1; shift; ( cd $C; "$@" ) > "$L/$name.log" 2>&1; local rc=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' "$L/$name.log"; echo "$name exit $rc $(grep -a -E '^ *(Test Files|Tests) ' "$L/$name.log" | tr -s ' ' | tr '\n' ' ')"; }
run r2-two-server E env RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$C/tests/fixtures/agy-failure-cli.mjs node_modules/.bin/vitest run --no-watch --maxWorkers=1 tests/e2e/private-network/private-network-two-server.e2e.test.ts
run r2-node-access-model E node_modules/.bin/vitest run --no-watch --maxWorkers=1 tests/e2e/node-access/node-access-model.e2e.test.ts
run r2-provider-relay-peer E node_modules/.bin/vitest run --no-watch --maxWorkers=1 tests/integration/credential-proxy/provider-relay-peer.integration.test.ts
