#!/usr/bin/env bash
# API-45: the verify job's wiring step ("Test the publish step with the real npm"), extracted verbatim from the workflow of a commit and run
# `bash -e` in a clean export of that commit (git archive: no build output, no node_modules), with the real network: its own `npm install`
# of npm@^11.5.1 into ${RUNNER_TEMP}/publish-job-npm runs for real, then the check runs a second time under it.
# The environment is scrubbed (env -i): PATH, HOME (a scratch folder), RUNNER_TEMP, LANG. The runner's npm is the machine's (10.9.9).
# args: <source worktree> <commit> <scratch root>
set -uo pipefail
SRC=$1 COMMIT=$2 ROOT=$3
rm -rf "$ROOT/tree" "$ROOT/runner-temp" "$ROOT/home"; mkdir -p "$ROOT/tree" "$ROOT/runner-temp" "$ROOT/home"
git -C "$SRC" archive "$COMMIT" | tar -x -C "$ROOT/tree"
cd "$ROOT/tree"
echo "commit $(git -C "$SRC" rev-parse "$COMMIT"); exported files: $(find . -type f | wc -l); node_modules or dist in the export: $(find . -maxdepth 3 \( -name node_modules -o -name dist \) | wc -l)"
python3 - "$ROOT" <<'PY'
import sys
sys.path.insert(0, "scripts/tests")
import test_application_sdk_release_workflow as t
open(sys.argv[1] + "/wiring-step.sh", "w").write(t.step_run("verify", t.WIRING_STEP))
PY
echo "--- the wiring step (verbatim):"; cat "$ROOT/wiring-step.sh"
echo "--- running it: bash -e, env -i PATH HOME RUNNER_TEMP LANG; machine npm $(npm --version); $(date -u +%H:%M:%S) UTC; load $(cut -d' ' -f1 /proc/loadavg)"
env -i PATH="$PATH" HOME="$ROOT/home" RUNNER_TEMP="$ROOT/runner-temp" LANG=C.UTF-8 bash -e "$ROOT/wiring-step.sh" 2>&1 | sed -E 's/ \(scripts[^)]*\)//; s#'"$ROOT"'#<scratch>#g'
echo "step exit ${PIPESTATUS[0]}"
echo "--- the installed npm: $("$ROOT/runner-temp/publish-job-npm/node_modules/.bin/npm" --version 2>&1) at <scratch>/runner-temp/publish-job-npm/node_modules/.bin/npm"
