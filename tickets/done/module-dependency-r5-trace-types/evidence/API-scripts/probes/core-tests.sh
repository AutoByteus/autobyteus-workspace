set -u
cd autobyteus-ts
echo "\$ ./node_modules/.bin/vitest run (core memory dir + 6 agent files + 2 llm files) --no-watch"
./node_modules/.bin/vitest run tests/unit/memory \
  tests/integration/agent/agent-loop-event-sequence.test.ts \
  tests/integration/agent/output-limit-recovery-flow.test.ts \
  tests/unit/agent/llm-request-assembler.test.ts \
  tests/unit/agent/loop/llm-phase-tool-protocol-recovery.test.ts \
  tests/unit/agent/bootstrap-steps/system-prompt-processing-step.test.ts \
  tests/unit/llm/api/anthropic-conversation-prefix-flow.test.ts \
  tests/unit/llm/api/anthropic-signed-tool-continuation.test.ts \
  --no-watch --reporter=default 2>&1 | tail -80
rc=${PIPESTATUS[0]}
cd ..
echo "--- snapshot and tests unchanged?"
git status --porcelain autobyteus-ts | head
echo "tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
exit $rc
