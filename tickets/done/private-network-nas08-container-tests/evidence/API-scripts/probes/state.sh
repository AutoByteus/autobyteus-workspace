set -u
BASE=81bc988980ce46447d3f459b7851a5b041da470b
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "base $BASE present in the clone: $(git cat-file -t $BASE)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-sdk-contracts/dist autobyteus-application-backend-sdk/dist autobyteus-application-frontend-sdk/dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "product tree equals the implementer's only product commit 0529a7fe98 (files differing outside tickets/): $(git diff --name-only 0529a7fe98 HEAD -- . ':!tickets' | wc -l)"
echo "--- product diff against the base (non-ticket), with renames:"; git diff -M --name-status $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (all product):"; git diff -M --shortstat $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (src only; empty = none):"; git diff --shortstat $BASE..HEAD -- autobyteus-server-ts/src
echo "--- commits base..HEAD:"; git log --format='%h %an %s' $BASE..HEAD | cut -c1-150
echo "--- the machine marker the container test reads (the file is not touched by me):"; ls -la /.dockerenv
