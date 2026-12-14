set -u
BASE=2bd95c6998750fdf118f10490f58db23273f50f1; HEADSHA=655c6c05bd81de64a19e734174951feda9fd465d
K=autobyteus-application-devkit; D=$K/dist/standalone/standalone-application-target.d.ts
cp $D $TMPDIR/dts-head.txt
back() { rm -rf $K/dist $K/.tmp-tests; git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
rm -rf $K/dist; git checkout -q --detach $BASE; echo "detached at $(git rev-parse HEAD)"
pnpm -C $K build > $TMPDIR/b.out 2>&1; echo "devkit build at base exit $?"
cp $D $TMPDIR/dts-base.txt
echo "=== diff base -> HEAD of the emitted standalone-application-target.d.ts (the whole difference):"
diff $TMPDIR/dts-base.txt $TMPDIR/dts-head.txt; echo "diff exit $? (1 = differences, listed above)"
echo "=== the base d.ts lines that mention development:"; grep -n development $TMPDIR/dts-base.txt
