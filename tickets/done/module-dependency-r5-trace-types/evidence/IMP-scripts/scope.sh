#!/bin/bash
# AC-001 and the scope guardrail: the product diff, the single owner of each value, the leaf module, the untouched oracles.
set -u
B=a3492e07f06088b07ef7995d60f57806c3dcda52
P=${1:?product commit}
fail=0
check(){ if [ "$1" = "$2" ]; then echo "PASS: $3"; else echo "FAIL: $3"; echo "  expected: $2"; echo "  actual:   $1"; fail=1; fi; }
echo "base $B"; echo "product $P"
echo "--- git diff --name-status base..product -- ':!tickets'"
git diff --name-status "$B..$P" -- ':!tickets'
check "$(git diff --name-status "$B..$P" -- ':!tickets' | LC_ALL=C sort | tr '\n' ';')" \
"A	autobyteus-ts/src/memory/llm-request-recovery-trace.ts;M	autobyteus-server-ts/src/agent-memory/domain/models.ts;M	autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts;M	autobyteus-ts/src/memory/llm-request-recovery.ts;" \
"the product diff outside tickets/ is exactly the four files of the design (one new, three modified)"
check "$(git diff --name-only "$B..HEAD" -- ':!tickets' | LC_ALL=C sort | tr '\n' ';')" \
"autobyteus-server-ts/src/agent-memory/domain/models.ts;autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts;autobyteus-ts/src/memory/llm-request-recovery-trace.ts;autobyteus-ts/src/memory/llm-request-recovery.ts;" \
"the whole branch outside tickets/ is the same four files"
echo "--- the new core module"
git show "$P:autobyteus-ts/src/memory/llm-request-recovery-trace.ts"
check "$(git show "$P:autobyteus-ts/src/memory/llm-request-recovery-trace.ts" | grep -cE '^\s*(import|export \* from|export .* from)')" "0" "the new core module has no imports"
check "$(git show "$P:autobyteus-ts/src/memory/llm-request-recovery-trace.ts" | grep -c "^export const LLM_REQUEST_RECOVERY_TRACE_TYPE = 'llm_request_recovery';$")" "1" "the constant is an unannotated const holding the stored value"
echo "--- one production code definition of each value (quoted spellings over C and S src, frozen migrations excluded)"
files(){ git grep -lE "['\"\`]$1['\"\`]" "$P" -- autobyteus-ts/src autobyteus-server-ts/src ':!autobyteus-server-ts/src/app-data-migrations/frozen' | sed "s/^$P://" | LC_ALL=C sort | tr '\n' ';'; }
check "$(files llm_request_recovery)" "autobyteus-ts/src/memory/llm-request-recovery-trace.ts;" "llm_request_recovery: only its new core owner"
check "$(files output_limit_recovery)" "autobyteus-ts/src/memory/memory-manager.ts;autobyteus-ts/src/memory/output-limit-recovery-trace.ts;" "output_limit_recovery: its core owner and one doc comment (memory-manager.ts:437)"
check "$(files system_instruction)" "autobyteus-server-ts/src/agent-execution/turn-failures/turn-failure-records.ts;autobyteus-server-ts/src/application-agent-communication/services/application-agent-conversation-mapper.ts;autobyteus-server-ts/src/run-history/projection/historical-replay-event-types.ts;autobyteus-server-ts/src/run-history/projection/history-run-events.ts;autobyteus-server-ts/src/run-history/projection/transformers/raw-trace-to-historical-replay-events.ts;autobyteus-server-ts/src/services/agent-streaming/agent-stream-snapshot.ts;autobyteus-ts/src/memory/models/system-instruction-trace.ts;" "system_instruction: its core owner, one doc comment (turn-failure-records.ts:15) and the replay kind (E6); the journal and models.ts are gone"
check "$(files SYSTEM_INSTRUCTIONS_SUPPLIED)" "autobyteus-server-ts/src/agent-collaboration/execution/events/agent-presentation-event.ts;autobyteus-server-ts/src/agent-collaboration/execution/events/agent-presentation-message-projector.ts;autobyteus-server-ts/src/agent-collaboration/execution/events/collaboration-agent-presentation-adapter.ts;autobyteus-server-ts/src/agent-execution/domain/agent-run-event.ts;autobyteus-server-ts/src/agent-team-execution/domain/team-agent-event.ts;autobyteus-server-ts/src/services/agent-streaming/models.ts;autobyteus-ts/src/memory/models/system-instruction-trace.ts;" "SYSTEM_INSTRUCTIONS_SUPPLIED: its core owner and the run, stream and presentation event types (E6, AR-001); models.ts is gone"
echo "--- the server names core's constants"
for n in LLM_REQUEST_RECOVERY_TRACE_TYPE SYSTEM_INSTRUCTION_TRACE_TYPE OUTPUT_LIMIT_RECOVERY_TRACE_TYPE; do
  check "$(git show "$P:autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts" | grep -c "case $n:")" "1" "journal: one case label uses $n"
done
check "$(git show "$P:autobyteus-server-ts/src/agent-memory/domain/models.ts" | grep -cE 'traceType: typeof SYSTEM_INSTRUCTION_TRACE_TYPE;|sourceEvent: typeof SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT;')" "2" "models.ts: both literal types are typeof core's constants"
check "$(git show "$P:autobyteus-server-ts/src/agent-memory/domain/models.ts" | grep -cE '^import type \{$|^import type .*system-instruction-trace')" "1" "models.ts: the core import is type-only"
echo "--- untouched (git diff --quiet base..product)"
for f in autobyteus-ts/tests autobyteus-server-ts/tests test-support autobyteus-ts/tests/integration/agent/__snapshots__ autobyteus-server-ts/src/app-data-migrations autobyteus-web autobyteus-ts/package.json autobyteus-server-ts/package.json autobyteus-server-ts/tsconfig.tests.json autobyteus-server-ts/typecheck-baseline.json .github scripts DESIGN.md TESTING.md RELEASE.md; do
  if git diff --quiet "$B..$P" -- "$f"; then echo "unchanged: $f"; else echo "CHANGED: $f"; fail=1; fi
done
echo "scope result: $([ $fail = 0 ] && echo PASS || echo FAIL)"
exit $fail
