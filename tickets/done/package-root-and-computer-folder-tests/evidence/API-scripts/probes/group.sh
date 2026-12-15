set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
# API-10: one catalog group: its layers, then each server layer that can run offline as one vitest command
G=${1:?group}
echo "=== environment: uid $(id -u), $(grep CapEff /proc/self/status), HEAD $(git rev-parse HEAD)"
echo "=== layers of the group $G (catalog: node scripts/test-catalog/files.mjs $G)"
node scripts/test-catalog/files.mjs $G | awk '/^[^ ]/ {cur=$1; next} /^  / {c[cur]++} END {for (k in c) print "  " k ": " c[k] " files"}' | LC_ALL=C sort
for layer in ${2:-server-unit}; do
  files=$(node scripts/test-catalog/files.mjs $G | awk -v l=$layer '/^[^ ]/ { cur=$1; next } /^  / { if (cur==l) print $1 }' | sed 's#^autobyteus-server-ts/##')
  echo; echo "=== layer $layer: $(echo "$files" | grep -c .) files; includes unreadable-package-root.test.ts: $(echo "$files" | grep -c unreadable-package-root.test.ts); computer-folder-refusals.test.ts: $(echo "$files" | grep -c computer-folder-refusals.test.ts)"
  test -n "$files" || { echo "empty file list for $layer: skipped"; continue; }
  ( cd autobyteus-server-ts && pnpm exec vitest run $files --no-watch --reporter=verbose > $TMPDIR/g-$layer.out 2>&1; echo "exit $?"
    grep -a -E "^\s*(Test Files|Tests)\s" $TMPDIR/g-$layer.out | sed -E 's/^\s+//'
    echo "failing cases: $(grep -a -c -E '^\s*×' $TMPDIR/g-$layer.out)"; grep -a -E "^\s*×" $TMPDIR/g-$layer.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | cut -c1-230
    echo "skipped cases: $(grep -a -c -E '^\s*↓' $TMPDIR/g-$layer.out)"; grep -a -E "^\s*↓" $TMPDIR/g-$layer.out | sed -E 's/^\s*//' | cut -c1-230 )
done
