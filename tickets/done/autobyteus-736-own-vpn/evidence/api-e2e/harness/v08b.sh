#!/usr/bin/env bash
# V08b: the VPN-client half of NAS-66 again, after b re-handshakes with the hub (a's wg0 was rebuilt in V06/V07, so the
# hub had no endpoint for b until b's next handshake: c's earlier EHOSTUNREACH was the hub's ICMP, not b's admission).
set -euo pipefail
cx() { docker exec "$1" bash -c "$2"; }
c() { docker exec "$1" node /tools/c.mjs "${@:2}"; }
ev() { echo "API736-V $*"; }
HUB="$(docker exec wg736-a cat /root/wg.pub)"
ev "V08b a's peers before: $(cx wg736-a 'wg show wg0 endpoints | awk "{print \$2}" | tr "\n" " "')"
ev "V08b split tunnel, c->b over WireGuard before b re-handshakes: $(c wg736-c status http://10.77.0.2:8000)"
cx wg736-b 'ping -c2 -W3 10.77.0.1 >/dev/null && echo b-reaches-hub || echo b-not-yet'
ev "V08b split tunnel, c->b over WireGuard after b re-handshakes: $(c wg736-c status http://10.77.0.2:8000)"
cx wg736-b "wg set wg0 peer $HUB allowed-ips 0.0.0.0/0 && ip route add default dev wg0 table 51820 && ip rule add not fwmark 51820 table 51820 priority 100 && ip rule add table main suppress_prefixlength 0 priority 99 && wg set wg0 fwmark 51820"
sleep 4
ev "V08b b vpn in a full tunnel $(c wg736-b gql '{ privateNetwork { vpn { state inUse { address range } } } }')"
ev "V08b full tunnel, c->b over WireGuard (10.77.0.2): $(c wg736-c status http://10.77.0.2:8000)"
ev "V08b full tunnel, c->b over the Docker LAN: $(c wg736-c status http://$(docker inspect -f '{{(index .NetworkSettings.Networks "wg736-net").IPAddress}}' wg736-b):8000)"
cx wg736-b "ip rule del priority 99; ip rule del priority 100; ip route del default dev wg0 table 51820; wg set wg0 fwmark 0 peer $HUB allowed-ips 10.77.0.0/24"
