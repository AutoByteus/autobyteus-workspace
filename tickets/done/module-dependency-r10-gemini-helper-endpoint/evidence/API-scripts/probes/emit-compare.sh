set -u
# emitted JS/d.ts/maps of the core at the base vs at HEAD (HEAD's dist exists from the build case); the base build goes to dist-base inside the clone (module resolution needs the clone's node_modules)
BASE=1100d70291c82896d3e051a2c9c9ba0439d86be2; HEADSHA=c99476756515eceb44732f53150971c1d4168a02
K=autobyteus-ts
back() { git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
test -d $K/dist || { echo "no HEAD dist"; exit 1; }
rm -rf $K/dist-base
git checkout -q --detach $BASE; echo "detached at $(git rev-parse HEAD) (the base)"
( cd $K && ./node_modules/.bin/tsc -p tsconfig.build.json --outDir dist-base ); echo "base build exit $?"
git checkout -q --detach $HEADSHA
( cd $K/dist-base && find . -type f | sort | xargs sha256sum ) > $TMPDIR/h-base.txt
( cd $K/dist && find . -type f | sort | xargs sha256sum ) > $TMPDIR/h-head.txt
echo "files: base $(wc -l < $TMPDIR/h-base.txt), HEAD $(wc -l < $TMPDIR/h-head.txt); .js: $(grep -c '\.js$' $TMPDIR/h-head.txt); .d.ts: $(grep -c '\.d\.ts$' $TMPDIR/h-head.txt); maps: $(grep -c '\.map$' $TMPDIR/h-head.txt)"
echo "--- paths only in one of the two builds:"; diff <(awk '{print $2}' $TMPDIR/h-base.txt) <(awk '{print $2}' $TMPDIR/h-head.txt); echo "(end)"
echo "--- paths whose content differs:"
join -j 2 <(sort -k2 $TMPDIR/h-base.txt) <(sort -k2 $TMPDIR/h-head.txt) | awk '$2 != $3 {print $1}'
echo "(end)"
echo "--- the emitted JS diff, utils/gemini-helper.js:"; diff -u $K/dist-base/utils/gemini-helper.js $K/dist/utils/gemini-helper.js | cut -c1-230
echo "--- the emitted JS diff, llm/api/gemini-llm.js:"; diff -u $K/dist-base/llm/api/gemini-llm.js $K/dist/llm/api/gemini-llm.js | cut -c1-230
echo "--- the emitted d.ts diff, utils/gemini-helper.d.ts:"; diff -u $K/dist-base/utils/gemini-helper.d.ts $K/dist/utils/gemini-helper.d.ts | cut -c1-230
echo "--- the emitted d.ts diff, llm/api/gemini-llm.d.ts:"; diff -u $K/dist-base/llm/api/gemini-llm.d.ts $K/dist/llm/api/gemini-llm.d.ts | cut -c1-230; echo "(end; empty = identical)"
echo "--- HEAD dist: any import of the llm folder inside dist/utils: $(grep -rn "/llm/" $K/dist/utils --include=*.js --include=*.d.ts | wc -l) lines (0 = none); base build: $(grep -rn "/llm/" $K/dist-base/utils --include=*.js --include=*.d.ts | wc -l) lines"
grep -rn "/llm/" $K/dist-base/utils --include=*.js --include=*.d.ts | cut -c1-200
