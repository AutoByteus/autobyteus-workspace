set -u
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
F=tests/unit/agent-package-definitions/unreadable-package-root.test.ts
HEADSHA=$(git rev-parse HEAD)
trap 'git checkout -q -- autobyteus-server-ts; echo "reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l); HEAD $(git rev-parse HEAD)"' EXIT
echo "=== environment: uid $(id -u), $(grep CapEff /proc/self/status), HEAD $HEADSHA"
python3 -I /tmp/api109r14/probes/record.py || exit 3
export NODE_API109_LOG=$TMPDIR/rec.log; rm -f $NODE_API109_LOG
pnpm -C autobyteus-server-ts exec vitest run $F --no-watch --reporter=verbose 2>&1 | grep -a -E "✓|×|Test Files|Tests |Error" | sed -E 's/ [0-9]+ms$//' | cut -c1-200
echo; echo "=== recording (test name | event) ==="
sed -E 's#/[^ ]*/apar-unreadable-[A-Za-z0-9]+#<base>#g; s#unreadable-package-root.test.ts > ##' $NODE_API109_LOG | cut -c1-220
