set -u
BASE=1100d70291c82896d3e051a2c9c9ba0439d86be2; HEADSHA=c99476756515eceb44732f53150971c1d4168a02
K=autobyteus-ts
back() { git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
cd $K
echo "=== HEAD: tsc -p tsconfig.json --noEmit (src + tests; the core has no test type gate: its errors pre-exist)"
./node_modules/.bin/tsc -p tsconfig.json --noEmit > $TMPDIR/tsc-head.out 2>&1; echo "exit $?"
grep -E "error TS" $TMPDIR/tsc-head.out | sort > $TMPDIR/tsc-head.txt; echo "error lines at HEAD: $(wc -l < $TMPDIR/tsc-head.txt); in src/: $(grep -c '^src/' $TMPDIR/tsc-head.txt); in tests/: $(grep -c '^tests/' $TMPDIR/tsc-head.txt)"
echo "error lines in the five product files at HEAD: $(grep -c -E 'src/utils/gemini-helper|src/llm/api/gemini-llm\.ts|gemini-llm-helper-transport|llm-endpoint-requests|tests/unit/utils/gemini-helper' $TMPDIR/tsc-head.txt)"
cd ..
git checkout -q --detach $BASE; echo "=== BASE $(git rev-parse HEAD)"
cd $K
./node_modules/.bin/tsc -p tsconfig.json --noEmit > $TMPDIR/tsc-base.out 2>&1; echo "exit $?"
grep -E "error TS" $TMPDIR/tsc-base.out | sort > $TMPDIR/tsc-base.txt; echo "error lines at base: $(wc -l < $TMPDIR/tsc-base.txt); in src/: $(grep -c '^src/' $TMPDIR/tsc-base.txt); in tests/: $(grep -c '^tests/' $TMPDIR/tsc-base.txt)"
echo "=== diff of the sorted error lines (base vs HEAD)"
diff $TMPDIR/tsc-base.txt $TMPDIR/tsc-head.txt; echo "diff exit $? (0 = identical)"
echo "unused-locals sweep over the two touched src files (tsc --noEmit --noUnusedLocals --noUnusedParameters, only lines naming them), HEAD:"
cd ..; git checkout -q --detach $HEADSHA; cd $K
./node_modules/.bin/tsc -p tsconfig.json --noEmit --noUnusedLocals --noUnusedParameters 2>&1 | grep -E "src/utils/gemini-helper|src/llm/api/gemini-llm\.ts" ; echo "(none above = no unused import/local in the two touched files)"
