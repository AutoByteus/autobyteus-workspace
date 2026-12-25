#!/bin/bash
# J-07 (root): one-click Pair with this computer accepting its local network (no prompt); then Pair again, after B's
# owner unpaired while A was offline, with A not accepting its local network (prompt first).
cd /home/labuser/lab
D() { sudo -u labuser timeout 150 node drive.mjs "$@"; }
step() { echo; echo "--- $*"; }
rm -f /tmp/j07.pcap; tcpdump -n -s0 -i br-home -w /tmp/j07.pcap 'tcp port 29695' 2>/dev/null & TD=$!; sleep 1
step "1. A accepts its local network: Pair on the controlled row, one click"
D a unpair.mjs; D a setallow.mjs on; D a rowbuttons.mjs computer-b | grep -E "row computer-b:"; D a pairtimed.mjs computer-b J-07-a-paired-no-prompt.png; D b reopen.mjs >/dev/null; D b act.mjs state after-pair
step "2. A is asleep (link down); B's owner unpairs and the notice to A fails; A wakes"
ip netns exec a ip link set eth0 down; D b unpair.mjs; sleep 30; ip netns exec a ip link set eth0 up; ip netns exec a ip route add default via 10.77.0.1; sleep 10
D a rowbuttons.mjs computer-b J-07-a-pair-again.png
step "3. A's owner has switched this network off; he presses Pair again"
D a setallow.mjs off; D a rowbuttons.mjs computer-b | grep -E "row computer-b:"; D a row.mjs computer-b fix J-07-a-pair-again-prompt.png
step "4. Cancel: nothing changes"; D a row.mjs computer-b cancel-prompt
step "5. Pair again, Allow and pair, confirm"; D a row.mjs computer-b fix >/dev/null; D a row.mjs computer-b allow J-07-a-dialog.png; D a confirm.mjs computer-b J-07-a-paired-again.png
D b reopen.mjs >/dev/null; D b act.mjs state after-pair-again
sleep 3; kill $TD; wait $TD 2>/dev/null
step "pairing requests on the home LAN (br-home)"
./http-lines.sh /tmp/j07.pcap 500 | grep -E "pair|setup"
