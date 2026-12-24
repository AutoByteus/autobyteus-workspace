#!/bin/bash
cd /home/labuser/lab
rm -f /tmp/j12c-open /tmp/j12c.pcap
tcpdump -n -i br-home -w /tmp/j12c.pcap "udp port 5353 and src host 10.77.0.11" 2>/dev/null & TD=$!; sleep 1
sudo -u labuser timeout 120 node drive.mjs a j12c.mjs
sleep 15; kill $TD; wait $TD 2>/dev/null
OPEN=$(cat /tmp/j12c-open)
echo "A's mDNS packets in the 15 s watched, ms after the page was opened:"
tcpdump -n -tt -r /tmp/j12c.pcap 2>/dev/null | awk -v o=$OPEN '{d=$1*1000-o; if (d>=0) printf "%d ", d}'; echo
