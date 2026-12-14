set -u
BASE=1100d70291c82896d3e051a2c9c9ba0439d86be2
echo "HEAD=$(git rev-parse HEAD)"
echo "tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo "untracked entries (build output and test debris only): $(git status --porcelain | grep -c '^??')"
git status --porcelain | grep '^??' | sed -E 's#/[^/]*$##' | sort | uniq -c | head -8
echo "untracked autobyteus-ts source/test paths (must be 0): $(git status --porcelain | grep '^??' | grep -E 'autobyteus-ts/(src|tests)' | wc -l)"
echo "autobyteus-ts/dist-base and dist-mut left behind: $(ls -d autobyteus-ts/dist-base autobyteus-ts/dist-mut 2>/dev/null | tr '\n' ' ')(dist-base is removed by the cleanup step)"
echo "product diff against the base (non-ticket): $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l) paths (the five planned)"
echo "source diff against the base: $(git diff --name-only $BASE HEAD -- autobyteus-ts/src | tr '\n' ' ')"
echo "processes with a cwd under the sandbox clone: $(for p in /proc/[0-9]*; do c=$(readlink $p/cwd 2>/dev/null); case "$c" in /tmp/api105r10/*) echo $p;; esac; done | wc -l) (this probe's own shell counts as 1)"
