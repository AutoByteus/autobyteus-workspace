set -u
# API-09 (test half): runs in the runtime-less /usr/bin view
BASE=e6a31694c938ad2eb11b6416fc85313342c0f71c
HEADSHA=$(git rev-parse HEAD)
T=tests/unit/runtime-management/agent-runtime-installs
FX=autobyteus-server-ts/$T/node-installs-fixtures.ts
trap 'git checkout -q -- autobyteus-server-ts; echo "restored; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
echo "=== the view (this namespace only)"
echo "entries in /usr/bin: view $(ls /usr/bin | wc -l); the machine's original (bind-mounted): $(ls $VIEW_ORIG | wc -l); names only in the original: $(comm -13 <(ls /usr/bin | LC_ALL=C sort) <(ls $VIEW_ORIG | LC_ALL=C sort) | tr '\n' ' ')"
for c in codex claude grok dsh; do for d in /usr/bin /bin; do if [ -e $d/$c ]; then echo "STILL PRESENT $d/$c"; else echo "absent  $d/$c"; fi; done; done
echo "the old harness PATH finds none of the five: $(for c in codex claude grok dsh agy; do for d in /usr/bin /bin; do [ -f $d/$c ] && [ -x $d/$c ] && echo -n "$c@$d "; done; done)<end>"
echo "(agy lives in /usr/local/bin on this machine, never on the harness PATH)"
echo "node still works through the view: $(node -v); sh: $(/bin/sh -c 'echo ok')"
v() { pnpm -C autobyteus-server-ts exec vitest run "$@" --no-watch --reporter=verbose 2>&1 | grep -a -E "Test Files|Tests " | sed -E 's/^\s+//'; }
echo; echo "=== A: the target file AT HEAD (harness with its empty stand-in folder) in the runtime-less view"; echo "harness line: $(grep -n 'startPath' $FX | sed -E 's/^\s+//')"; v $T/agent-runtime-node-installs.test.ts
echo; echo "=== B: the target file with the BASE's fixtures ([imageBin, /usr/bin, /bin]) in the same view"
git show $BASE:$FX > $FX; echo "harness line: $(grep -n 'startPath' $FX | sed -E 's/^\s+//')"; v $T/agent-runtime-node-installs.test.ts
git checkout -q -- autobyteus-server-ts; echo "restored; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo; echo "=== C: the three files AT HEAD in the view (policy test too)"; v $T/agent-runtime-node-installs.test.ts $T/node-installs-files.test.ts $T/agent-runtime-node-policy.test.ts
echo; echo "=== D: child processes the policy test starts in the view (preload recorder)"
rm -f $TMPDIR/spawn-view.jsonl
NODE_OPTIONS="--require /tmp/api108r13/probes/spawn-rec.cjs" NODE_SPAWN_LOG=$TMPDIR/spawn-view.jsonl pnpm -C autobyteus-server-ts exec vitest run $T/agent-runtime-node-policy.test.ts --no-watch --reporter=verbose 2>&1 | grep -a -E "Test Files|Tests " | sed -E 's/^\s+//'
if [ -s $TMPDIR/spawn-view.jsonl ]; then python3 -I /tmp/api108r13/probes/spawn-classify.py $TMPDIR/spawn-view.jsonl $TMPDIR; else echo "    no child process recorded"; fi
