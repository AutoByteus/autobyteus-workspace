#!/bin/bash
# autobyteus-46 delivery round 2: rerun plan after the second base refresh (merge commit 33fbb3b016, origin/personal c91d5ce471).
# Incoming since the first merge (d05a365fff): 12 non-ticket files (autobyteus-703 server memory/episodic code and tests, a comment in
# api/graphql/types/project-tasks.ts, the autobyteus-45 0.1.1 documents). Serial; marker /tmp/a46-rerun2/done.
WT=/home/autobyteus/workspace/.codex/worktrees/applications-catalog
L=/tmp/a46-rerun2/logs
export PATH=/tmp/a46-bin:/usr/local/bin:/usr/bin:/bin
rm -f /tmp/a46-rerun2/done /tmp/a46-rerun2/summary.txt
cd "$WT" || exit 1
step() {
  local n="$1"; shift
  echo "### START $n $(date -u +%H:%M:%SZ)" >> /tmp/a46-rerun2/summary.txt
  echo "command: $*" > "$L/$n.log"; echo "commit: $(git rev-parse --short HEAD)" >> "$L/$n.log"; echo "date: $(date -u +%FT%TZ)" >> "$L/$n.log"; echo "----" >> "$L/$n.log"
  bash -c "$*" >> "$L/$n.log" 2>&1
  local rc=$?
  echo "exit=$rc" >> "$L/$n.log"
  echo "### END   $n exit=$rc $(date -u +%H:%M:%SZ)" >> /tmp/a46-rerun2/summary.txt
}
CLEAN="env -i PATH=$PATH HOME=/tmp/a46-rerun2/home TMPDIR=/tmp/a46-rerun2/tmp"
step 21-typecheck-server "pnpm -C autobyteus-server-ts typecheck"
step 22-typecheck-web "pnpm -C autobyteus-web typecheck"
step 23-codegen-check "pnpm -C autobyteus-web codegen:check"
step 24-server-build "pnpm -C autobyteus-server-ts build"
step 25-e2e-listing "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing.e2e.test.ts --no-watch"
step 26-e2e-lifecycle "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing-lifecycle.e2e.test.ts --no-watch"
step 27-e2e-extensions-catalog "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions/extension-signed-catalog.e2e.test.ts --no-watch"
step 28-e2e-incoming-episodic "$CLEAN pnpm -C autobyteus-server-ts exec vitest run tests/e2e/memory/episodic-catalog.e2e.test.ts --no-watch"
touch /tmp/a46-rerun2/done
