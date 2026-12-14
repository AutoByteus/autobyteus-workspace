set -u
BASE=5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "base $BASE present in the clone: $(git cat-file -t $BASE)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-ts/node_modules autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-sdk-contracts/dist autobyteus-application-backend-sdk/dist autobyteus-application-frontend-sdk/dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "product tree equals the implementer's last product commit e846f0ec03 (files differing outside tickets/): $(git diff --name-only e846f0ec03 HEAD -- . ':!tickets' | wc -l)"
echo "--- product diff against the base (non-ticket), with renames:"; git diff -M --name-status $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (all product):"; git diff -M --shortstat $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (src only):"; git diff --shortstat $BASE..HEAD -- autobyteus-server-ts/src
echo "--- commits base..HEAD:"; git log --format='%h %an %s' $BASE..HEAD | cut -c1-140
