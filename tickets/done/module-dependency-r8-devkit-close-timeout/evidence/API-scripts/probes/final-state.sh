set -u
echo "HEAD=$(git rev-parse HEAD)"
echo "tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo "untracked entries (build output and test debris only): $(git status --porcelain | grep -c '^??')"
git status --porcelain | grep '^??' | sed -E 's#/.*##' | sort | uniq -c | head -5
echo "untracked devkit paths: $(git status --porcelain | grep '^??' | grep -c 'autobyteus-application-devkit')"
echo "product diff against the base (non-ticket): $(git diff --name-only 0de9c32a7c04ade59cd30a387ae02a91406ffc99 HEAD -- . ':!tickets' | wc -l) paths (the four planned)"
echo "processes with a cwd under the starter folder or the clone's apps: $(for p in /proc/[0-9]*; do c=$(readlink $p/cwd 2>/dev/null); case "$c" in */starter-real*|*/applications/*) echo $p;; esac; done | wc -l)"
