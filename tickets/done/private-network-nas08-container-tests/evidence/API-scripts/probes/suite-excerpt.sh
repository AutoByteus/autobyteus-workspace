set -u
# the excerpt of the whole-suite run at HEAD (the run itself: pnpm -C autobyteus-server-ts test:unit --reporter=verbose; its exit code was 1; the first excerpt of that run printed "binary file matches" because grep saw a control character in the output: this excerpt reads the SAVED output with grep -a)
S=$TMPDIR/suite-$(git rev-parse --short HEAD).out
echo "\$ pnpm -C autobyteus-server-ts test:unit --reporter=verbose   (script: $(grep -m1 '"test:unit"' autobyteus-server-ts/package.json | sed -E 's/^\s+//; s/,$//'))"
echo "saved output: $(wc -c < $S) bytes, sha256 $(sha256sum $S | cut -c1-16)…; suite exit code in the run's first log line: 1 (failures below)"
echo "=== summary lines"; grep -a -E "^\s*(Test Files|Tests|Start at|Duration)\s" $S | sed -E 's/^\s+//'
echo "=== failing cases (verbose × lines, names only, sorted)"; grep -a -E "^\s*×" $S | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort -u | cut -c1-280
echo "=== failing files (FAIL lines)"; grep -a -E "^\s*FAIL\s" $S | sed -E 's/^\s*//; s/ >.*//' | LC_ALL=C sort -u | cut -c1-200
echo "=== the changed file's cases"; grep -a -E "^\s*(✓|×).*tests/unit/private-network/private-network-resolver.test.ts" $S | sed -E 's/^\s*//; s/ [0-9]+ms$//' | cut -c1-250
grep -a -E "^\s*(✓|×|↓)" $S | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/suite-head.cases
echo "=== cases by status (verbose lines): $(grep -a -c '^✓' $TMPDIR/suite-head.cases) passed, $(grep -a -c '^×' $TMPDIR/suite-head.cases) failed, $(grep -a -c '^↓' $TMPDIR/suite-head.cases) skipped"
