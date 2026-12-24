#!/bin/bash
# J-08 (root): A's entry for B is B's home-LAN address. A is now on another routed subnet; its owner presses Pair.
cd /home/labuser/lab
D() { sudo -u labuser timeout 150 node drive.mjs "$@"; }
step() { echo; echo "--- $*"; }
step "setup: A and B unpaired; A moves to the other subnet"; D a unpair.mjs; D b unpair.mjs; ./move-a.sh office; sleep 8
printf 'B at its LAN address, from A: '; ip netns exec a curl -s -o /dev/null -w '%{http_code}\n' --max-time 4 http://10.77.0.12:29695/rest/remote-access/status
: > /home/lab/a/relay.log; : > /home/lab/b/relay.log
rm -f /tmp/j08.pcap; tcpdump -n -s0 -i br-home -w /tmp/j08.pcap 'tcp port 29695' 2>/dev/null & TD=$!; sleep 1
step "A's network as its node reports it"; D a act.mjs state on-office; D a rowbuttons.mjs computer-b | grep -E "row computer-b:"
step "A presses Pair on B"; D a pairtimed.mjs computer-b J-08-a-paired.png
D b reopen.mjs >/dev/null; D b act.mjs state after-pair
sleep 3; kill $TD; wait $TD 2>/dev/null
step "A's relay (the private network's) was asked for:"; cut -d' ' -f2- /home/lab/a/relay.log | sort | uniq -c
step "pairing requests that crossed the LAN addresses"; ./http-lines.sh /tmp/j08.pcap 500 | grep -E "pair|setup" || echo "none"
step "A goes home again"; ./move-a.sh home
