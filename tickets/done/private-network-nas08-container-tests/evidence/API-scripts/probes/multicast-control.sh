echo "interfaces up in this namespace: $(ip -o link show up | cut -d: -f2 | xargs)"
echo "lo flags: $(ip -o link show lo | sed -E 's/.*(<[^>]*>).*/\1/')   MULTICAST flag present: $(ip -o link show lo | grep -c MULTICAST) (0 = none)"
echo "mDNS group route (224.0.0.251) usable: $(ip route get 224.0.0.251 2>&1 | head -1)"
echo "the test passes a plain { state() } stub as 'visibility' (it never constructs NodeVisibility): $(grep -c 'new NodeVisibility' autobyteus-server-ts/tests/integration/private-network/local-network-mdns.integration.test.ts) NodeVisibility constructions in the test (0 = none)"
