set -u
BASE=81bc988980ce46447d3f459b7851a5b041da470b
HEADSHA=$(git rev-parse HEAD)
F=tests/unit/private-network/private-network-resolver.test.ts
trap 'git checkout -q --detach '"$HEADSHA"'; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
echo "=== the machine fact the failing cases read: /.dockerenv exists? $(test -e /.dockerenv && echo yes || echo no)"
echo "=== node view of the same fact: fs.existsSync('/.dockerenv') = $(node -e 'console.log(require("node:fs").existsSync("/.dockerenv"))')"
run() { pnpm -C autobyteus-server-ts exec vitest run $F --no-watch --reporter=verbose 2>&1; }
echo; echo "######## A: the file AT THE BASE $BASE (code and test as they were), in this container"
git checkout -q --detach $BASE; echo "HEAD now $(git rev-parse HEAD); the file has the stand-in: $(grep -c 'runs-in-container' autobyteus-server-ts/$F)"
run | tee $TMPDIR/base.out | grep -E "^\s*(✓|×|↓)|Test Files|Tests |AssertionError|expected|\+ +\"state\"|- +\"state\"|\"state\"" | cut -c1-210
echo; echo "######## B: the file AT HEAD $HEADSHA (the stand-in), in this container"
git checkout -q --detach $HEADSHA; echo "HEAD now $(git rev-parse HEAD); the file has the stand-in: $(grep -c 'runs-in-container' autobyteus-server-ts/$F)"
run | tee $TMPDIR/head.out | grep -E "^\s*(✓|×|↓)|Test Files|Tests |AssertionError" | cut -c1-210
echo; echo "######## comparison by case"
grep -E "^\s*(✓|×)" $TMPDIR/base.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/base.cases
grep -E "^\s*(✓|×)" $TMPDIR/head.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/head.cases
echo "cases at base: $(wc -l < $TMPDIR/base.cases), at HEAD: $(wc -l < $TMPDIR/head.cases)"
echo "failing at base: $(grep -c '^×' $TMPDIR/base.cases)  failing at HEAD: $(grep -c '^×' $TMPDIR/head.cases)"
echo "--- failing at base (names):"; grep '^×' $TMPDIR/base.cases | cut -c1-200
echo "--- names without the status mark, identical at base and HEAD: $(diff <(sed -E 's/^(✓|×) //' $TMPDIR/base.cases | LC_ALL=C sort) <(sed -E 's/^(✓|×) //' $TMPDIR/head.cases | LC_ALL=C sort) >/dev/null && echo yes || echo NO)"
