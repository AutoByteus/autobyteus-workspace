#!/bin/bash
# (root) retake the two states whose first screenshots showed only the top of the page.
cd /home/labuser/lab
D() { sudo -u labuser timeout 280 node drive.mjs "$@"; }
B=$(ip netns exec b ip -br -4 addr show eth0 | awk '{print $3}' | cut -d/ -f1); NEW=10.77.0.52
echo "--- the allow prompt (A switched off accepting its local network)"
D a disallow.mjs
rm -f /tmp/s2.pcap; tcpdump -n -s0 -i br-home -w /tmp/s2.pcap 'tcp port 29695 and host 10.77.0.11' 2>/dev/null & TD=$!; sleep 1
D a promptshot.mjs J-02-a-allow-prompt-list.png
sleep 2; kill $TD; wait $TD 2>/dev/null
echo "pair requests sent over the home LAN:"; ./http-lines.sh /tmp/s2.pcap 100 | grep "remote/pair" || echo none
D a setallow.mjs on
echo "--- the refusal (B's code, then B's address changes)"
D b code.mjs secret/b-code.txt
SINCE=$(date +%s%3N); ip netns exec b ip addr flush dev eth0; ip netns exec b ip addr add $NEW/24 dev eth0; ip netns exec b ip route add default via 10.77.0.1
D a polllocal.mjs $NEW $B $SINCE | grep -v "full"
D a refusalshot.mjs secret/b-code.txt J-10-a-refusal-row.png
cp evidence/J-02-a-allow-prompt-list.png evidence/J-10-a-refusal-row.png /tmp/; chmod 644 /tmp/J-02-a-allow-prompt-list.png /tmp/J-10-a-refusal-row.png
