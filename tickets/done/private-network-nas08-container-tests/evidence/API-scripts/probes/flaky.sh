set -u
# the user-file-routes ETag family (autobyteus-55 FU-009): is its failing set the same from run to run, and independent of this change? three runs alone at the base, three at HEAD, alternating
BASE=81bc988980ce46447d3f459b7851a5b041da470b
HEADSHA=$(git rev-parse HEAD)
F=tests/unit/api/rest/user-files/user-file-routes.test.ts
trap 'git checkout -q --detach '"$HEADSHA"'; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
echo "the test file and what it imports reach the changed files or the mocked module? (git grep, 0 = no)"
echo "  imports of runs-in-container / private-network in the test file: $(grep -c -E 'runs-in-container|private-network' autobyteus-server-ts/$F)"
for i in 1 2 3; do
  for rev in $BASE $HEADSHA; do
    git checkout -q --detach $rev
    pnpm -C autobyteus-server-ts exec vitest run $F --no-watch --reporter=verbose > $TMPDIR/fl.out 2>&1
    tag=$([ "$rev" = "$BASE" ] && echo base || echo HEAD)
    echo "run $i at $tag $(git rev-parse --short HEAD): $(grep -a -E '^\s*Tests\s' $TMPDIR/fl.out | sed -E 's/^\s+//'); failing: $(grep -a -E '^\s*×' $TMPDIR/fl.out | sed -E 's/^\s*× .*(F[0-9]+) .*: a same-size.*/\1/; s/ [0-9]+ms$//' | tr '\n' ' ')"
  done
done
