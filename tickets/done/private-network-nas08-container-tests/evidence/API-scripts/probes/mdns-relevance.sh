set -u
M=autobyteus-server-ts/tests/integration/private-network/local-network-mdns.integration.test.ts
echo "imports of the changed test file, of runs-in-container or of the composition in the mDNS test (0 = none): $(grep -c -E 'private-network-resolver|runs-in-container|private-network-composition' $M)"
echo "its imports:"; grep -n -E "^import" $M | cut -c1-200
