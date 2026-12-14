set -u
D=/tmp/98r5-imp-zKEmTVFz
. $D/lib
export D
cd $W
CW=$W
loadcheck
run IMP-04a-core-build iso pnpm -C autobyteus-ts build || true
run IMP-04b-core-typecheck iso pnpm -C autobyteus-ts exec tsc -p tsconfig.json --noEmit || true
run IMP-04c-core-memory-tests iso pnpm -C autobyteus-ts exec vitest run tests/unit/memory --no-watch || true
run IMP-05-core-event-sequence iso pnpm -C autobyteus-ts exec vitest run tests/integration/agent/agent-loop-event-sequence.test.ts --no-watch || true
run IMP-05b-snapshot-untouched sh $D/snap.sh || true
run IMP-06-module-cycles iso pnpm check:module-cycles --ticket || true
run IMP-07-inventory-after sh $D/inventory.sh || true
run IMP-08-server-journal-tests iso pnpm -C autobyteus-server-ts exec vitest run tests/agent-work-journal --no-watch || true
run IMP-09a-journal-after iso env D=$D OUT=$D/journal-after.md sh $D/probe-run.sh || true
run IMP-09b-journal-compare env D=$D sh $D/cmp.sh || true
run IMP-10-server-memory-history-tests iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-memory tests/integration/agent-memory tests/unit/run-history --no-watch || true
echo STEP2-DONE
