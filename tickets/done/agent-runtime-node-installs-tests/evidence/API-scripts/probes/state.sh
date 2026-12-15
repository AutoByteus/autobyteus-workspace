set -u
BASE=e6a31694c938ad2eb11b6416fc85313342c0f71c
FX=autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "base $BASE present in the clone: $(git cat-file -t $BASE)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-sdk-contracts/dist autobyteus-application-backend-sdk/dist autobyteus-application-frontend-sdk/dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "product tree equals the implementer's only product commit a73084b7e9 (files differing outside tickets/): $(git diff --name-only a73084b7e9 HEAD -- . ':!tickets' | wc -l)"
echo "--- product diff against the base (non-ticket), with renames:"; git diff -M --name-status $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (all product):"; git diff -M --shortstat $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (src only; empty = none):"; git diff --shortstat $BASE..HEAD -- autobyteus-server-ts/src
echo "--- the product diff itself:"; git diff -U1 $BASE..HEAD -- $FX
echo "--- commits base..HEAD:"; git log --format='%h %an %s' $BASE..HEAD | cut -c1-150
echo "--- files the commits change outside tickets/, per commit:"; for c in $(git rev-list --reverse $BASE..HEAD); do echo "$(git log -1 --format=%h $c): $(git diff-tree --no-commit-id --name-only -r $c -- . ':!tickets' | tr '\n' ' ')"; done
echo "--- the machine marker (container) is read-only for me: $(ls -la /.dockerenv)"
