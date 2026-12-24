#!/bin/bash
# J-10 and J-11 first half (root): B makes a code, B's home-LAN address changes while it runs, A's local row follows,
# and A uses the old code on that row.
cd /home/labuser/lab
OLD=$1 NEW=$2
D() { sudo -u labuser timeout 280 node drive.mjs "$@"; }
step() { echo; echo "--- $*"; }
baddr() { ip netns exec b ip addr flush dev eth0; ip netns exec b ip addr add $1/24 dev eth0; ip netns exec b ip route add default via 10.77.0.1
  echo "b is on: $(ip netns exec b ip -br -4 addr show eth0 | awk '{print $3}')"; }
step "setup: A lets go of B (unpair, remove its row); B holds no pair"
D a unpair.mjs; D a remove.mjs $OLD; D b unpair.mjs
D a state.mjs | grep -E "local list|private list|peers=" | cut -c1-700
step "B's owner creates an access code"; D b code.mjs secret/b-code.txt
step "B's home-LAN address changes while AutoByteus runs"; SINCE=$(date +%s%3N); baddr $NEW
D a polllocal.mjs $NEW $OLD $SINCE J-11-a-new-address.png
step "A presses Control on the local row (new address) with the code made before the change"
: > /home/lab/a/relay.log
rm -f /tmp/j10-lan.pcap /tmp/j10-tail.pcap
tcpdump -n -s0 -i br-home -w /tmp/j10-lan.pcap 'tcp port 29695 and host 10.77.0.11' 2>/dev/null & TD=$!
ip netns exec a tcpdump -n -s0 -i tailscale0 -w /tmp/j10-tail.pcap 'tcp' 2>/dev/null & TD2=$!; sleep 1
D a control.mjs secret/b-code.txt J-10-a-refused.png | cut -c1-700
sleep 3; kill $TD $TD2; wait $TD $TD2 2>/dev/null
echo "requests A sent to $NEW on the home LAN:"; ./http-lines.sh /tmp/j10-lan.pcap 200 | grep -E "10.77.0.11 -> $NEW" || echo none
echo "POSTs/PUTs/DELETEs A sent over the tunnel:"; ./http-lines.sh /tmp/j10-tail.pcap 200 | grep -E "100.64.0.1 -> .*(POST|PUT|DELETE)" || echo none
step "the same code is still unused: Control on the private row accepts it"
: > /home/lab/a/relay.log
rm -f /tmp/j10-lan2.pcap; tcpdump -n -s0 -i br-home -w /tmp/j10-lan2.pcap 'tcp port 29695 and host 10.77.0.11' 2>/dev/null & TD=$!; sleep 1
D a privcontrol.mjs secret/b-code.txt J-10-a-private-ok.png | cut -c1-500
D a rowbuttons.mjs 100.64.0.2 | grep -E "row 100" | cut -c1-200
sleep 3; kill $TD; wait $TD 2>/dev/null
echo "A's requests through its private network (lab relay log):"; grep FORWARD /home/lab/a/relay.log | cut -d' ' -f2- | sort | uniq -c
echo "setup exchanges over the home LAN:"; ./http-lines.sh /tmp/j10-lan2.pcap 300 | grep setup || echo none
step "A lets go of B again"; D a remove.mjs 100.64.0.2
