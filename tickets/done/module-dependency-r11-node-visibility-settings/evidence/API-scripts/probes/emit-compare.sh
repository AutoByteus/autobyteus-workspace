set -u
# emitted JS/d.ts/maps of the server's production build at the base vs at HEAD, both from `tsc -p tsconfig.build.json --outDir <dir>` inside the clone (module resolution needs the clone's node_modules and the built shared packages).
BASE=5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2; HEADSHA=7e539c2497a35d77621f97bcebb1eb90098c54c0
S=autobyteus-server-ts
back() { git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
rm -rf $S/dist-base $S/dist-head
echo "=== HEAD build ($(git rev-parse HEAD))"; ( cd $S && ./node_modules/.bin/tsc -p tsconfig.build.json --outDir dist-head ); echo "HEAD tsc exit $?"
git checkout -q --detach $BASE; echo "=== detached at $(git rev-parse HEAD) (the base)"
( cd $S && ./node_modules/.bin/tsc -p tsconfig.build.json --outDir dist-base ); echo "base tsc exit $?"
git checkout -q --detach $HEADSHA
( cd $S/dist-base && find . -type f | sort | xargs sha256sum ) > $TMPDIR/h-base.txt
( cd $S/dist-head && find . -type f | sort | xargs sha256sum ) > $TMPDIR/h-head.txt
cp $TMPDIR/h-base.txt /tmp/api106r11/gate/h-base.txt; cp $TMPDIR/h-head.txt /tmp/api106r11/gate/h-head.txt
echo "files: base $(wc -l < $TMPDIR/h-base.txt), HEAD $(wc -l < $TMPDIR/h-head.txt); HEAD .js: $(grep -c '\.js$' $TMPDIR/h-head.txt); .d.ts: $(grep -c '\.d\.ts$' $TMPDIR/h-head.txt); maps: $(grep -c '\.map$' $TMPDIR/h-head.txt)"
echo "--- paths only in one of the two builds:"; diff <(awk '{print $2}' $TMPDIR/h-base.txt) <(awk '{print $2}' $TMPDIR/h-head.txt); echo "(end)"
echo "--- paths whose content differs (all kinds):"
join -j 2 <(sort -k2 $TMPDIR/h-base.txt) <(sort -k2 $TMPDIR/h-head.txt) | awk '$2 != $3 {print $1}'; echo "(end)"
echo "--- of those, .js files that differ: $(join -j 2 <(sort -k2 $TMPDIR/h-base.txt) <(sort -k2 $TMPDIR/h-head.txt) | awk '$2 != $3 && $1 ~ /\.js$/ {print $1}' | wc -l)"
echo "--- of those, .js.map files that differ: $(join -j 2 <(sort -k2 $TMPDIR/h-base.txt) <(sort -k2 $TMPDIR/h-head.txt) | awk '$2 != $3 && $1 ~ /\.map$/ {print $1}' | wc -l)"
echo "--- the emitted JS of the changed module (hash in each build):"; grep "private-network/node-visibility.js" $TMPDIR/h-base.txt $TMPDIR/h-head.txt
echo "--- the emitted JS diff, private-network/node-visibility.js (empty = identical):"; diff -u $S/dist-base/private-network/node-visibility.js $S/dist-head/private-network/node-visibility.js | cut -c1-230; echo "(end)"
echo "--- the emitted d.ts diff, private-network/node-visibility.d.ts:"; diff -u $S/dist-base/private-network/node-visibility.d.ts $S/dist-head/private-network/node-visibility.d.ts | cut -c1-230; echo "(end)"
echo "--- the composition's emitted d.ts and js (the caller): identical? $(cmp -s $S/dist-base/compositions/private-network-composition.js $S/dist-head/compositions/private-network-composition.js && echo yes-js) $(cmp -s $S/dist-base/compositions/private-network-composition.d.ts $S/dist-head/compositions/private-network-composition.d.ts && echo yes-dts)"
echo "--- HEAD emit: any 'services/' specifier in dist-head/private-network (js and d.ts): $(grep -rn "services/" $S/dist-head/private-network --include=*.js --include=*.d.ts | wc -l) lines (0 = none); base emit: $(grep -rn "services/" $S/dist-base/private-network --include=*.js --include=*.d.ts | wc -l) lines"
grep -rn "services/" $S/dist-base/private-network --include=*.js --include=*.d.ts | cut -c1-200
rm -rf $S/dist-head
