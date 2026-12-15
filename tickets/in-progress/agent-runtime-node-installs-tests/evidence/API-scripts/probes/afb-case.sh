set -u
# API-11d: FU-001's case in the whole-suite run API-11a, read from the SAVED output (no new run)
S=$TMPDIR/suite-$(git rev-parse --short HEAD).out
echo "saved output: $(wc -c < $S) bytes"
echo "the case in the saved verbose output:"; grep -a -E "application-framework-boundaries.test.ts > .*keeps the complete current TS/JS/Vue tree" $S | sed -E 's/^\s*//' | cut -c1-240
echo "cases of application-framework-boundaries.test.ts: $(grep -a -c -E '^\s*(✓|×) tests/architecture/others/application-framework-boundaries.test.ts' $S) total, failing: $(grep -a -c -E '^\s*× tests/architecture/others/application-framework-boundaries.test.ts' $S)"
echo "any 'timed out' line in the whole-suite output: $(grep -a -c -i 'timed out in' $S)"
