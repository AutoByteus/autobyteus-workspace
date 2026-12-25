#!/bin/bash
# autobyteus-944 lab: "computers" as network namespaces inside this throwaway VM. Run as root.
# Two LANs that are not routed to each other: br-home 10.77.0.0/24, br-office 10.88.0.0/24 (invented subnets).
# tailscale0 (a WireGuard-type interface: no MAC) is created BEFORE the LAN interface, so it is listed first.
set -euo pipefail
id lab >/dev/null 2>&1 || useradd -m -u 1500 -s /bin/bash lab
sysctl -qw net.ipv4.ip_forward=0
sysctl -qw net.bridge.bridge-nf-call-iptables=0 2>/dev/null || true
for b in home:10.77.0.1 office:10.88.0.1; do
  n=br-${b%%:*}
  ip link show $n >/dev/null 2>&1 && continue
  ip link add $n type bridge mcast_snooping 0
  ip addr add ${b##*:}/24 dev $n
  ip link set $n up
done
computer() { # name lan-bridge lan-address gateway tailnet-address
  ip netns add $1
  ip netns exec $1 ip link set lo up
  if [ -n "$5" ]; then
    ip netns exec $1 ip link add tailscale0 type wireguard
    ip netns exec $1 ip addr add $5/32 dev tailscale0
    ip netns exec $1 ip link set tailscale0 up
  fi
  ip link add v-$1 type veth peer name p-$1
  ip link set p-$1 netns $1
  ip netns exec $1 ip link set p-$1 name eth0
  ip link set v-$1 master br-$2
  ip link set v-$1 up
  ip netns exec $1 ip addr add $3/24 dev eth0
  ip netns exec $1 ip link set eth0 up
  ip netns exec $1 ip route add default via $4
  install -d -o lab -g lab /home/lab/$1
  nohup ip netns exec $1 ping -i 5 -q $4 >/dev/null 2>&1 &
}
computer a home 10.77.0.11 10.77.0.1 100.64.0.1
computer b home 10.77.0.12 10.77.0.1 100.64.0.2
computer c office 10.88.0.13 10.88.0.1 100.64.0.3
computer d home 10.77.0.14 10.77.0.1 ""
for n in a b c d; do echo "== $n"; ip netns exec $n ip -br addr; done
