#!/bin/bash
# J-11 second half (root): B's AutoByteus dies without a goodbye, its home-LAN address changes, it starts again.
cd /home/labuser/lab
OLD=$1 NEW=$2
D() { sudo -u labuser timeout 280 node drive.mjs "$@"; }
step() { echo; echo "--- $*"; }
step "before"; D a looklocal.mjs before
step "B's AutoByteus is killed (no goodbye) and B's home-LAN address changes"
rm -f /tmp/j11.pcap; tcpdump -n -i br-home -w /tmp/j11.pcap 'udp port 5353' 2>/dev/null & TD=$!
for p in $(ip netns pids b); do tr '\0' ' ' < /proc/$p/cmdline 2>/dev/null | grep -q "electron-dist\|autobyteus-server-ts\|unpacked" && kill -9 $p 2>/dev/null; done
sleep 3; echo "B's node still answering: $(ip netns exec b curl -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:29695/rest/remote-access/status)"
ip netns exec b ip addr flush dev eth0; ip netns exec b ip addr add $NEW/24 dev eth0; ip netns exec b ip route add default via 10.77.0.1
echo "b is on: $(ip netns exec b ip -br -4 addr show eth0 | awk '{print $3}')"
D a looklocal.mjs "while B is down"
step "B's AutoByteus starts again"
SINCE=$(date +%s%3N); ./lab.sh app b >/dev/null 2>&1
for i in $(seq 1 60); do [ "$(ip netns exec b curl -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:29695/rest/remote-access/status)" = 200 ] && break; sleep 1; done
echo "B's node answers $(( ($(date +%s%3N) - SINCE) / 1000 )) s after the start"
D a polllocal.mjs $NEW $OLD $SINCE J-11-a-after-lost-goodbye.png
kill $TD; wait $TD 2>/dev/null
step "addresses B announced on the home LAN after the restart (mDNS A/TXT seen in the capture)"
tcpdump -n -r /tmp/j11.pcap "src host $NEW" 2>/dev/null | wc -l | xargs echo "mDNS packets from $NEW:"
tcpdump -n -r /tmp/j11.pcap "src host $OLD" 2>/dev/null | wc -l | xargs echo "mDNS packets from $OLD (its old address):"
