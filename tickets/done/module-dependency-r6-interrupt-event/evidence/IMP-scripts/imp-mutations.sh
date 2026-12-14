#!/usr/bin/env bash
# AC-004 mutation proofs for Round 6 (autobyteus-99): five drifts of the interruption source event, one at a time.
# For each: change exactly one production spelling to another literal, run the tests that should notice it, record the
# failing output, revert with `git checkout -- <file>`, and assert the tracked tree is clean again.
#
# Needs (exported): D = scratch dir with `lib` (defines `iso`, the loopback-only private-namespace runner, and `run NAME cmd...`,
# which writes $D/NAME.log with a header and `# exit N`), W = the worktree. Run it on the committed product change.
# usage: D=/tmp/98r6-imp-XXXX W=<worktree> bash imp-mutations.sh
set -u
source "$D/lib"
cd "$W"
DRIFT='DriftedInterruptionSource'

mutate() { # mutate ID FILE OLD NEW EXPECT_REGEX -- vitest-package vitest-args...
  local id=$1 file=$2 old=$3 new=$4 expect=$5; shift 6
  local pkg=$1; shift
  git diff --quiet -- . ':!tickets' || { echo "tracked tree not clean before $id"; return 1; }
  OLD="$old" NEW="$new" FILE="$file" python3 - <<'PY'
import os
p, old, new = os.environ['FILE'], os.environ['OLD'], os.environ['NEW']
s = open(p).read()
assert s.count(old) == 1, (p, old, s.count(old))
open(p, 'w').write(s.replace(old, new))
PY
  git diff -U0 -- "$file" > "$D/IMP-10-$id.diff"
  run "IMP-10-$id" iso pnpm -C "$pkg" exec vitest run "$@" --no-watch
  local rc; rc=$(tail -1 "$D/IMP-10-$id.log" | sed 's/# exit //')
  git checkout -- "$file"
  if git diff --quiet -- . ':!tickets'; then echo "$id reverted: tracked tree clean"; else echo "$id NOT reverted"; return 1; fi
  { echo "# mutation diff:"; sed 's/^/#   /' "$D/IMP-10-$id.diff"; echo "# reverted: tracked tree clean (git diff --quiet)"; } >> "$D/IMP-10-$id.log"
  if [ "$rc" != 0 ] && grep -Eq "Tests +[0-9]+ failed" "$D/IMP-10-$id.log" && grep -Eq "$expect" "$D/IMP-10-$id.log"; then
    echo "$id KILLED (exit $rc; expected failure matched: $expect)"
  else
    echo "$id SURVIVED or wrong failure (exit $rc)"; return 1
  fi
}

S=autobyteus-server-ts
C=autobyteus-ts
SRV="tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts tests/unit/agent-memory/tool-result-interruption.test.ts tests/unit/run-history/projection/stopped-tool-call-read-back.test.ts"

# (1) core memory manager's default source, :393 -> the new server test fails
mutate m1-manager-default $C/src/memory/memory-manager.ts \
  "source: options.source ?? AGENT_TURN_INTERRUPTED_SOURCE_EVENT," "source: options.source ?? '$DRIFT'," \
  "native-interrupted-tool-result-agreement" -- $S $SRV

# (2) the server rule's entry -> the new server test fails
mutate m2-server-rule $S/src/agent-memory/domain/tool-result-interruption.ts \
  "  AGENT_TURN_INTERRUPTED_SOURCE_EVENT,
]);" "  '$DRIFT',
]);" \
  "native-interrupted-tool-result-agreement" -- $S $SRV

# (3) core runner's boundary write, :128 -> an existing core test fails
mutate m3-runner-boundary $C/src/agent/loop/agent-turn-runner.ts \
  "sourceEvent: AGENT_TURN_INTERRUPTED_SOURCE_EVENT" "sourceEvent: '$DRIFT'" \
  "agent-turn-runner.test.ts|agent-loop-event-sequence" -- $C \
  tests/unit/agent/loop/agent-turn-runner.test.ts tests/integration/agent/agent-loop-event-sequence.test.ts

# (4) core's boundary-note reader -> an existing core test fails (memory-manager interrupted projection)
mutate m4-boundary-reader $C/src/memory/operation-boundary-trace.ts \
  "item.sourceEvent === AGENT_TURN_INTERRUPTED_SOURCE_EVENT" "item.sourceEvent === '$DRIFT'" \
  "memory-manager.test.ts" -- $C \
  tests/unit/memory/memory-manager.test.ts tests/integration/agent/agent-loop-event-sequence.test.ts

# (5) core runner's tool-result source, :121, the production write -> an existing core test fails
mutate m5-runner-tool-result $C/src/agent/loop/agent-turn-runner.ts \
  "source: AGENT_TURN_INTERRUPTED_SOURCE_EVENT," "source: '$DRIFT'," \
  "agent-turn-runner.test.ts" -- $C \
  tests/unit/agent/loop/agent-turn-runner.test.ts tests/integration/agent/agent-loop-event-sequence.test.ts
