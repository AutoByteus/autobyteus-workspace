set -u
ROOT=$PWD
P=autobyteus-ts/tests/unit/memory/zz-api09-probe.test.ts
C=autobyteus-ts/src/memory/llm-request-recovery.ts
cleanup() { rm -f "$ROOT/$P"; git -C "$ROOT" checkout HEAD -- "$C" 2>/dev/null; echo "cleanup: probe removed; tracked changes now: $(git -C "$ROOT" status --porcelain --untracked-files=no | wc -l); probe leftovers: $(git -C "$ROOT" status --porcelain | grep -c zz-api09 || true)"; }
trap cleanup EXIT
cp /tmp/api98r5/probes/record-probe.test.ts.txt "$ROOT/$P"
cd "$ROOT/autobyteus-ts"
echo "=== CANDIDATE (HEAD $(git rev-parse --short HEAD)) ==="
PROBE_OUT=/tmp/api98r5/gate/tmp/api09-cand.txt ./node_modules/.bin/vitest run tests/unit/memory/zz-api09-probe.test.ts --no-watch 2>&1 | grep -E "Tests |FAIL|Error|passed|failed" | head
echo "--- candidate stored lines:"; cat /tmp/api98r5/gate/tmp/api09-cand.txt
cd "$ROOT"
echo "=== BASE (the recovery boundary file at a3492e07f0: literal 'llm_request_recovery' in the file) ==="
git checkout a3492e07f06088b07ef7995d60f57806c3dcda52 -- "$C"
grep -n "llm_request_recovery'\|LLM_REQUEST_RECOVERY_TRACE_TYPE" "$C" | head
cd "$ROOT/autobyteus-ts"
PROBE_OUT=/tmp/api98r5/gate/tmp/api09-base.txt ./node_modules/.bin/vitest run tests/unit/memory/zz-api09-probe.test.ts --no-watch 2>&1 | grep -E "Tests |FAIL|Error|passed|failed" | head
cd "$ROOT"
git checkout HEAD -- "$C"
echo "=== COMPARE ==="
if diff /tmp/api98r5/gate/tmp/api09-cand.txt /tmp/api98r5/gate/tmp/api09-base.txt >/dev/null; then echo "candidate vs base: stored lines IDENTICAL ($(wc -l < /tmp/api98r5/gate/tmp/api09-cand.txt) lines)"; else echo "DIFFERENT:"; diff /tmp/api98r5/gate/tmp/api09-cand.txt /tmp/api98r5/gate/tmp/api09-base.txt; exit 1; fi
echo "--- stored value check: every stored recovery line carries trace_type llm_request_recovery"
grep -c '"trace_type":"llm_request_recovery"' /tmp/api98r5/gate/tmp/api09-cand.txt | sed 's/^/   lines with the exact stored value: /'
