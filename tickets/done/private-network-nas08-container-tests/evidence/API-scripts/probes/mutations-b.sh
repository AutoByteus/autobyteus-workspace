set -u
T=autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts
COMP=autobyteus-server-ts/src/compositions/private-network-composition.ts
git checkout -q -- autobyteus-server-ts
echo "=== M7 again, with its error text: the mock factory has no runsInContainer export"
python3 /tmp/api107r12/probes/mutate.py "$T" "({ runsInContainer: () => false })" "({})" || exit 1
pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network/private-network-resolver.test.ts --no-watch --reporter=verbose 2>&1 | grep -E "Error|export|FAIL|Test Files|Tests " | sed -E 's/^\s+//' | sort -u | head -8 | cut -c1-260
git checkout -q -- autobyteus-server-ts; echo "reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
echo
echo "=== S3 again against every unit file that reaches the private-network composition or the role (git grep: resolver, role, provider-switch, peer-connector) and the whole private-network unit folder"
python3 /tmp/api107r12/probes/mutate.py "$COMP" 'hostVpns: () => readHostVpns(), runsInContainer, changed });' 'hostVpns: () => readHostVpns(), changed });' || exit 1
git diff -U0 -- $COMP | grep -E '^[-+][^-+]' | cut -c1-200
pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network tests/unit/remote-collaboration/remote-collaboration/peer-connector.test.ts --no-watch 2>&1 | grep -E "Test Files|Tests |×|FAIL" | sed -E 's/^\s+//' | cut -c1-220
git checkout -q -- autobyteus-server-ts; echo "reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
