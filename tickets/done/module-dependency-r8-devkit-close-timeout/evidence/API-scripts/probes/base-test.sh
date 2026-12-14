set -u
BASE=0de9c32a7c04ade59cd30a387ae02a91406ffc99; HEADSHA=62483d16e6d972849215e1e9ce6f0de3f208a626
K=autobyteus-application-devkit
back() { rm -rf $K/dist $K/.tmp-tests; git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
rm -rf $K/dist $K/.tmp-tests
git checkout -q --detach $BASE; echo "detached at $(git rev-parse HEAD)"
echo "base has the new module? $(test -e $K/src/engine/close-within-timeout.ts && echo YES || echo no)"
echo "=== pnpm -C $K test   (at the base)"
pnpm -C $K test > $TMPDIR/base-test.out 2>&1; echo "devkit test at base exit $?"
cp $TMPDIR/base-test.out $TMPDIR/base-test.keep
grep -E "^# (tests|suites|pass|fail|cancelled|skipped|todo)" $TMPDIR/base-test.out
echo "--- not ok lines: $(grep -c -E '^\s*not ok' $TMPDIR/base-test.out)"
grep -E "^\s*(ok|not ok) [0-9]+ - " $TMPDIR/base-test.out | sed -E 's/^\s*(ok|not ok) [0-9]+ - //; s/ # .*$//' | sort > $TMPDIR/names-base.txt
echo "test names at base: $(wc -l < $TMPDIR/names-base.txt)"
echo "=== pack list at the base"
bash /tmp/api101r8/probes/pack-list.sh base 2>&1 | grep -E "tarball|files in|close-within|development-process|package.json fields"
cp $TMPDIR/base-test.out /tmp/api101r8/gate/base-test.out
