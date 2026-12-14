set -eu
cd autobyteus-server-ts
SRC=tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts
DST=tests/e2e/run-events/api98r4-tfc-stored-ids.e2e.test.ts
python3 -I /tmp/api98r4/probes/api12-derive.py "$SRC" /tmp/api98r4/probes/api12-audit.ts.txt "$DST"
trap 'rm -f "$DST"' EXIT
echo "difference between the original and the derived file (the audit case and one constant only):"
diff "$SRC" "$DST" | grep -E '^[0-9]' || true
echo "RUN_TURN_FAILURE_CONTINUE_E2E=1 pnpm exec vitest run $DST --no-watch --reporter=verbose"
RUN_TURN_FAILURE_CONTINUE_E2E=1 pnpm exec vitest run "$DST" --no-watch --reporter=verbose
