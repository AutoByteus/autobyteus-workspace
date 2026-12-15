# IMP-11 script (common.sh then groups.sh)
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
echo "# picks: remote-access, node-access, remote-collaboration, others (server layers of the three feature groups; every layer of others except the browser probe)"
S=$(files server-unit | sed 's#^autobyteus-server-ts/##')
echo "-- server-unit: $(echo "$S" | wc -l | tr -d ' ') files"
echo '$ nice -n 10 pnpm -C autobyteus-server-ts exec vitest run <files> --no-watch --maxWorkers=2'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run $S --no-watch --maxWorkers=2 2>&1 | quiet | grep -E "FAIL|Error:|Test Files|Tests " | head -30
echo "exit ${PIPESTATUS[0]}"
echo '-- server build (the e2e suites need the built server: TEST_SERVER_BUILD_REQUIRED)'
echo '$ pnpm -C autobyteus-server-ts build'
nice -n 10 pnpm -C autobyteus-server-ts build 2>&1 | quiet | tail -3 | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
E=$(files server-e2e | sed 's#^autobyteus-server-ts/##')
echo "-- server-e2e: $(echo "$E" | wc -l | tr -d ' ') files"
echo '$ nice -n 10 pnpm -C autobyteus-server-ts exec vitest run <files> --no-watch --maxWorkers=1   (this shell is already env -i)'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run $E --no-watch --maxWorkers=1 2>&1 | quiet | grep -E "FAIL|Error:|Test Files|Tests " | head -30
echo "exit ${PIPESTATUS[0]}"
I=$(files server-integration | sed 's#^autobyteus-server-ts/##' | grep -E "private-network|others")
echo "-- server-integration (private-network and others: $(echo "$I" | wc -l | tr -d ' ') files; the five credential-proxy files read nothing of the change)"
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run $I --no-watch 2>&1 | quiet | grep -E "FAIL|Error:|Test Files|Tests " | head
echo "exit ${PIPESTATUS[0]}"
N=$(filesOthers scripts-node)
echo "-- others scripts-node"; echo '$ nice -n 10 node --test <files>'
nice -n 10 node --test $N 2>&1 | grep -E "^# (tests|pass|fail|cancelled|skipped)"; echo "exit ${PIPESTATUS[0]}"
echo "-- others package:autobyteus-ts"; echo '$ nice -n 10 pnpm -C autobyteus-ts exec vitest run tests/unit/others --no-watch'
nice -n 10 pnpm -C autobyteus-ts exec vitest run tests/unit/others --no-watch 2>&1 | grep -E "Test Files|Tests |FAIL"; echo "exit ${PIPESTATUS[0]}"
W=$(filesOthers web-nuxt | sed 's#^autobyteus-web/##')
echo "-- others web-nuxt"; echo '$ nice -n 10 pnpm -C autobyteus-web test:nuxt <files> --run --maxWorkers=2'
nice -n 10 pnpm -C autobyteus-web test:nuxt $W --run --maxWorkers=2 2>&1 | grep -E "Test Files|Tests |FAIL"; echo "exit ${PIPESTATUS[0]}"
echo "-- others harness conversation-order"; echo '$ pnpm test:conversation-order'
nice -n 10 pnpm -s test:conversation-order 2>&1 | grep -E "Test Files|Tests |FAIL"; echo "exit ${PIPESTATUS[0]}"
echo "-- others harness native-input-history (red on the base: FU-843-04)"; echo '$ pnpm test:native-input-history'
nice -n 10 pnpm -s test:native-input-history 2>&1 | grep -E "Test Files|Tests |FAIL|Failed to resolve import" | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
echo "-- not run: others web-probe (autobyteus-web/tests/e2e/others/native-video-node.mjs): a browser probe; it reads nothing the server change touches"
