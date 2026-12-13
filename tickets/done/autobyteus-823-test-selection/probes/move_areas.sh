#!/bin/bash
# Design step 5 of autobyteus-823: the test moves, one commit per area. Each area runs the move tool (git mv, rewrites,
# verification, text references, report), then its logged hand edits (manual_edits.sh), stages the tracked changes and
# commits. Stops at the first run whose verification fails.
# usage: probes/move_areas.sh <repo>
set -euo pipefail
repo=$(cd "$1" && pwd)
here=$(cd "$(dirname "$0")" && pwd)
out="$here/../evidence/IMP-06-moves"
mkdir -p "$out"
W=autobyteus-web
S=autobyteus-server-ts/tests

area() {
  local run=$1 prefixes=$2 subject=$3
  node "$here/apply_moves.mjs" "$repo" --run "$run" --area "$prefixes" --out "$out"
  bash "$here/manual_edits.sh" "$repo" "$run"
  git -C "$repo" add -u
  local report
  report=$(sed -n 2,5p "$out/$run-report.txt")
  printf '%s\n\nautobyteus-823 design step 5, move run %s (areas %s).\nMove tool report:\n%s\nHand edits: tickets/in-progress/autobyteus-823-test-selection/evidence/IMP-06-moves/%s-manual-log.tsv\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n' \
    "$subject" "$run" "$prefixes" "$report" "$run" | git -C "$repo" commit -q -F -
  git -C "$repo" log --oneline -1
}

area r01-server-unit "$S/unit/,$S/architecture/,$S/agent-work-journal/" \
  "test(server): move unit, architecture and journal tests into their catalog groups' folders"
area r02-server-integration "$S/integration/" \
  "test(server): move integration tests into their catalog groups' folders"
area r03-server-e2e "$S/e2e/" \
  "test(server): move E2E tests into their catalog groups' folders"
area r04-web-state "$W/stores/,$W/composables/,$W/utils/,$W/services/,$W/types/" \
  "test(web): move store, composable, utility, service and type tests into their catalog groups' folders"
area r05-web-components "$W/components/,$W/pages/,$W/demo/" \
  "test(web): move component, page and demo tests into their catalog groups' folders"
area r06-web-tests "$W/tests/,$W/scripts/" \
  "test(web): move tests/, browser probes, phone cases and build-script tests into their catalog groups' folders"
area r07-electron-packages "$W/electron/,autobyteus-ts/" \
  "test: move Electron and autobyteus-ts tests into their catalog groups' folders"
