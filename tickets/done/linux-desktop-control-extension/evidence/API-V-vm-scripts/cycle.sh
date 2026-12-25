#!/usr/bin/env bash
# Quits AutoByteus (Ctrl+Q; it must be in front), starts it again from the app grid as a user does, and prints the
# systemd scope of its node server, which is the one the desktop program inherits.
R=/var/tmp/ab60-vm-round2; cd "$(dirname "$0")" || exit 1
python3 -I vm.py key ctrl+q
for i in $(seq 40); do sleep 1; [ -z "$($R/ssh.sh 'pgrep -u tester -f "resources/server/dist/[a]pp.js"')" ] && break; done
sleep 4; python3 -I vm.py key meta_l; sleep 3; python3 -I vm.py type AutoByteus; sleep 3; python3 -I vm.py key ret
sleep 30
$R/ssh.sh 'p=$(pgrep -u tester -f "resources/server/dist/[a]pp.js"); m=$(ps -o ppid= -p $p | tr -d " "); echo "$(date -u +%T) server $p in $(cut -d/ -f6- /proc/$p/cgroup) | electron main $m in $(cut -d/ -f6- /proc/$m/cgroup)"'
