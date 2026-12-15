set -u
T=tests/unit/private-network/private-network-resolver.test.ts
echo "--- the container marker in this namespace: /.dockerenv exists: $(test -e /.dockerenv && echo yes || echo no)"
echo "--- the detection (src/server-addressing/runs-in-container.ts):"; grep -n "existsSync\|cached" autobyteus-server-ts/src/server-addressing/runs-in-container.ts
echo "--- the rule that uses it (src/private-network/private-network-role.ts):"; grep -n "runsInContainer" autobyteus-server-ts/src/private-network/private-network-role.ts | head -4
echo "--- the test composes the real private network with the real detection (tests/unit/private-network/private-network-resolver.test.ts):"; grep -n "runs-in-container\|runsInContainer" autobyteus-server-ts/$T | head -4
echo "=== A: the resolver test file as it is (expect the two NAS-08 failures)"
pnpm -C autobyteus-server-ts exec vitest run $T --no-watch --reporter=verbose 2>&1 | grep -E "^\s*(✓|×) |Test Files|Tests  " | sed -E 's/ [0-9]+ms$//' | cut -c1-210
echo "=== B: the same file with fs.existsSync('/.dockerenv') answering false (diagnostic preload via NODE_OPTIONS; nothing in the repo is changed)"
NODE_OPTIONS="--require /tmp/api106r11/probes/no-dockerenv.cjs" pnpm -C autobyteus-server-ts exec vitest run $T --no-watch --reporter=verbose 2>&1 | grep -E "^\s*(✓|×) |Test Files|Tests  " | sed -E 's/ [0-9]+ms$//' | cut -c1-210
echo "tracked changes after: $(git status --porcelain --untracked-files=no | wc -l)"
