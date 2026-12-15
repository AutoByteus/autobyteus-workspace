set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0="*"
BASE=21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019
echo "HEAD $(git rev-parse HEAD); detached: $(git rev-parse --abbrev-ref HEAD)"
echo "tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo "untracked entries (build output only is expected):"; git status --porcelain | sed 's/^/  /'
echo "untracked source or test paths under autobyteus-server-ts/src or tests (must be 0): $(git status --porcelain | grep -E '^\?\? autobyteus-server-ts/(src|tests)/' | wc -l)"
echo "product diff against the base (non-ticket): $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l) path(s): $(git diff --name-only $BASE HEAD -- . ':!tickets' | tr '\n' ' ')"
echo "source diff against the base: $(git diff --name-only $BASE HEAD -- autobyteus-server-ts/src | wc -l) path(s)"
echo "stray scratch files left by my probes in the tests folder (zz-*): $(find autobyteus-server-ts/tests -name 'zz-*' | wc -l)"
echo "the machine's /.dockerenv untouched: $(ls -la --time-style=long-iso /.dockerenv)"
