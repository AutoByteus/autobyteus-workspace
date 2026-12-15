set -u
# API-06: the three files of the node-installs folder, once with the files AS AT THE BASE and once at HEAD, in this image (the machine holds codex, claude, grok in /usr/bin)
BASE=e6a31694c938ad2eb11b6416fc85313342c0f71c
HEADSHA=$(git rev-parse HEAD)
DIR=tests/unit/runtime-management/agent-runtime-installs
FILES="$DIR/agent-runtime-node-installs.test.ts $DIR/node-installs-files.test.ts $DIR/agent-runtime-node-policy.test.ts"
trap 'git checkout -q --detach '"$HEADSHA"'; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
echo "=== the machine fact the base harness reads: runtimes found on the old harness PATH /usr/bin:/bin"
for c in codex claude grok dsh agy; do for d in /usr/bin /bin; do [ -f $d/$c ] && [ -x $d/$c ] && { echo "  $c @ $d"; break; }; done; done
run() { pnpm -C autobyteus-server-ts exec vitest run $FILES --no-watch --reporter=verbose 2>&1; }
show() { grep -a -E "^\s*(✓|×|↓)|Test Files|Tests " | sed -E 's/^\s+//; s#'"$DIR"'/##; s/ [0-9]+ms$//' | cut -c1-230; }
echo; echo "######## A: the three files AT THE BASE $BASE, in this container"
git checkout -q --detach $BASE; echo "HEAD now $(git rev-parse HEAD); harness startPath line: $(grep -n 'startPath' autobyteus-server-ts/$DIR/node-installs-fixtures.ts | sed -E 's/^\s+//')"
run > $TMPDIR/base.out; echo "vitest exit: $?"; show < $TMPDIR/base.out | grep -a -E "Test Files|Tests " 
echo; echo "######## B: the three files AT HEAD $HEADSHA, in the same container"
git checkout -q --detach $HEADSHA; echo "HEAD now $(git rev-parse HEAD); harness startPath line: $(grep -n 'startPath' autobyteus-server-ts/$DIR/node-installs-fixtures.ts | sed -E 's/^\s+//')"
run > $TMPDIR/head.out; echo "vitest exit: $?"; show < $TMPDIR/head.out | grep -a -E "Test Files|Tests "
echo; echo "######## comparison by case"
grep -a -E "^\s*(✓|×)" $TMPDIR/base.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/base.cases
grep -a -E "^\s*(✓|×)" $TMPDIR/head.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | LC_ALL=C sort > $TMPDIR/head.cases
echo "cases at base: $(wc -l < $TMPDIR/base.cases), at HEAD: $(wc -l < $TMPDIR/head.cases)"
echo "per file at base: $(for f in agent-runtime-node-installs node-installs-files agent-runtime-node-policy; do echo -n "$f $(grep -a -c "$f.test.ts" $TMPDIR/base.cases) cases/$(grep -a '^×' $TMPDIR/base.cases | grep -a -c "$f.test.ts") failing; "; done)"
echo "per file at HEAD: $(for f in agent-runtime-node-installs node-installs-files agent-runtime-node-policy; do echo -n "$f $(grep -a -c "$f.test.ts" $TMPDIR/head.cases) cases/$(grep -a '^×' $TMPDIR/head.cases | grep -a -c "$f.test.ts") failing; "; done)"
echo "failing at base: $(grep -a -c '^×' $TMPDIR/base.cases)  failing at HEAD: $(grep -a -c '^×' $TMPDIR/head.cases)"
echo "--- failing at base (names, status mark removed), all in one file? files: $(grep -a '^×' $TMPDIR/base.cases | sed -E 's/^× //; s/ > .*//' | LC_ALL=C sort -u | tr '\n' ' ')"
grep -a '^×' $TMPDIR/base.cases | sed -E 's/^× agent-runtime-node-installs.test.ts > //' | cut -c1-210 | nl
echo "--- names without the status mark identical at base and HEAD: $(diff <(sed -E 's/^(✓|×) //' $TMPDIR/base.cases | LC_ALL=C sort) <(sed -E 's/^(✓|×) //' $TMPDIR/head.cases | LC_ALL=C sort) >/dev/null && echo yes || echo NO)"
echo "--- failing at base and passing at HEAD: $(comm -23 <(grep -a '^×' $TMPDIR/base.cases | sed -E 's/^× //') <(grep -a '^✓' $TMPDIR/head.cases | sed -E 's/^✓ //') | wc -l)"
echo "--- passing at base and failing at HEAD (must be 0): $(comm -13 <(grep -a '^✓' $TMPDIR/base.cases | sed -E 's/^✓ //') <(grep -a '^×' $TMPDIR/head.cases | sed -E 's/^× //') | wc -l)"
echo "--- the 12 target-file cases passing at base (names):"; grep -a '^✓ agent-runtime-node-installs.test.ts' $TMPDIR/base.cases | sed -E 's/^✓ agent-runtime-node-installs.test.ts > //' | cut -c1-200 | nl
echo "--- the failure at base, first assertion message of one failing case (what the machine's runtimes change):"
grep -a -m3 -E "AssertionError|expected .* to (equal|be|deeply)" $TMPDIR/base.out | cut -c1-230
