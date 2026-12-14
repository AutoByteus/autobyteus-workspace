set -u
BASE=a3492e07f0
echo "HEAD=$(git rev-parse HEAD) base=$(git rev-parse $BASE)"
echo "--- git diff --name-status $BASE..HEAD -- ':!tickets'"; git diff --name-status $BASE..HEAD -- ':!tickets'
echo "files: $(git diff --name-only $BASE..HEAD -- ':!tickets' | wc -l)"
echo "--- the whole product diff"; git diff $BASE..HEAD -- ':!tickets'
echo "--- must be empty: tests, snapshots, package/tsconfig/scripts/workflows, web, frozen migrations, run-event and replay files"
git diff --stat $BASE..HEAD -- '*/tests/*' '**/*.snap' 'test-support' 'package.json' '*/package.json' '*tsconfig*.json' 'scripts' '*/scripts' '.github' 'autobyteus-web' 'autobyteus-server-ts/src/app-data-migrations' 'autobyteus-server-ts/src/run-history' 'autobyteus-server-ts/src/agent-execution' | tail -3
echo "(end of the unchanged-files check)"
echo "--- new module shape"
f=autobyteus-ts/src/memory/llm-request-recovery-trace.ts
echo "import lines: $(grep -c '^import\|^export \* from\|require(' $f)"; echo "exports: $(grep -c '^export' $f)"
grep -n "export const LLM_REQUEST_RECOVERY_TRACE_TYPE" $f
echo "annotated (': string' or 'as const'): $(grep -cE "TRACE_TYPE *: |as const" $f)"
echo "--- sibling owner for comparison"; grep -n "export const OUTPUT_LIMIT_RECOVERY_TRACE_TYPE" autobyteus-ts/src/memory/output-limit-recovery-trace.ts
