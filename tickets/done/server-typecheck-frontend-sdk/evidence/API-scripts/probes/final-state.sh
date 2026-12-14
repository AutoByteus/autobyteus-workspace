set -u
echo "HEAD=$(git rev-parse HEAD)"
echo "tracked changes after all cases: $(git status --porcelain --untracked-files=no | wc -l)"
echo "git diff --stat (must be empty):"; git diff --stat
echo "untracked (build outputs of the cases, not in the commit):"; git status --porcelain | grep '^??' | cut -c1-100
echo "probe leftovers: $(git status --porcelain | grep -c zz-api07)"
echo "git diff b8485fcf1b..HEAD --name-only outside tickets: $(git diff --name-only b8485fcf1b..HEAD -- ':!tickets' | tr '\n' ' ')"
