set -u
W=/home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk
D=/tmp/98fu1-imp-P5Tdrt4p
. $D/lib
export D
rm -rf $D/fresh
git clone -q --no-local "$W" $D/fresh
git -C $D/fresh checkout -q $(cat $D/product-commit)
CW=$D/fresh
cd $CW
echo "clone at $(git rev-parse --short=10 HEAD)"
ST="--store-dir /root/.local/share/pnpm/store"
run IMP-02a-fresh-install iso pnpm install --offline --frozen-lockfile $ST || true
run IMP-02b-fresh-typecheck iso sh $D/gate.sh || true
run IMP-03-probe-misuse iso env D=$D sh $D/probe.sh || true
run IMP-04a-sdk-build iso pnpm --filter @autobyteus/application-frontend-sdk build || true
run IMP-04b-built-typecheck iso sh $D/gate.sh || true
run IMP-05-resolution iso env D=$D sh $D/trace.sh || true
echo STEP2-DONE
