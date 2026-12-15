set -u
# API-04b: the same module-cycle counts at the tip itself (detached), to show the +1 edges at depth 2 and 3 are the tip's, not this ticket's
BASE=21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019
HEADSHA=$(git rev-parse HEAD)
trap 'git checkout -q --detach '"$HEADSHA"'; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
git update-ref refs/remotes/origin/personal $BASE
git checkout -q --detach $BASE; echo "HEAD now $(git rev-parse HEAD) (the tip)"
pnpm check:module-cycles --ticket 2>&1 | grep -E "autobyteus-server-ts/src:|total pairs|new reciprocal|result:"
git checkout -q --detach $HEADSHA; echo "HEAD now $(git rev-parse HEAD)"
pnpm check:module-cycles --ticket 2>&1 | grep -E "autobyteus-server-ts/src:|total pairs|new reciprocal|result:"
