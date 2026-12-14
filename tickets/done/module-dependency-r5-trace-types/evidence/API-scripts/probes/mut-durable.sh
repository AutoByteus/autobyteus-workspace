set -u
ROOT=$(git rev-parse --show-toplevel)
SRV=autobyteus-server-ts
J=$SRV/src/agent-work-journal/rendering/non-tool-record-lines.ts
M=$SRV/src/agent-memory/domain/models.ts
C=autobyteus-ts/src/memory/llm-request-recovery-trace.ts
cleanup() { cd "$ROOT"; git checkout HEAD -- $J $M $C; echo "cleanup: tracked changes now: $(git status --porcelain --untracked-files=no | wc -l); staged: $(git diff --cached --name-only | wc -l)"; }
trap cleanup EXIT
cd "$ROOT"
srv_test() { ( cd $ROOT/$SRV && ./node_modules/.bin/vitest run tests/agent-work-journal/rendering tests/e2e/memory/work-journal/work-journal-neutral-vocabulary.e2e.test.ts --no-watch 2>&1 | grep -E "^ FAIL|Test Files|     Tests|AssertionError" | sort -u | head -6 ); }
core_test() { ( cd $ROOT/autobyteus-ts && ./node_modules/.bin/vitest run tests/unit/memory/llm-request-recovery.test.ts --no-watch 2>&1 | grep -E "^ FAIL|Test Files|     Tests|AssertionError" | sort -u | head -6 ); }
mut() { # NAME FILE SED RUNNER
  echo "--- [$1]"; sed -i "$3" "$ROOT/$2"
  if git diff --quiet -- "$2"; then echo "  MUTATION DID NOT APPLY"; return; fi
  git diff -U0 -- "$2" | grep '^[-+][^-+]' | sed 's/^/  mutation: /'
  $4
  git checkout HEAD -- "$2"
}
echo "=== durable tests under mutation: each existing test selection must FAIL (the controls are the proof that the unchanged tests are sensitive)"
echo "--- [baseline: no mutation]"; srv_test; core_test
mut M1-recovery-label $J 's/case LLM_REQUEST_RECOVERY_TRACE_TYPE:/case "llm_request_recoveryX":/' srv_test
mut M2-output-limit-label-removed $J '/case OUTPUT_LIMIT_RECOVERY_TRACE_TYPE:/d' srv_test
mut M3-system-instruction-label $J 's/case SYSTEM_INSTRUCTION_TRACE_TYPE:/case "system_instructionX":/' srv_test
mut M4-core-constant-value $C "s/'llm_request_recovery'/'llm_request_recoveryX'/" core_test
tsc_models() { ( cd $ROOT/$SRV && ./node_modules/.bin/tsc -p tsconfig.build.json --noEmit 2>&1 | head -6; echo "tsc exit: ${PIPESTATUS[0]}" ); }
echo "--- [baseline for the type control: tsc on the unmutated candidate]"; tsc_models
mut M5-read-model-type $M "s/traceType: typeof SYSTEM_INSTRUCTION_TRACE_TYPE;/traceType: 'system_instructionX';/" tsc_models
