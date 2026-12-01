#!/bin/bash
# Round 16 built-server E2E (API-PC-06) and the upgrade of released data (API-PC-07). env -i, fresh HOME per run.
set -u
R=/tmp/661-api/r16; C=$R/clone; L=$R/logs; S=$C/autobyteus-server-ts; mkdir -p $L
P="$PATH:/usr/sbin:/sbin"
H() { cd "$(mktemp -d)" && pwd -P; }
run() { name=$1; shift; echo "## $name $(date +%T)"; ( cd $S && env -i PATH="$P" HOME="$(H)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 "$@" ) > $L/$name.log 2>&1; x=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' $L/$name.log; echo "$name exit $x"; grep -E "Test Files  |Tests  |^ FAIL| × " $L/$name.log | head -8; }
V="$S/node_modules/.bin/vitest run --no-watch"
AGY="RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$S/tests/fixtures/agy-failure-cli.mjs"
# API-PC-07 first: the released base (v1.5.15-beta.4) writes the data; this build starts on it. Data roots kept for the ledger read.
mkdir -p $R/pc07
run pc07-upgrade env MESSAGE_SENDER_UPGRADE_BASE_APP=$R/base/autobyteus-server-ts/dist/app.js MESSAGE_SENDER_UPGRADE_KEEP=1 MESSAGE_SENDER_E2E_EVIDENCE_DIR=$R/pc07 $V tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts
grep -n 'data roots kept at' $L/pc07-upgrade.log | head -2
run pc06-pn-gated env $AGY $V tests/e2e/private-network/private-network-two-server.e2e.test.ts
run pc06-pairing-and-ported env $AGY RUN_USAGE_LIMIT_PEER_E2E=1 $V tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts tests/e2e/remote-collaboration/peer-host-refused.e2e.test.ts tests/e2e/remote-collaboration/list-running-agents-native-and-mcp.e2e.test.ts tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts
run pc06-remote-delegation env $AGY $V tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts
echo "## done $(date +%T)"
