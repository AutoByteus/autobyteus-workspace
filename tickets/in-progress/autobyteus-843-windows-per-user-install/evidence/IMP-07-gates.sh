# IMP-07 script (common.sh then gates.sh)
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
run() { echo "\$ $*"; "$@" 2>&1 | grep -vE "^\s*$|Update available|prisma|pris.ly|npm i|^[│┌└├]|─" | tail -${TAILN:-12}; echo "exit ${PIPESTATUS[0]}"; }
TAILN=14 run pnpm -C autobyteus-server-ts typecheck
TAILN=8 run pnpm -C autobyteus-web typecheck
run pnpm check:test-catalog
echo '$ pnpm check:module-cycles --ticket (result lines)'; pnpm check:module-cycles --ticket 2>&1 | grep -E "^(module-cycles|new reciprocal|removed|result|review)"; echo "exit ${PIPESTATUS[0]}"
run python3.11 scripts/check_licensing.py
run python3.11 scripts/check_repository_artifact_hygiene.py
