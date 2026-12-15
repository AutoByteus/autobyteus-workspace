set -u
# runs INSIDE the private mount namespace (no /.dockerenv). $1 = which cases
T=tests/unit/private-network/private-network-resolver.test.ts
BASEF=tests/unit/private-network/zz-base-resolver.test.ts
cd autobyteus-server-ts
echo "inside the private mount namespace: ls /.dockerenv -> $(ls /.dockerenv 2>&1 | head -1)"
echo "inside: fs.existsSync('/.dockerenv') = $(node -e 'console.log(require("node:fs").existsSync("/.dockerenv"))')"
git show 81bc988980:autobyteus-server-ts/$T > $BASEF
v() { pnpm exec vitest run "$@" --no-watch --reporter=verbose 2>&1 | grep -E "^\s*(✓|×)|Test Files|Tests " | sed -E 's/^\s+//; s#tests/unit/private-network/##; s/ [0-9]+ms$//' | cut -c1-200; }
echo; echo "## A: the file AT HEAD (with the stand-in), marker absent"; v $T
echo; echo "## B: the file AS AT THE BASE (no stand-in), marker absent"; v $BASEF
echo; echo "## C: HEAD file with the stand-in answering true (a container), marker absent: the stand-in, not the machine, drives the answer"
sed -i 's/runsInContainer: () => false/runsInContainer: () => true/' $T; grep -c "runsInContainer: () => true" $T
v $T
git checkout -q -- $T; rm -f $BASEF
echo; echo "restored: tracked changes $(git status --porcelain --untracked-files=no | wc -l); scratch file removed: $(test -e $BASEF && echo NO || echo yes)"
