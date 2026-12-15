set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
echo "=== environment: uid $(id -u), $(grep CapEff /proc/self/status), interfaces up: $(ip -br link show up 2>/dev/null | awk '{print $1}' | tr '\n' ' ') (lo state: $(cat /sys/class/net/lo/operstate))"
pnpm -C autobyteus-server-ts exec vitest run tests/integration/desktop-streams/desktop-stream.integration.test.ts --no-watch --reporter=verbose > $TMPDIR/ds.out 2>&1; echo "vitest exit: $?"
grep -a -E "Test Files|Tests " $TMPDIR/ds.out
echo "--- first error messages:"; grep -a -m6 -E "Error:|ECONN|EADDR|ENETUNREACH|listen|connect " $TMPDIR/ds.out | sed -E 's/^\s+//' | cut -c1-200
echo "--- the file's git status vs tip (untouched by this ticket): $(git diff --stat 21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019 HEAD -- autobyteus-server-ts/tests/integration/desktop-streams | wc -l) diff lines"
