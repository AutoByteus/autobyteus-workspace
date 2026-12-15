set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
echo "=== environment: uid $(id -u), $(grep CapEff /proc/self/status), HEAD $(git rev-parse HEAD)"
pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-package-definitions tests/unit/computers --no-watch --reporter=verbose > $TMPDIR/folders.out 2>&1; rc=$?
echo "vitest exit: $rc"
grep -a -E "Test Files|Tests " $TMPDIR/folders.out
echo "--- per file (cases / failing / skipped):"
grep -a -E "^\s*(✓|×|↓)" $TMPDIR/folders.out | sed -E 's/^\s*(✓|×|↓) (tests\/unit\/[^ ]+) > .*/\1 \2/' | sort | uniq -c | awk '{f[$3]=f[$3]; n[$3]+=$1; if($2=="×") x[$3]+=$1; if($2=="↓") s[$3]+=$1} END {for (k in n) printf "%-100s %3d cases  %d failing  %d skipped\n", k, n[k], x[k], s[k]}' | LC_ALL=C sort
echo "--- failing:"; grep -a -E "^\s*×" $TMPDIR/folders.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | cut -c1-230
echo "--- skipped:"; grep -a -E "^\s*↓" $TMPDIR/folders.out | sed -E 's/^\s*//' | cut -c1-230
echo "--- the file's two cases:"; grep -a -E "unreadable-package-root.test.ts" $TMPDIR/folders.out | grep -a -E "✓|×|↓" | sed -E 's/^\s*//; s/ [0-9]+ms$//' | cut -c1-230
grep -a -E "^\s*(✓|×|↓)" $TMPDIR/folders.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/folders.cases
echo "case list lines: $(wc -l < $TMPDIR/folders.cases); sha256 of the sorted list: $(sha256sum < $TMPDIR/folders.cases | cut -c1-16)"
cp $TMPDIR/folders.cases $TMPDIR/folders.cases.$(id -u).$$ 2>/dev/null
exit $rc
