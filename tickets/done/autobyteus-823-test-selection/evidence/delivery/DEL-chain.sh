#!/bin/bash
# DR-001 checks on the integrated state (ticket branch + origin/personal fba99dbaf6)
W=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection
L=/tmp/del823/logs
cd "$W" || exit 1
step() {
  name=$1; shift
  log="$L/$name.log"
  { echo "# $name"; echo "# command: $*"; echo "# commit: $(git rev-parse HEAD)"; date -u +%Y-%m-%dT%H:%M:%SZ; uptime; echo; } > "$log"
  "$@" >> "$log" 2>&1
  code=$?
  echo "exit $code" >> "$log"
  echo "$name exit $code $(uptime | sed 's/.*load averages:/load/')" >> "$L/summary.txt"
}
: > "$L/summary.txt"
step DEL-01-test-catalog pnpm check:test-catalog
step DEL-02-licensing python3 scripts/check_licensing.py
step DEL-03-hygiene python3 scripts/check_repository_artifact_hygiene.py
step DEL-04-module-cycles pnpm check:module-cycles
step DEL-05-server-typecheck pnpm -C autobyteus-server-ts typecheck
step DEL-06-web-typecheck pnpm -C autobyteus-web typecheck
T=$(cd /tmp/del823/tmp && pwd -P)
step DEL-07-work-journal-tests env -i PATH="$PATH" HOME=/tmp/del823/home TMPDIR="$T" LANG=en_US.UTF-8 COREPACK_HOME="$HOME/.cache/node/corepack" pnpm -C autobyteus-server-ts exec vitest run tests/agent-work-journal tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts tests/e2e/memory/memory/memory-search-graphql.e2e.test.ts --no-watch --maxWorkers=2
step DEL-08-web-package-script-paths python3 -I tickets/in-progress/autobyteus-823-test-selection/probes/script_paths.py .
echo done > "$L/done"
