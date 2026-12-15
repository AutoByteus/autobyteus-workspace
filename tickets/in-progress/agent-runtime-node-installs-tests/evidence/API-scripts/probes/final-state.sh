set -u
BASE=e6a31694c938ad2eb11b6416fc85313342c0f71c
echo "HEAD $(git rev-parse HEAD); detached: $(git rev-parse --abbrev-ref HEAD)"
echo "tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo "untracked entries (build output only is expected):"; git status --porcelain | sed 's/^/  /'
echo "untracked source or test paths under autobyteus-server-ts/src or tests (must be 0): $(git status --porcelain | grep -E '^\?\? autobyteus-server-ts/(src|tests)/' | wc -l)"
echo "product diff against the base (non-ticket): $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l) path(s): $(git diff --name-only $BASE HEAD -- . ':!tickets' | tr '\n' ' ')"
echo "source diff against the base: $(git diff --name-only $BASE HEAD -- autobyteus-server-ts/src | wc -l) path(s)"
echo "stray scratch files left by my probes in the tests folder (zz-*): $(find autobyteus-server-ts/tests -name 'zz-*' | wc -l)"
echo "the machine's /.dockerenv untouched: $(ls -la --time-style=long-iso /.dockerenv)"
