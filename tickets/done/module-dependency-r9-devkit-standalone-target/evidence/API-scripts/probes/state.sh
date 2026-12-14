set -u
BASE=2bd95c6998750fdf118f10490f58db23273f50f1
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "base $BASE present in the clone: $(git cat-file -t $BASE)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-application-devkit/node_modules autobyteus-application-devkit/dist autobyteus-application-devkit/.tmp-tests autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-sdk-contracts/dist autobyteus-application-backend-sdk/dist autobyteus-application-frontend-sdk/dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "product tree equals the implementer product commit 094187f893 (files differing outside tickets/): $(git diff --name-only 094187f893 HEAD -- . ':!tickets' | wc -l)"
echo "resolver file present: $(test -e autobyteus-application-devkit/src/standalone/standalone-application-target.ts && echo yes || echo NO)"
echo "--- product diff against the base (non-ticket), with renames:"; git diff -M --name-status $BASE..HEAD -- . ':!tickets'
echo "--- shortstat:"; git diff -M --shortstat $BASE..HEAD -- . ':!tickets'
