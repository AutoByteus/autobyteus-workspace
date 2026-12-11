#!/bin/bash
# Reproduce the seeded size-refusal loop-test timeout; the diag copy dumps the agent state at every turnEnded wait.
WT=/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery
D=/tmp/ab90-del/diag
export PATH=/tmp/ab88-bin:$PATH; unset NODE_ENV
cd $WT/autobyteus-ts
FILES="$(sed 's#tests/integration/agent/agent-loop-event-sequence.test.ts#tests/integration/agent/zz-del90-diag.test.ts#' /tmp/ab90-del/ts-own-tests.txt | tr '\n' ' ') tests/integration/agent/runtime/agent-runtime.test.ts tests/unit/agent/loop/tool-phase-arguments-mismatch.test.ts tests/unit/agent/tool-search/agent-tool-search.test.ts"
for i in 1 2 3; do
  DIAG_OUT=$D/batch-$i.jsonl ./node_modules/.bin/vitest run --no-watch $FILES > $D/batch-$i.log 2>&1; echo "batch $i exit=$?" >> $D/summary.txt
done
# Alone under 10 CPU churners, 15 runs of the seeded tests.
for c in $(seq 1 10); do ( while :; do :; done ) & echo $! >> $D/churn.pids; done
for i in $(seq 1 15); do
  DIAG_OUT=$D/churn-$i.jsonl ./node_modules/.bin/vitest run --no-watch tests/integration/agent/zz-del90-diag.test.ts -t "AC-012|DS-005|size refusal" > $D/churn-$i.log 2>&1; echo "churn $i exit=$?" >> $D/summary.txt
done
kill $(cat $D/churn.pids) 2>/dev/null
touch $D/done
