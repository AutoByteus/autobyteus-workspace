#!/bin/bash
# autobyteus-661: after the merge of origin/personal (c28efc3e4e), rerun API/E2E's affected executable coverage.
set -u
M=/tmp/661-api/merge; C=$M/clone
cd $M && rm -rf clone && git clone -q --no-local /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network clone || exit 1
cd $C && git checkout -q c28efc3e4e && git log --oneline -1
echo "## setup"; (pnpm install --frozen-lockfile && cd autobyteus-server-ts && pnpm prepare:source && pnpm build && pnpm test:integration:prepare) > $M/setup.log 2>&1; echo "setup exit $?"
H() { cd "$(mktemp -d)" && pwd -P; }
CLI=$C/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs
run() { name=$1; shift; echo "## $name"; ( cd $C && env -i PATH="$PATH" HOME="$(H)" TMPDIR="$TMPDIR" "$@" ) > $M/$name.log 2>&1; echo "$name exit $?"; sed -i '' 's/\x1b\[[0-9;]*m//g' $M/$name.log; grep -E "Tests  |Test Files  " $M/$name.log; }
V="pnpm -C autobyteus-server-ts exec vitest run --no-watch"
run pn-gated RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$CLI $V tests/e2e/private-network/private-network-two-server.e2e.test.ts
run pn-ungated $V tests/e2e/private-network/private-network-two-server.e2e.test.ts
run prq $V tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts
run remote-delegation RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$CLI $V tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts
run ulp RUN_USAGE_LIMIT_PEER_E2E=1 $V tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts
