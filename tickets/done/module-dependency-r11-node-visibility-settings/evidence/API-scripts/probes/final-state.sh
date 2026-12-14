set -u
BASE=5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2
echo "HEAD=$(git rev-parse HEAD)"
echo "tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo "untracked entries (build output and test debris only): $(git status --porcelain | grep -c '^??')"
git status --porcelain | grep '^??' | sed -E 's#/[^/]*$##' | sort | uniq -c | head -12
echo "untracked source/test paths under autobyteus-server-ts/src or tests (must be 0): $(git status --porcelain | grep '^??' | grep -E 'autobyteus-server-ts/(src|tests/(unit|e2e|integration))' | wc -l)"
echo "dist-base left behind (removed by the cleanup step): $(ls -d autobyteus-server-ts/dist-base autobyteus-server-ts/dist-head 2>/dev/null | tr '\n' ' ')"
echo "product diff against the base (non-ticket): $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l) paths (the two planned)"
echo "source diff against the base: $(git diff --name-only $BASE HEAD -- autobyteus-server-ts/src | tr '\n' ' ')"
echo "node-visibility.js in dist: $(sha256sum autobyteus-server-ts/dist/private-network/node-visibility.js | cut -c1-64) (expected d7c9d3d76950cfb1dc616e5f0b9c1b36976b59752505d563aac58071ad26bacd)"
echo "processes with a cwd under the sandbox (excluding this probe): $(for p in /proc/[0-9]*; do c=$(readlink $p/cwd 2>/dev/null); case "$c" in /tmp/api106r11/*) [ "$(basename $p)" != "$$" ] && tr '\0' ' ' < $p/cmdline | grep -v -q 'final-state.sh' && echo $p;; esac; done | wc -l)"
