set -u
K=autobyteus-application-devkit; F=$K/src/development/development-process-lifetime.ts
git checkout -q -- $K/src
one() { # id old new
  echo; echo "=== $1"
  python3 /tmp/api101r8/probes/mutate.py $F "$2" "$3" || return
  echo "   diff: $(git diff -U0 -- $F | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-240)"
  pnpm -C $K build > /dev/null 2>&1 || { echo "   BUILD FAILED"; git checkout -q -- $K/src; return; }
  node /tmp/api101r8/probes/probe-wait-driver.mjs $PWD | grep '"scenario":"never","signal":"SIGINT"'
  git checkout -q -- $K/src
}
one "W1 (class identity split in the development file) seen by the probe" "import { closeWithinTimeout, ProcessShutdownTimeoutError } from '../engine/close-within-timeout.js';" "import { closeWithinTimeout } from '../engine/close-within-timeout.js';
class ProcessShutdownTimeoutError extends Error {}"
one "W4 (exit 0 instead of 1) seen by the probe" "process.exit(1);" "process.exit(0);"
pnpm -C $K build > /dev/null 2>&1; echo; echo "restored: tracked changes $(git status --porcelain --untracked-files=no | wc -l); control:"
node /tmp/api101r8/probes/probe-wait-driver.mjs $PWD | grep '"scenario":"never","signal":"SIGINT"'
