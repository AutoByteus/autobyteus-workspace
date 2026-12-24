#!/bin/bash
# (root) move computer a to a LAN: office (10.88.0.11, from where the home LAN's addresses are reached through a subnet
# router / VPN that forwards from a home address) or home (10.77.0.11, and the two LANs apart again).
set -e
case $1 in
  office) ip link set v-a master br-office; ip netns exec a ip addr flush dev eth0; ip netns exec a ip addr add 10.88.0.11/24 dev eth0
    ip netns exec a ip route add default via 10.88.0.1
    iptables -I FORWARD -i br-office -o br-home -j ACCEPT; iptables -I FORWARD -i br-home -o br-office -j ACCEPT
    iptables -t nat -A POSTROUTING -s 10.88.0.0/24 -o br-home -p tcp -j MASQUERADE ;;
  home) ip link set v-a master br-home; ip netns exec a ip addr flush dev eth0; ip netns exec a ip addr add 10.77.0.11/24 dev eth0
    ip netns exec a ip route add default via 10.77.0.1
    iptables -D FORWARD -i br-office -o br-home -j ACCEPT; iptables -D FORWARD -i br-home -o br-office -j ACCEPT
    iptables -t nat -D POSTROUTING -s 10.88.0.0/24 -o br-home -p tcp -j MASQUERADE ;;
esac
echo "a is on: $(ip netns exec a ip -br -4 addr show eth0 | awk '{print $3}')"
