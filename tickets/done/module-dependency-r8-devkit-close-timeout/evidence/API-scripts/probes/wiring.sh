set -u
K=autobyteus-application-devkit
git checkout -q -- $K/src
run() {
  pnpm -C $K build > $TMPDIR/wb.out 2>&1; local b=$?
  if [ $b -ne 0 ]; then echo "   BUILD FAILED ($b): $(grep -m2 -E 'error TS' $TMPDIR/wb.out | cut -c1-200)"; return; fi
  ( cd $K && node --import ./tests/helpers/raised-minimum.mjs --test --test-timeout=120000 tests/autobyteus-engine.test.mjs tests/autobyteus-cli-engine.test.mjs 2>&1 ) > $TMPDIR/wt.out
  echo "   result: $(grep -E '^# (tests|pass|fail|skipped)' $TMPDIR/wt.out | tr '\n' ' ')"
  grep -E "^not ok" $TMPDIR/wt.out | sed -E 's/^not ok [0-9]+ - /   KILLED BY: /' | cut -c1-190
  if ! grep -q "^not ok" $TMPDIR/wt.out && grep -q "^# fail 0" $TMPDIR/wt.out; then echo "   NO CASE FAILED (the mutation is not caught by these two files)"; fi
}
mut() { # id desc file old new
  echo; echo "=== $1: $2"
  python3 /tmp/api101r8/probes/mutate.py "$3" "$4" "$5" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $3 | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-260)"
  run
  git checkout -q -- $K/src; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
echo "=== control (unmutated)"; run
mut W1 "development file gets its own copy of the error class (class identity split: instanceof is false for the real error)" $K/src/development/development-process-lifetime.ts "import { closeWithinTimeout, ProcessShutdownTimeoutError } from '../engine/close-within-timeout.js';" "import { closeWithinTimeout } from '../engine/close-within-timeout.js';
class ProcessShutdownTimeoutError extends Error {}"
mut W2 "controller imports the module from the old development folder (stale importer)" $K/src/engine/autobyteus-engine-controller.ts "} from './close-within-timeout.js';" "} from '../development/close-within-timeout.js';"
mut W3 "controller's instanceof inverted (force-stop path)" $K/src/engine/autobyteus-engine-controller.ts "if (!(error instanceof ProcessShutdownTimeoutError)) {" "if (error instanceof ProcessShutdownTimeoutError) {"
mut W4 "development timeout branch exits 0 instead of 1" $K/src/development/development-process-lifetime.ts "process.exit(1);" "process.exit(0);"
echo; echo "=== restore + control"; git checkout -q -- $K/src; run
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
