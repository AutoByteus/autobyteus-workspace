set -u
ROOT=$(git rev-parse --show-toplevel)
SRV=autobyteus-server-ts
CORE=autobyteus-ts
LEAF=$CORE/src/memory/turn-interruption-trace.ts
MGR=$CORE/src/memory/memory-manager.ts
RUN=$CORE/src/agent/loop/agent-turn-runner.ts
BND=$CORE/src/memory/operation-boundary-trace.ts
RULE=$SRV/src/agent-memory/domain/tool-result-interruption.ts
rebuild_core() { ( cd "$ROOT" && pnpm -s -C $CORE build >/tmp/api98r6-core-build.log 2>&1; echo "  [core dist rebuilt, exit $?; built leaf value: $(grep -o "'[A-Za-z]*'" $CORE/dist/memory/turn-interruption-trace.js | head -1)]" ); }
cleanup() { cd "$ROOT"; git checkout HEAD -- $LEAF $MGR $RUN $BND $RULE; rebuild_core; echo "cleanup: tracked changes now: $(git status --porcelain --untracked-files=no | wc -l); staged: $(git diff --cached --name-only | wc -l)"; }
trap cleanup EXIT
cd "$ROOT"
SERVER_FILES="tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts tests/unit/agent-memory/tool-result-interruption.test.ts tests/unit/run-history/projection/stopped-tool-call-read-back.test.ts"
CORE_FILES="tests/unit/memory tests/unit/agent/loop/agent-turn-runner.test.ts tests/integration/agent/agent-loop-event-sequence.test.ts"
summ() { grep -E "^ FAIL |^ *Test Files|^ *Tests " | sed -E 's/\x1b\[[0-9;]*m//g; s/ [0-9]+ms$//' | sort -u | cut -c1-210 | head -${2:-14}; }
srv_test() { ( cd $ROOT/$SRV && ./node_modules/.bin/vitest run $SERVER_FILES --no-watch 2>&1 | summ x 14 | sed 's/^/    server: /' ); }
core_test() { ( cd $ROOT/$CORE && ./node_modules/.bin/vitest run $CORE_FILES --no-watch 2>&1 | summ x 14 | sed 's/^/    core:   /' ); }
mut() { # NAME FILE SED CORE(yes|no)
  echo "--- [$1]"; sed -i "$3" "$ROOT/$2"
  if git diff --quiet -- "$2"; then echo "  MUTATION DID NOT APPLY"; return; fi
  git diff -U0 -- "$2" | grep '^[-+][^-+]' | sed 's/^/  mutation: /'
  if [ "$4" = yes ]; then rebuild_core; fi
  srv_test
  if [ "$4" = yes ]; then core_test; else echo "    core:   (server-only source file: core does not import it; not run)"; fi
  git checkout HEAD -- "$2"
  if [ "$4" = yes ]; then rebuild_core; fi
}
echo "=== durable tests under mutation. server set: the new agreement test, tool-result-interruption.test.ts, stopped-tool-call-read-back.test.ts; core set: tests/unit/memory (46 files), agent-turn-runner.test.ts, agent-loop-event-sequence.test.ts. Core mutations rebuild core dist first (the server reads core through dist), and the cleanup rebuilds it again."
echo "--- [baseline: no mutation]"; srv_test; core_test
mut M1-manager-default $MGR "s/options.source ?? AGENT_TURN_INTERRUPTED_SOURCE_EVENT/options.source ?? 'AgentTurnInterruptedEventX'/" yes
mut M2-server-rule-entry $RULE 's/^  AGENT_TURN_INTERRUPTED_SOURCE_EVENT,$/  "AgentTurnInterruptedEventX",/' no
mut M3-runner-tool-result-source $RUN "s/source: AGENT_TURN_INTERRUPTED_SOURCE_EVENT,/source: 'AgentTurnInterruptedEventX',/" yes
mut M4-runner-boundary-source-event $RUN "s/sourceEvent: AGENT_TURN_INTERRUPTED_SOURCE_EVENT\$/sourceEvent: 'AgentTurnInterruptedEventX'/" yes
mut M5-boundary-reader $BND "s/=== AGENT_TURN_INTERRUPTED_SOURCE_EVENT/=== 'AgentTurnInterruptedEventX'/" yes
mut M6-leaf-value $LEAF "s/= 'AgentTurnInterruptedEvent'/= 'AgentTurnInterruptedEventX'/" yes
echo "=== done (cleanup follows)"
