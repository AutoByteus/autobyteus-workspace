set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0="*"
# the whole server unit suite exactly as the package script defines it; the full verbose output stays in TMPDIR, the log keeps an excerpt by case
echo "\$ pnpm -C autobyteus-server-ts test:unit -- --reporter=verbose   (script: $(grep -m1 '"test:unit"' autobyteus-server-ts/package.json | sed -E 's/^\s+//'))"
S=$TMPDIR/suite-$(git rev-parse --short HEAD).out
pnpm -C autobyteus-server-ts test:unit --reporter=verbose > $S 2>&1; rc=$?
echo "suite exit: $rc; output $(wc -c < $S) bytes"
echo "=== summary lines"; grep -a -E "^\s*(Test Files|Tests|Start at|Duration)\s" $S | sed -E 's/^\s+//'
echo "=== failing cases (verbose × lines, names only)"; grep -a -E "^\s*×" $S | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort -u | cut -c1-260
echo "=== failing files (FAIL lines)"; grep -a -E "^\s*FAIL\s" $S | sed -E 's/^\s*//' | LC_ALL=C sort -u | cut -c1-200
echo "=== the changed file's cases"; grep -a -E "^\s*(✓|×).*unreadable-package-root.test.ts" $S | sed -E 's/^\s*//; s/ [0-9]+ms$//' | cut -c1-230
grep -a -E "^\s*(✓|×|↓)" $S | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/suite-head.cases
echo "=== cases by status: $(grep -a -c '^✓' $TMPDIR/suite-head.cases) passed, $(grep -a -c '^×' $TMPDIR/suite-head.cases) failed, $(grep -a -c '^↓' $TMPDIR/suite-head.cases) skipped"
