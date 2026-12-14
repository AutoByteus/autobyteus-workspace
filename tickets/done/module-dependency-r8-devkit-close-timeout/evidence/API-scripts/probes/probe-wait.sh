set -u
BASE=0de9c32a7c04ade59cd30a387ae02a91406ffc99; HEADSHA=62483d16e6d972849215e1e9ce6f0de3f208a626
K=autobyteus-application-devkit; R=$PWD
back() { rm -rf $K/dist; git checkout -q --detach $HEADSHA; pnpm -C $K build > /dev/null 2>&1; echo "returned to $(git rev-parse HEAD), dist rebuilt at HEAD; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
echo "=== at HEAD $(git rev-parse HEAD) (dist built from HEAD: $(test -f $K/dist/engine/close-within-timeout.js && echo has engine/close-within-timeout.js))"
node /tmp/api101r8/probes/probe-wait-driver.mjs $R | tee $TMPDIR/probe-head.jsonl
rm -rf $K/dist; git checkout -q --detach $BASE; pnpm -C $K build > /dev/null 2>&1
echo; echo "=== at the base $(git rev-parse HEAD) (dist built from the base: $(test -f $K/dist/engine/close-within-timeout.js && echo HAS-NEW-MODULE || echo no engine/close-within-timeout.js))"
node /tmp/api101r8/probes/probe-wait-driver.mjs $R | tee $TMPDIR/probe-base.jsonl
echo; echo "=== comparison (every line except the 'runs:' summary)"
diff <(grep '^{' $TMPDIR/probe-head.jsonl) <(grep '^{' $TMPDIR/probe-base.jsonl) && echo "IDENTICAL: 9 scenario/signal outcomes equal at HEAD and base"
