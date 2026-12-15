set -u
BASE=21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019
U=autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts
R=autobyteus-server-ts/tests/unit/computers/computer-folder-refusals.test.ts
echo "HEAD=$(git rev-parse HEAD)"; echo "branch: $(git rev-parse --abbrev-ref HEAD)"
echo "base $BASE present in the clone: $(git cat-file -t $BASE); the base is an ancestor of HEAD: $(git merge-base --is-ancestor $BASE HEAD && echo yes || echo NO)"
echo "git status --porcelain --ignored lines: $(git status --porcelain --ignored | wc -l)"
for x in node_modules autobyteus-ts/dist autobyteus-server-ts/dist autobyteus-application-sdk-contracts/dist autobyteus-application-backend-sdk/dist autobyteus-application-frontend-sdk/dist .gitmodules; do if [ -e "$x" ]; then echo "PRESENT $x"; else echo "absent  $x"; fi; done
echo "product tree equals the implementer's merge commit 837f5d521d (files differing outside tickets/): $(git diff --name-only 837f5d521d HEAD -- . ':!tickets' | wc -l)"
echo "--- product diff against the base (non-ticket), with renames:"; git diff -M --name-status $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (all product):"; git diff -M --shortstat $BASE..HEAD -- . ':!tickets'
echo "--- shortstat (src only; empty = none):"; git diff --shortstat $BASE..HEAD -- autobyteus-server-ts/src
echo "--- the refusals file is the base's: $(git diff --name-only $BASE HEAD -- $R | wc -l) difference(s) (0 = identical)"
echo "--- commits base..HEAD:"; git log --format='%h %an %s' $BASE..HEAD | cut -c1-150
echo "--- the commits that change a path outside tickets/ (first-parent walk of the non-merge commits):"; for c in $(git rev-list --reverse --no-merges $BASE..HEAD); do f=$(git diff-tree --no-commit-id --name-only -r $c -- . ':!tickets' | tr '\n' ' '); [ -n "$f" ] && echo "$(git log -1 --format=%h $c): $f"; done
echo "--- the merge commit of the tip: $(git log -1 --format='%h %p %s' 837f5d521d | cut -c1-120)"
echo "--- the machine: uid $(id -u), CapEff $(grep CapEff /proc/self/status | cut -f2)"
