#!/bin/bash
# autobyteus-944 lab (root): the tailscale0 interfaces carry traffic, as a tailnet does: WireGuard peers between a, b, c.
# The two LANs are routed to each other for the tunnel's UDP port only.
set -euo pipefail
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends wireguard-tools >/dev/null
declare -A ip=([a]=100.64.0.1 [b]=100.64.0.2 [c]=100.64.0.3) lan=([a]=10.77.0.11 [b]=10.77.0.12 [c]=10.88.0.13)
W=$(mktemp -d); chmod 700 $W
for n in a b c; do wg genkey > $W/$n.key; wg pubkey < $W/$n.key > $W/$n.pub; done
for n in a b c; do
  ip netns exec $n wg set tailscale0 private-key $W/$n.key listen-port 51820
  for p in a b c; do
    [ $p = $n ] && continue
    ip netns exec $n wg set tailscale0 peer $(cat $W/$p.pub) allowed-ips ${ip[$p]}/32 endpoint ${lan[$p]}:51820 persistent-keepalive 5
    ip netns exec $n ip route replace ${ip[$p]}/32 dev tailscale0 src ${ip[$n]}
  done
done
rm -rf $W
iptables -P FORWARD DROP
for d in "--dport 51820" "--sport 51820"; do iptables -C FORWARD -p udp $d -j ACCEPT 2>/dev/null || iptables -I FORWARD -p udp $d -j ACCEPT; done
sysctl -qw net.ipv4.ip_forward=1
sleep 6
for n in a b c; do for p in a b c; do [ $p = $n ] && continue; printf '%s -> %s over the tunnel: ' $n ${ip[$p]}; ip netns exec $n ping -c1 -W2 -q ${ip[$p]} >/dev/null && echo ok || echo FAIL; done; done
printf 'a -> c by its office LAN address (must fail, only the tunnel crosses): '; ip netns exec a timeout 3 ping -c1 -W2 -q 10.88.0.13 >/dev/null 2>&1 && echo REACHED || echo unreachable
