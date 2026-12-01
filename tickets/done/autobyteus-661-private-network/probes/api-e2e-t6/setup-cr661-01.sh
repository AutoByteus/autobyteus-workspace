#!/bin/bash
# CR-661-01 rerun (8faf971b83): server build + packaged app, then the test network, the T-6 stack (B joined) and D1 joined.
set -u
D=/tmp/661-api/t6d
G="HTTPS_PROXY=http://127.0.0.1:9 HTTP_PROXY=http://127.0.0.1:9 https_proxy=http://127.0.0.1:9 http_proxy=http://127.0.0.1:9 NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost"
cd $D/clone && git log --oneline -1
echo "## server build $(date +%T)"; (pnpm install --frozen-lockfile && cd autobyteus-server-ts && pnpm prepare:source && pnpm build) > $D/f/server-build.log 2>&1; echo "server build exit $?"
echo "## packaged app $(date +%T)"; rm -rf /private/tmp/661-api/t6d/d1 /private/tmp/661-api/t6d/an; mkdir -p /private/tmp/661-api/t6d/d1
AUTOBYTEUS_UPDATER_REPOSITORY=AutoByteus/autobyteus-workspace pnpm --silent isolated-app start --from-worktree --build --data-root /private/tmp/661-api/t6d/d1 > $D/d1-start1.json 2> $D/f/app-build.log; echo "app exit $?"
echo "## network $(date +%T)"; rm -f $D/tn/stop $D/tn/admin-url $D/tn/control-url $D/s/stop $D/s/stack.json
(cd $D && env $G ABN_E2E_SERVE=$D/tn ABN_E2E_ONLINE=1 ABN_E2E_SAMEUSER=1 ./e2enet.test -test.run TestServeNetwork -test.timeout 0 -test.v > $D/f/tn.log 2>&1 &)
for i in $(seq 1 60); do [ -f $D/tn/admin-url ] && break; sleep 1; done; echo "admin $(cat $D/tn/admin-url)"
echo "## stack $(date +%T)"
(cd $D/clone/autobyteus-server-ts && env $G T6_STACK_DIR=$D/s ABN_NET_DIR=$D/tn ABN_BIN=$D/autobyteus-network pnpm exec vitest run tests/e2e/private-network/t6-stack.probe.e2e.test.ts --no-watch > $D/stack.log 2>&1 &)
bash $D/d1-up.sh
echo "## done $(date +%T)"
