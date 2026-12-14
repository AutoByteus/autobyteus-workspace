set -u
cd autobyteus-ts
echo "\$ ./node_modules/.bin/vitest run tests/unit/agent/loop/agent-turn-runner.test.ts tests/unit/memory/memory-manager.test.ts tests/unit/agent/runtime/agent-worker.test.ts tests/integration/agent/agent-loop-event-sequence.test.ts --no-watch --reporter=verbose"
./node_modules/.bin/vitest run tests/unit/agent/loop/agent-turn-runner.test.ts tests/unit/memory/memory-manager.test.ts tests/unit/agent/runtime/agent-worker.test.ts tests/integration/agent/agent-loop-event-sequence.test.ts --no-watch --reporter=verbose 2>&1 | grep -E "✓|✗|×|FAIL|Test Files|     Tests|interrupt|Interrupt|finalize|boundary" | cut -c1-200 | tail -150
rc=${PIPESTATUS[0]}
cd ..
echo "--- snapshot present and unchanged: $(git ls-files autobyteus-ts/tests/integration/agent | grep -c snap) snapshot file(s); git status of tests: $(git status --porcelain autobyteus-ts/tests | wc -l) lines"
exit $rc
