set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
BASE=21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019
HEADSHA=$(git rev-parse HEAD)
trap 'git checkout -q --detach '"$HEADSHA"'; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
echo "=== environment: uid $(id -u), $(grep CapEff /proc/self/status)"
echo "file identical at the tip and HEAD: $(git diff --quiet $BASE $HEADSHA -- autobyteus-server-ts/tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts && echo yes || echo NO)"
git checkout -q --detach $BASE; echo "HEAD now $(git rev-parse HEAD) (the tip)"
pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts --no-watch --reporter=verbose 2>&1 | grep -a -E "^\s*(×|↓)|Test Files|Tests |AssertionError|expected" | sed -E 's/^\s+//; s/ [0-9]+ms$//' | cut -c1-230
