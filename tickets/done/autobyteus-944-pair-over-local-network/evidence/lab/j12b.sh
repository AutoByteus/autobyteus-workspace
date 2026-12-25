#!/bin/bash
# J-12b (root): A's first questions on the local network get no answer from B; a later one does.
cd /home/labuser/lab
B=$(ip netns exec b ip -br -4 addr show eth0 | awk '{print $3}' | cut -d/ -f1)
./lab.sh stop-app a; ./lab.sh app a >/dev/null 2>&1; sleep 45
rm -f /tmp/j12-open /tmp/j12-left /tmp/j12.pcap
tcpdump -n -i br-home -w /tmp/j12.pcap "udp port 5353 and src host 10.77.0.11" 2>/dev/null & TD=$!
ip netns exec b iptables -I INPUT -p udp --dport 5353 -j DROP
sudo -u labuser timeout 120 node drive.mjs a j12b.mjs $B J-12-a-lists.png & DRV=$!
for i in $(seq 1 200); do [ -s /tmp/j12-open ] && break; sleep 0.1; done
sleep 2.5; ip netns exec b iptables -D INPUT -p udp --dport 5353 -j DROP; echo "B hears questions again 2.5 s after A opened the page"
wait $DRV; sleep 30; kill $TD; wait $TD 2>/dev/null
OPEN=$(cat /tmp/j12-open); LEFT=$(cat /tmp/j12-left)
echo "A's mDNS packets, ms after the page opened (the page was left at $((LEFT - OPEN)) ms; watched 30 s more):"
tcpdump -n -tt -r /tmp/j12.pcap 2>/dev/null | awk -v o=$OPEN '{printf "%d\n", $1*1000-o}' | tr '\n' ' '; echo
