set -u
cd autobyteus-server-ts
W=src/agent-memory/store/external-runtime-memory-writer.ts
cp /tmp/api98r4/probes/external-runtime-memory-writer.base.ts src/agent-memory/store/external-runtime-memory-writer.base.ts
cp /tmp/api98r4/probes/api09-differential.test.ts tests/e2e/memory/api98r4-differential.e2e.test.ts
cleanup(){ rm -f src/agent-memory/store/external-runtime-memory-writer.base.ts tests/e2e/memory/api98r4-differential.e2e.test.ts; git checkout -- "$W"; }
trap cleanup EXIT
verdict=0
for m in 1 2; do
  git checkout -- "$W"
  if [ $m = 1 ]; then sed -i 's/id: input.id ?? createRawTraceId(),/id: input.id ?? createRawTraceId(Date.now() + 1),/' "$W"; label="M1 clock shifted by 1 ms"
  else sed -i 's/id: input.id ?? createRawTraceId(),/id: input.id ?? createRawTraceId().replace("rt_", "rt-"),/' "$W"; label="M2 prefix rt- instead of rt_"; fi
  echo "=== $label"; git diff --stat -- "$W" | tail -1; git diff -U0 -- "$W" | grep '^[+-] ' | cut -c1-140
  rc=0; pnpm exec vitest run tests/e2e/memory/api98r4-differential.e2e.test.ts --no-watch --reporter=dot > /tmp/api98r4/gate/tmp/m$m.out 2>&1 || rc=$?
  grep -E 'Test Files|Tests  |AssertionError|✗|FAIL' /tmp/api98r4/gate/tmp/m$m.out | head -6 | cut -c1-200
  echo "mutation $m vitest exit $rc"; if [ "$rc" = 0 ]; then echo "SURVIVED: the probe did not detect $label"; verdict=1; else echo "KILLED: $label"; fi
done
git checkout -- "$W"
test -z "$(git status --porcelain -- . ':!dist')" && echo "clone tree clean after restoring the writer"
exit $verdict
