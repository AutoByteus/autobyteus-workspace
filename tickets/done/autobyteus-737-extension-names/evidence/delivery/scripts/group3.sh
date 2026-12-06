#!/bin/bash
set -uo pipefail
. <scratch>/env.sh
S=$W/autobyteus-server-ts
EXT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extensions
PROBE_SRC=$W/tickets/in-progress/autobyteus-737-extension-names/evidence/api-e2e/round-2/probes/zz-api737-released-shape.probe.e2e.test.ts
PROBE=$S/tests/e2e/private-network/zz-api737-released-shape.probe.e2e.test.ts
V=node_modules/.bin/vitest
run g3-build $S E pnpm build
run g3-integration-prepare $S E pnpm test:integration:prepare
run g3-units $S E $V run --no-watch --maxWorkers=2 tests/app-data-migrations tests/unit/app-data-migrations tests/unit/private-network tests/unit/extensions tests/unit/remote-collaboration tests/unit/node-access tests/unit/api tests/release
run g3-two-server $S E env RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$S/tests/fixtures/agy-failure-cli.mjs $V run --no-watch --maxWorkers=1 tests/e2e/private-network/private-network-two-server.e2e.test.ts
run g3-node-access-model $S E $V run --no-watch --maxWorkers=1 tests/e2e/node-access/node-access-model.e2e.test.ts
run g3-provider-relay-peer $S E $V run --no-watch --maxWorkers=1 tests/integration/credential-proxy/provider-relay-peer.integration.test.ts
run g4-restart-resume $S E env RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$S/tests/fixtures/agy-failure-cli.mjs $V run --no-watch --maxWorkers=1 tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts
mkdir -p <scratch>/probe-evidence
cp "$PROBE_SRC" "$PROBE"
run g3-released-shape $S E env API737_EXT_REPO=$EXT API737_EVIDENCE=<scratch>/probe-evidence $V run --no-watch --maxWorkers=1 tests/e2e/private-network/zz-api737-released-shape.probe.e2e.test.ts
rm -f "$PROBE"
echo group3 done
