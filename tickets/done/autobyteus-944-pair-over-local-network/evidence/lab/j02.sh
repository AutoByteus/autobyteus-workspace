#!/bin/bash
# J-02 (root): A's owner clicks Pair on B's local-network row; first he cancels the allow prompt, then allows.
cd /home/labuser/lab
A() { sudo -u labuser timeout 120 node drive.mjs a act.mjs "$@"; }
B() { sudo -u labuser timeout 120 node drive.mjs b act.mjs "$@"; }
step() { echo; echo "--- $*"; }
step "setup: A has never run AutoByteus"; ./reset-a.sh
step "reachability before A allows its local network (B's request to A's LAN address is refused until then)"; ./reach.sh
: > /home/lab/a/relay.log; : > /home/lab/b/relay.log
rm -f /tmp/j02.pcap; tcpdump -n -s0 -i br-home -w /tmp/j02.pcap 'tcp port 29695' 2>/dev/null & TD=$!
step "before"; A nodes; A state before; B nodes; B state before
step "1. A clicks Pair on the local row"; A click local-network-pair-computer-b; A text local-allow-prompt J-02-a-allow-prompt.png
step "2. A cancels the prompt"; sudo -u labuser timeout 60 node drive.mjs a cancel-prompt.mjs
A state after-cancel; sudo -u labuser timeout 120 node drive.mjs b reopen.mjs | grep pending
step "3. A clicks Pair again, then Allow and pair"; A click local-network-pair-computer-b; A click local-allow-pair; A wait local-network-cancel-computer-b
A text local-network-found-card J-02-a-waiting.png
sleep 2; kill $TD; wait $TD 2>/dev/null
step "HTTP request lines between the two computers on the home LAN (br-home), in order"; ./http-lines.sh /tmp/j02.pcap
step "addresses A offered in its pair request(s)"; tcpdump -n -A -r /tmp/j02.pcap "src host 10.77.0.11 and dst port 29695" 2>/dev/null | grep -o '"addresses":\[[^]]*\]' | uniq -c
step "the order this computer lists its interfaces in"; ip netns exec a node -e 'console.log(Object.entries(require("os").networkInterfaces()).map(([k,v])=>k+" "+v.filter(a=>a.family==="IPv4").map(a=>a.address).join(",")).join(" | "))'
