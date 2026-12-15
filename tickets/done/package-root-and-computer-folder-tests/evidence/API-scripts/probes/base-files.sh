set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0="*"
# for every file that has a failing case at HEAD in the whole-suite run: run the same files at the BASE in this sandbox, then compare by case
BASE=21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019
HEADSHA=$(git rev-parse HEAD)
S=$TMPDIR/suite-$(git rev-parse --short HEAD).out
trap 'git checkout -q --detach '"$HEADSHA"'; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
FILES=$(grep -a -E "^\s*×" $S | sed -E 's/^\s*× //; s/ > .*//' | LC_ALL=C sort -u)
echo "files with a failing case at HEAD in the whole-suite run: $(echo "$FILES" | grep -a -c .)"; echo "$FILES" | sed 's/^/  /'
test -n "$FILES" || { echo "no failing files found in the suite output: stop"; exit 1; }
git checkout -q --detach $BASE; echo "HEAD now $(git rev-parse HEAD) (the base)"
pnpm -C autobyteus-server-ts exec vitest run $FILES --no-watch --reporter=verbose > $TMPDIR/base-files.out 2>&1; echo "base run exit: $?"
grep -a -E "^\s*(Test Files|Tests)\s" $TMPDIR/base-files.out | sed -E 's/^\s+//'
grep -a -E "^\s*(✓|×|↓)" $TMPDIR/base-files.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/base-files.cases
# HEAD results of the same files, from the suite log
for f in $FILES; do grep -a -E "^\s*(✓|×|↓) $f " $S; done | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/head-files.cases
echo "cases of these files: at base $(wc -l < $TMPDIR/base-files.cases), at HEAD $(wc -l < $TMPDIR/head-files.cases)"
echo "failing at base: $(grep -a -c '^×' $TMPDIR/base-files.cases); failing at HEAD: $(grep -a -c '^×' $TMPDIR/head-files.cases)"
echo "=== failing at HEAD and not at base (a regression candidate; empty = none)"
comm -13 <(grep '^×' $TMPDIR/base-files.cases | sed -E 's/^× //') <(grep '^×' $TMPDIR/head-files.cases | sed -E 's/^× //') | cut -c1-240
echo "=== failing at base and not at HEAD (empty = none)"
comm -23 <(grep '^×' $TMPDIR/base-files.cases | sed -E 's/^× //') <(grep '^×' $TMPDIR/head-files.cases | sed -E 's/^× //') | cut -c1-240
echo "=== failing in both"
comm -12 <(grep '^×' $TMPDIR/base-files.cases | sed -E 's/^× //') <(grep '^×' $TMPDIR/head-files.cases | sed -E 's/^× //') | cut -c1-240
