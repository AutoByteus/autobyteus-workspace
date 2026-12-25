#!/usr/bin/env bash
# "logout" or "reboot", log in again at GDM, start the test window, start AutoByteus from the app grid, and report
# the scope of its node server and the stored grants.
R=/var/tmp/ab60-vm-round2; cd "$(dirname "$0")" || exit 1
if [ "$1" = reboot ]; then $R/ssh.sh 'sudo systemctl reboot' || true; sleep 30
  for i in $(seq 60); do $R/ssh.sh true 2>/dev/null && break; sleep 5; done; sleep 40
else $R/ssh.sh 'DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$(id -u)/bus gnome-session-quit --logout --no-prompt' || true; sleep 30; fi
./login.sh || exit 1
sleep 15
$R/ssh.sh 'XDG_RUNTIME_DIR=/run/user/$(id -u) systemd-run --user --collect -q --unit=ab60-window python3 /home/tester/test/window.py'; sleep 8
python3 -I vm.py key meta_l; sleep 4; python3 -I vm.py type AutoByteus; sleep 3; python3 -I vm.py key ret
sleep 50
$R/ssh.sh 'echo "$(date -u +%T) launched after '"$1"'"'; ./grants.sh
python3 -I vm.py shot "62-after-$1"
