set -u
W=/home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk
D=/tmp/98fu1-imp-P5Tdrt4p
. $D/lib
CW=$D/base
cd $CW
loadcheck
run IMP-01a-base-install iso pnpm install --offline --frozen-lockfile --store-dir /root/.local/share/pnpm/store || true
run IMP-01b-base-typecheck iso sh $D/gate.sh || true
echo STEP1-DONE
