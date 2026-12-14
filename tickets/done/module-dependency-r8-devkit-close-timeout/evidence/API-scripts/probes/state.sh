set -u
BASE=0de9c32a7c04ade59cd30a387ae02a91406ffc99
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "base $BASE present in the clone: $(git cat-file -t $BASE)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-application-devkit/node_modules autobyteus-application-devkit/dist autobyteus-application-devkit/.tmp-tests autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-sdk-contracts/dist autobyteus-application-backend-sdk/dist autobyteus-application-frontend-sdk/dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "the moved module: old path src/development/close-within-timeout.ts $(test -e autobyteus-application-devkit/src/development/close-within-timeout.ts && echo PRESENT || echo absent); new path src/engine/close-within-timeout.ts $(test -e autobyteus-application-devkit/src/engine/close-within-timeout.ts && echo present || echo ABSENT)"
echo "--- product diff against the base (non-ticket), with renames:"; git diff -M --name-status $BASE..HEAD -- . ':!tickets'
echo "--- shortstat:"; git diff -M --shortstat $BASE..HEAD -- . ':!tickets'
