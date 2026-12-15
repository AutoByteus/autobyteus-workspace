# IMP-06 script (common.sh then groups.sh); run as: env -i PATH=... HOME=<scratch> TMPDIR=<scratch> /bin/bash groups.sh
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
echo "# picks: remote-access, node-access, remote-collaboration, others (server layers of the three feature groups; every layer of others except the browser probe)"
S=$(files server-unit | sed 's#^autobyteus-server-ts/##'); 
echo "-- server-unit (remote-access, node-access, remote-collaboration, others): $(echo "$S" | wc -l | tr -d ' ') files"
echo '$ nice -n 10 pnpm -C autobyteus-server-ts exec vitest run <files> --no-watch --maxWorkers=2'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run $S --no-watch --maxWorkers=2 2>&1 | grep -vE "^\s*$|Update available|prisma|pris.ly|npm i|^[│┌└├]|─" | tail -25
echo "exit ${PIPESTATUS[0]}"
E=$(files server-e2e | sed 's#^autobyteus-server-ts/##')
echo "-- server-e2e (remote-access, node-access, remote-collaboration): $(echo "$E" | wc -l | tr -d ' ') files"
echo '$ nice -n 10 pnpm -C autobyteus-server-ts exec vitest run <files> --no-watch --maxWorkers=2   (this shell is already env -i)'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run $E --no-watch --maxWorkers=2 2>&1 | grep -vE "^\s*$|Update available|prisma|pris.ly|npm i|^[│┌└├]|─" | tail -25
echo "exit ${PIPESTATUS[0]}"
I=$(files server-integration | sed 's#^autobyteus-server-ts/##' | grep -E "private-network|others")
echo "-- server-integration (the two files that read the classifier's neighbours or the whole tree: $(echo "$I" | wc -l | tr -d ' ') files; the five credential-proxy files read nothing of change 6)"
echo '$ nice -n 10 pnpm -C autobyteus-server-ts exec vitest run <files> --no-watch'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run $I --no-watch 2>&1 | grep -vE "^\s*$|Update available|prisma|pris.ly|npm i|^[│┌└├]|─" | tail -15
echo "exit ${PIPESTATUS[0]}"
N=$(filesOthers scripts-node)
echo "-- others scripts-node"
echo '$ nice -n 10 node --test <files>'
nice -n 10 node --test $N 2>&1 | grep -E "^# (tests|pass|fail|cancelled|skipped)"
echo "exit ${PIPESTATUS[0]}"
echo "-- others package:autobyteus-ts"
echo '$ nice -n 10 pnpm -C autobyteus-ts exec vitest run tests/unit/others --no-watch'
nice -n 10 pnpm -C autobyteus-ts exec vitest run tests/unit/others --no-watch 2>&1 | grep -E "Test Files|Tests |FAIL"
echo "exit ${PIPESTATUS[0]}"
W=$(filesOthers web-nuxt | sed 's#^autobyteus-web/##')
echo "-- others web-nuxt"
echo '$ nice -n 10 pnpm -C autobyteus-web test:nuxt <files> --run --maxWorkers=2'
nice -n 10 pnpm -C autobyteus-web test:nuxt $W --run --maxWorkers=2 2>&1 | grep -E "Test Files|Tests |FAIL"
echo "exit ${PIPESTATUS[0]}"
echo "-- others harness (conversation-order, native-input-history)"
echo '$ nice -n 10 pnpm test:conversation-order ; pnpm test:native-input-history'
nice -n 10 pnpm -s test:conversation-order 2>&1 | grep -E "Test Files|Tests |FAIL"; echo "exit ${PIPESTATUS[0]}"
nice -n 10 pnpm -s test:native-input-history 2>&1 | grep -E "Test Files|Tests |FAIL"; echo "exit ${PIPESTATUS[0]}"
echo "-- not run: others web-probe (autobyteus-web/tests/e2e/others/native-video-node.mjs): a browser probe; it reads nothing the server change touches"
