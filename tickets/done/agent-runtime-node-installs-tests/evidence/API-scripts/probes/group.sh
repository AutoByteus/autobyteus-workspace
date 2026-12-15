set -u
# API-10: the catalog group runtime-management: its layers, the server-unit layer as one vitest command, then the whole folder tests/unit/runtime-management
echo "=== layers of the group runtime-management (catalog: node scripts/test-catalog/files.mjs runtime-management)"
node scripts/test-catalog/files.mjs runtime-management | awk '/^[^ ]/ {cur=$1; next} /^  / {c[cur]++} END {for (k in c) print "  " k ": " c[k] " files"}' | LC_ALL=C sort
files=$(node scripts/test-catalog/files.mjs runtime-management | awk '/^[^ ]/ { cur=$1; next } /^  / { if (cur=="server-unit") print $1 }' | sed 's#^autobyteus-server-ts/##')
echo "=== server-unit layer: $(echo "$files" | grep -c .) files; includes the three node-installs files: $(echo "$files" | grep -c -E 'agent-runtime-node-installs.test.ts|node-installs-files.test.ts|agent-runtime-node-policy.test.ts')"
test -n "$files" || { echo "empty file list: stop"; exit 1; }
cd autobyteus-server-ts
echo "\$ pnpm exec vitest run <runtime-management server-unit files> --no-watch --reporter=verbose"
pnpm exec vitest run $files --no-watch --reporter=verbose > $TMPDIR/rm-layer.out 2>&1; echo "exit $?"
grep -a -E "^\s*(Test Files|Tests)\s" $TMPDIR/rm-layer.out | sed -E 's/^\s+//'
echo "failing cases: $(grep -a -c -E '^\s*×' $TMPDIR/rm-layer.out)"; grep -a -E "^\s*×" $TMPDIR/rm-layer.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | cut -c1-220
echo; echo "=== the folder tests/unit/runtime-management (everything under it)"
pnpm exec vitest run tests/unit/runtime-management --no-watch --reporter=verbose > $TMPDIR/rm-folder.out 2>&1; echo "exit $?"
grep -a -E "^\s*(Test Files|Tests)\s" $TMPDIR/rm-folder.out | sed -E 's/^\s+//'
echo "failing cases: $(grep -a -c -E '^\s*×' $TMPDIR/rm-folder.out)"; grep -a -E "^\s*×" $TMPDIR/rm-folder.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | cut -c1-220
echo "node-installs cases in the folder run: $(grep -a -c -E '^\s*✓ tests/unit/runtime-management/agent-runtime-installs/(agent-runtime-node-installs|node-installs-files|agent-runtime-node-policy).test.ts' $TMPDIR/rm-folder.out) passed"
