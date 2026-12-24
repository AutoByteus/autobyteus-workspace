#!/bin/bash
# J-06 (root): a fresh A controls B from the local-network row with B's access code, then presses Pair on it.
cd /home/labuser/lab
D() { sudo -u labuser timeout 150 node drive.mjs "$@"; }
step() { echo; echo "--- $*"; }
install -d -o labuser -g labuser -m 700 secret
step "setup: A has never run AutoByteus; same account on both computers"
echo '{"joined":true,"accounts":{}}' > /home/lab/a/lab-control.json; echo '{"joined":true,"accounts":{}}' > /home/lab/b/lab-control.json
./lab.sh stop-app a; ./lab.sh fresh a; ./lab.sh app a; sleep 45; D a s1.mjs | grep -E "installed|network:"
D b unpair.mjs
rm -f /tmp/j06.pcap; tcpdump -n -s0 -i br-home -w /tmp/j06.pcap 'tcp port 29695' 2>/dev/null & TD=$!; sleep 1
step "1. B's owner creates an access code"; D b code.mjs secret/b-code.txt
step "2. A: Control on the local-network row, paste the code"; D a reopen.mjs >/dev/null; D a control.mjs secret/b-code.txt J-06-a-controlled.png
step "3. A presses Pair on B under Controlled nodes"; D a row.mjs computer-b pair J-06-a-allow-prompt.png
step "4. A cancels the prompt"; D a row.mjs computer-b cancel-prompt
step "5. A presses Pair again and allows"; D a row.mjs computer-b pair >/dev/null; D a row.mjs computer-b allow J-06-a-paired.png
step "B's records"; D b reopen.mjs >/dev/null; D b act.mjs state after; D b act.mjs text paired-list-card J-06-b-paired.png
sleep 3; kill $TD; wait $TD 2>/dev/null
step "HTTP request lines between the two computers on the home LAN (br-home), in order"
./http-lines.sh /tmp/j06.pcap
step "addresses A offered in its one-click pair request"; tcpdump -n -A -r /tmp/j06.pcap "src host 10.77.0.11 and dst port 29695" 2>/dev/null | grep -o '"addresses":\[[^]]*\]' | uniq -c
