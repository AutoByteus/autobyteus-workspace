set -u
W=/home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk
D=/tmp/98fu1-imp-P5Tdrt4p
. $D/lib
export D
CW=$D/fresh
cd $CW
git fetch -q origin codex/server-typecheck-frontend-sdk
git checkout -q $(cat $D/product-commit-final)
echo "clone at $(git rev-parse --short=10 HEAD)"
run IMP-06-sdk-entries iso env D=$D sh $D/entries.sh || true
run IMP-07-web-typecheck iso pnpm -C autobyteus-web typecheck || true
run IMP-08-licensing iso python3 scripts/check_licensing.py || true
run IMP-09-hygiene iso python3 scripts/check_repository_artifact_hygiene.py || true
run IMP-10-module-cycles iso pnpm check:module-cycles --base $B || true
run IMP-11-package-contents iso pnpm -C autobyteus-server-ts exec vitest run tests/architecture/build-release/server-package-contents.test.ts --no-watch || true
echo STEP3-DONE
