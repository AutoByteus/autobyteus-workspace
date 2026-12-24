#!/bin/bash
# J-02 continued (root): B's owner reopens Nodes, reads the request and accepts it.
cd /home/labuser/lab
A() { sudo -u labuser timeout 120 node drive.mjs a act.mjs "$@"; }
B() { sudo -u labuser timeout 120 node drive.mjs b act.mjs "$@"; }
step() { echo; echo "--- $*"; }
rm -f /tmp/j02b.pcap; tcpdump -n -s0 -i br-home -w /tmp/j02b.pcap 'tcp port 29695' 2>/dev/null & TD=$!
step "4. B's owner opens Nodes and sees the request"; sudo -u labuser timeout 120 node drive.mjs b reopen.mjs J-02-b-request.png
step "5. B's owner accepts"; B click private-network-accept-computer-a; B gone private-network-accept-computer-a
sleep 10
A nodes; A state after-accept
B nodes; B state after-accept
step "6. both owners open Nodes again: the paired rows, and neither Found list has the other"
sudo -u labuser timeout 120 node drive.mjs a reopen.mjs; A lists J-02-a-paired.png
sudo -u labuser timeout 120 node drive.mjs b reopen.mjs; B lists J-02-b-paired.png
sleep 3; kill $TD; wait $TD 2>/dev/null
step "HTTP request lines between the two computers on the home LAN (br-home), in order"
./http-lines.sh /tmp/j02b.pcap
