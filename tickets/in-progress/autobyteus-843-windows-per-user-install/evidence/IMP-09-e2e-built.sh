# IMP-09 script (common.sh then e2e-built.sh)
#!/bin/bash
# Shared header for the change-6 evidence runs.
WT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install
cd "$WT"
hdr() {
  echo "# $(date -u +%FT%TZ) macOS $(sw_vers -productVersion) $(uname -m) Node $(node -v) load $(uptime | sed 's/.*load averages: //')"
  echo "# commit $(git rev-parse HEAD); uncommitted source: $(git status --porcelain -- autobyteus-server-ts autobyteus-web scripts test-support | grep -v '/dist/' | tr '\n' ' ')"
}
files() { # $1 layer; picked groups from the catalog
  pnpm -s test-catalog:files remote-access node-access remote-collaboration others \
    | awk -v L="$1" '/^## /{next} /^[^ ]/{cur=$1; next} cur==L && /^  /{print $1}' | sort -u
}
filesOthers() {
  pnpm -s test-catalog:files others | awk -v L="$1" '/^## /{next} /^[^ ]/{cur=$1; next} cur==L && /^  /{print $1}' | sort -u
}
#!/bin/bash
. /private/tmp/i843b/script/common.sh
hdr
echo '$ pnpm -C autobyteus-server-ts build (the e2e suites need the built server: TEST_SERVER_BUILD_REQUIRED)'
nice -n 10 pnpm -C autobyteus-server-ts build 2>&1 | tail -4 | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
E="tests/e2e/secret-management/node-access tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts tests/e2e/private-network/private-network-two-server.e2e.test.ts tests/e2e/credential-proxy/integrations-graphql.e2e.test.ts"
echo '$ nice -n 10 pnpm -C autobyteus-server-ts exec vitest run <the 11 files that needed the build> --no-watch --maxWorkers=1'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run $E --no-watch --maxWorkers=1 2>&1 | grep -E "^ (✓|❯|×|↓) |FAIL|Error: |Test Files|Tests " | sort | uniq -c | sort -rn | cut -c1-230 | head -40
echo "exit ${PIPESTATUS[0]}"
