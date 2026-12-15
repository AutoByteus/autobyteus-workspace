set -u
# API-08b: which child processes do the node-installs tests start? A preload (no repository file is edited) records every spawn of the vitest worker; the programs are split into the test's own temp root and anything else.
BASE=e6a31694c938ad2eb11b6416fc85313342c0f71c
HEADSHA=$(git rev-parse HEAD)
T=tests/unit/runtime-management/agent-runtime-installs
trap 'git checkout -q --detach '"$HEADSHA"'; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
rec() { # label file
  local log=$TMPDIR/spawn-$1.jsonl; rm -f $log
  NODE_OPTIONS="--require /tmp/api108r13/probes/spawn-rec.cjs" NODE_SPAWN_LOG=$log pnpm -C autobyteus-server-ts exec vitest run $2 --no-watch --reporter=verbose > $TMPDIR/spawn-$1.out 2>&1
  echo "--- $1: $2"; echo "    vitest: $(grep -a -E '^\s*(Test Files|Tests)\s' $TMPDIR/spawn-$1.out | sed -E 's/^\s+//' | tr '\n' ' ')"
  if [ -s $log ]; then python3 -I /tmp/api108r13/probes/spawn-classify.py $log $TMPDIR; else echo "    no spawn recorded (log empty or missing)"; fi
}
echo "=== TMPDIR (the test's temp root): $TMPDIR"
echo "=== the base harness, target file (the 14 failing cases start the machine's own runtimes?)"; git checkout -q --detach $BASE; echo "HEAD $(git rev-parse --short HEAD)"; rec base-target $T/agent-runtime-node-installs.test.ts
echo; echo "=== HEAD, target file"; git checkout -q --detach $HEADSHA; echo "HEAD $(git rev-parse --short HEAD)"; rec head-target $T/agent-runtime-node-installs.test.ts
echo; echo "=== HEAD, node-installs-files.test.ts"; rec head-files $T/node-installs-files.test.ts
echo; echo "=== HEAD, agent-runtime-node-policy.test.ts (sets PATH to /usr/bin:/bin and calls prepareAgentRuntimeNodeInstalls + reconcile)"; rec head-policy $T/agent-runtime-node-policy.test.ts
