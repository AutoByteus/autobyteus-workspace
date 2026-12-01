#!/bin/bash
# Round 17 (CRR-046, 35f360dedb): server build, repository checks for the delta, then the two layout probes. env -i throughout.
set -u
R=/tmp/661-api/r16; C=$R/clone; L=$R/logs17; mkdir -p $L $R/r17
P="$PATH:/usr/sbin:/sbin"
H() { cd "$(mktemp -d)" && pwd -P; }
run() { name=$1; dir=$2; shift 2; echo "## $name $(date +%T)"; ( cd $dir && env -i PATH="$P" HOME="$(H)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@" ) > $L/$name.log 2>&1; x=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' $L/$name.log; echo "$name exit $x"; grep -E "Test Files  |Tests  |current|FAIL|\[probe\] MN-P|probe: |Result|result" $L/$name.log | head -12; }
run server-build $C/autobyteus-server-ts pnpm build
run web-prepare $C/autobyteus-web pnpm exec nuxi prepare
run server-delta $C/autobyteus-server-ts node_modules/.bin/vitest run --no-watch tests/unit/private-network tests/unit/app-data-migrations tests/app-data-migrations/peers-to-node-keys tests/architecture
run web-delta $C/autobyteus-web node_modules/.bin/vitest run --no-watch components/settings/nodes stores/__tests__/nodeRowStatus.spec.ts stores/__tests__/nodeListStore.spec.ts stores/__tests__/thisNodeAccessStore.spec.ts stores/__tests__/privateNetworkNodesStore.spec.ts localization
run web-guards $C/autobyteus-web bash -c 'for s in guard:localization-boundary audit:localization-literals guard:web-boundary; do echo "== $s"; pnpm -s $s || exit 1; done'
run mn $C env PLAYWRIGHT_CHROME_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs --output-dir=$R/r17/mn
run layout $C/autobyteus-web node tests/e2e/nodes-sections-layout-probe.mjs --output-dir=$R/r17/layout
( cd $C && git status --short | grep -v '^??' ; ls autobyteus-web/pages | grep -c api-e2e ) > $L/tree-after.log 2>&1; echo "tree after: $(cat $L/tree-after.log | tr '\n' ' ')"
echo "## done $(date +%T)"
