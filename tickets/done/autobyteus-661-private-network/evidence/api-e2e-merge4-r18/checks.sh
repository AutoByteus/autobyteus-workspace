#!/bin/bash
# Round 18 checks, strictly one heavy run at a time; uptime logged before each; vitest --maxWorkers=2; env -i allowlist.
set -u
R=/tmp/661-api/r18; C=$R/clone; S=$C/autobyteus-server-ts; W=$C/autobyteus-web; L=$R/logs; mkdir -p $R/ev
P="$PATH:/usr/sbin:/sbin"
H() { cd "$(mktemp -d)" && pwd -P; }
run() { name=$1; dir=$2; shift 2; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; ( cd $dir && env -i PATH="$P" HOME="$(H)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@" ) > $L/$name.log 2>&1; x=$?; sed -i '' 's/\x1b\[[0-9;]*m//g' $L/$name.log; echo "$name exit $x"; grep -E "Test Files  |Tests  |^ FAIL|probe: |\] MSP-[0-9-]+ (Pass|Fail)|\[probe\] MN-[0-9PC]+ (Pass|Fail)|Passed|PASS|errors" $L/$name.log | head -14; }
AGY="RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$S/tests/fixtures/agy-failure-cli.mjs"
run m4-01-typecheck $W pnpm typecheck
run m4-01-guards $W bash -c 'for s in guard:localization-boundary audit:localization-literals guard:web-boundary; do echo "== $s"; pnpm -s $s || exit 1; done'
run m4-01-nodes-specs $W node_modules/.bin/vitest run --no-watch --maxWorkers=2 components/settings/nodes
run m4-02-nodes-probe $C node autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs --output-dir=$R/ev/nodes-probe
run m4-03-message-sender $S env $AGY node_modules/.bin/vitest run --no-watch --maxWorkers=2 tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts
run m4-04-rc35-family $S env $AGY node_modules/.bin/vitest run --no-watch --maxWorkers=2 tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts -t "RC-34 |RC-35 |RC-43 "
run m4-06-conversation-order $C pnpm test:conversation-order
run m4-05-phone $C node autobyteus-web/tests/e2e/mobile-shell-probe.mjs --output-dir=$R/ev/phone --cases=MSP-105,MSP-124,MSP-685-2,MSP-685-3,MSP-688-1
echo "## done $(date +%T)"
