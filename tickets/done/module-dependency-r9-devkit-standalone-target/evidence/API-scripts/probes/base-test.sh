set -u
BASE=2bd95c6998750fdf118f10490f58db23273f50f1; HEADSHA=655c6c05bd81de64a19e734174951feda9fd465d
K=autobyteus-application-devkit
back() { rm -rf $K/dist $K/.tmp-tests; git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
rm -rf $K/dist $K/.tmp-tests
git checkout -q --detach $BASE; echo "detached at $(git rev-parse HEAD)"
echo "base resolver imports from development? $(grep -c "development/" $K/src/standalone/standalone-application-target.ts) (1 = yes, the type import)"
echo "=== pnpm -C $K test   (at the base)"
pnpm -C $K test > $TMPDIR/base-test.out 2>&1; echo "devkit test at base exit $?"
cp $TMPDIR/base-test.out /tmp/api103r9/gate/base-test.out 2>/dev/null || true
grep -E "^# (tests|suites|pass|fail|cancelled|skipped|todo)" $TMPDIR/base-test.out
echo "--- not ok lines: $(grep -c -E '^\s*not ok' $TMPDIR/base-test.out)"
grep -E "^\s*(ok|not ok) [0-9]+ - " $TMPDIR/base-test.out | sed -E 's/^\s*(ok|not ok) [0-9]+ - //; s/ # .*$//' | sort > $TMPDIR/names-base.txt
echo "test names at base: $(wc -l < $TMPDIR/names-base.txt)"
echo "=== emit hashes of the base build (the devkit test script builds before it tests)"
bash /tmp/api103r9/probes/emit-hash.sh $TMPDIR/emit-base.txt
cp $TMPDIR/emit-base.txt $TMPDIR/emit-base.keep; cp $TMPDIR/emit-base.txt.maps $TMPDIR/emit-base.maps.keep
echo "=== pack list at the base"
bash /tmp/api103r9/probes/pack-list.sh base 2>&1 | grep -E "tarball|files in|standalone-application-target|package.json fields"
