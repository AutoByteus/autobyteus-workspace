#!/bin/bash
# Round 16 repository checks (API-PC-03/04/05). Every run under env -i with an allowlist; fresh HOME per run.
set -u
R=/tmp/661-api/r16; C=$R/clone; L=$R/logs; mkdir -p $L
P="$PATH:/usr/sbin:/sbin"
H() { cd "$(mktemp -d)" && pwd -P; }
run() { name=$1; dir=$2; shift 2; echo "## $name $(date +%T)"; ( cd $dir && env -i PATH="$P" HOME="$(H)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 "$@" ) > $L/$name.log 2>&1; x=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' $L/$name.log; echo "$name exit $x"; grep -E "Test Files  |Tests  |current|FAIL" $L/$name.log | head -8; }
SV="$C/autobyteus-server-ts/node_modules/.bin/vitest run --no-watch"
WV="$C/autobyteus-web/node_modules/.bin/vitest run --no-watch"
run web-prepare $C/autobyteus-web pnpm exec nuxi prepare
run pc03-server $C/autobyteus-server-ts $SV tests/unit/remote-collaboration tests/unit/private-network tests/unit/node-access tests/integration/private-network tests/unit/app-data-migrations tests/app-data-migrations tests/architecture
run pc04-web $C/autobyteus-web $WV services/nodeCollaboration utils components/settings/nodes stores/__tests__/privateNetworkNodesStore.spec.ts scripts/__tests__/mobileBuildChecks.spec.ts demo/__tests__
run pc04-codegen $C/autobyteus-web node ./scripts/codegen-local.mjs --check
run pc05-one-click $C/autobyteus-web env RUN_PRIVATE_NETWORK_E2E=1 $WV tests/integration/private-network-one-click-pair.integration.test.ts
# Mutation: the connector from before PC-F2 (7e06a756f2^) → the E2E must fail; then restore.
F=autobyteus-web/services/nodeCollaboration/nodeCollaborationConnector.ts
( cd $C && git show 7e06a756f2^:$F > $F )
run pc05-mutation-old-connector $C/autobyteus-web env RUN_PRIVATE_NETWORK_E2E=1 $WV tests/integration/private-network-one-click-pair.integration.test.ts
( cd $C && git checkout -q -- $F && git status --short -- $F && echo "connector restored: $(git diff --quiet -- $F && echo clean)" )
echo "## done $(date +%T)"
