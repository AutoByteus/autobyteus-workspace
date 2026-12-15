# IMP-08 script (common.sh then rerun.sh)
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
echo "-- 1. tracked-imports alone (it timed out at 5 s under load in the layer run)"
echo '$ pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/tracked-imports.test.ts --no-watch'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/tracked-imports.test.ts --no-watch 2>&1 | grep -E "✓|FAIL|Test Files|Tests |timed out"
echo "exit ${PIPESTATUS[0]}"
echo "-- 2. server-e2e of the three groups, every file, per-file result"
E=$(files server-e2e | sed 's#^autobyteus-server-ts/##')
echo '$ nice -n 10 pnpm -C autobyteus-server-ts exec vitest run <24 files> --no-watch --maxWorkers=2 --reporter=default'
nice -n 10 pnpm -C autobyteus-server-ts exec vitest run $E --no-watch --maxWorkers=2 2>&1 | grep -E "^ (✓|❯|×|↓) |FAIL|Error: [A-Z_]+|Test Files|Tests |TEST_SERVER_BUILD_REQUIRED" | sort | uniq -c | sort -rn | cut -c1-230 | head -70
echo "exit ${PIPESTATUS[0]}"
echo "-- 3. the native-input-history harness alone, with its error"
echo '$ pnpm test:native-input-history'
nice -n 10 pnpm test:native-input-history 2>&1 | grep -vE "^\s*$" | tail -25 | cut -c1-230
echo "exit ${PIPESTATUS[0]}"
