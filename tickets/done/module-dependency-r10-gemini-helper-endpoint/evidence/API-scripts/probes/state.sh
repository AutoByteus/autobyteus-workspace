set -u
BASE=1100d70291c82896d3e051a2c9c9ba0439d86be2
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "base $BASE present in the clone: $(git cat-file -t $BASE)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-ts/node_modules autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-sdk-contracts/dist autobyteus-application-backend-sdk/dist autobyteus-application-frontend-sdk/dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "product tree equals the implementer's last product commit 735c89f767 (files differing outside tickets/): $(git diff --name-only 735c89f767 HEAD -- . ':!tickets' | wc -l)"
echo "--- product diff against the base (non-ticket), with renames:"; git diff -M --name-status $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (all product):"; git diff -M --shortstat $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (src only):"; git diff --shortstat $BASE..HEAD -- autobyteus-ts/src
echo "--- commits base..HEAD:"; git log --format='%h %an %s' $BASE..HEAD | cut -c1-140
