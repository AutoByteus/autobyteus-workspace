# IMP-13 script (common.sh then recheck.sh)
#!/bin/bash
# Shared header for the round-3 evidence runs.
WT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install
cd "$WT"
hdr() {
  echo "# $(date -u +%FT%TZ) macOS $(sw_vers -productVersion) $(uname -m) Node $(node -v) load $(uptime | sed 's/.*load averages: //')"
  echo "# commit $(git rev-parse HEAD); uncommitted source: $(git status --porcelain -- autobyteus-server-ts autobyteus-web scripts test-support | grep -v '/dist/' | tr '\n' ' ')"
}
files() { pnpm -s test-catalog:files remote-access node-access remote-collaboration others | awk -v L="$1" '/^## /{next} /^[^ ]/{cur=$1; next} cur==L && /^  /{print $1}' | sort -u; }
filesOthers() { pnpm -s test-catalog:files others | awk -v L="$1" '/^## /{next} /^[^ ]/{cur=$1; next} cur==L && /^  /{print $1}' | sort -u; }
quiet() { grep -vE "^\s*$|Update available|prisma|pris.ly|npm i|^[│┌└├]|─"; }
#!/bin/bash
. /private/tmp/i843c/script/common.sh
hdr
echo '$ nice -n 10 pnpm -C autobyteus-server-ts exec vitest run tests/unit/remote-access/network-interface-classifier.test.ts tests/unit/remote-access/node-network-service.test.ts --no-watch'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run tests/unit/remote-access/network-interface-classifier.test.ts tests/unit/remote-access/node-network-service.test.ts --no-watch 2>&1 | quiet | grep -E "✓|FAIL|Test Files|Tests "
echo "exit ${PIPESTATUS[0]}"
echo '$ pnpm -C autobyteus-server-ts typecheck'
pnpm -C autobyteus-server-ts typecheck 2>&1 | quiet | grep -E "^\[typecheck\]"; echo "exit ${PIPESTATUS[0]}"
echo '$ pnpm check:test-catalog'
pnpm check:test-catalog 2>&1 | grep -E "check:test-catalog:"; echo "exit ${PIPESTATUS[0]}"
