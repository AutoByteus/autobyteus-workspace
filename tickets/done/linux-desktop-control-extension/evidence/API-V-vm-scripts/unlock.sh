#!/usr/bin/env bash
# Unlocks the test machine's lock screen with its own password, as the user does.
R=/var/tmp/ab60-vm-round2; cd "$(dirname "$0")" || exit 1
python3 -I vm.py key shift; sleep 3; python3 -I vm.py type "$(cat $R/tester-password)"; python3 -I vm.py key ret; sleep 5
echo "ScreenSaver active: $($R/ssh.sh 'DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$(id -u)/bus gdbus call --session -d org.gnome.ScreenSaver -o /org/gnome/ScreenSaver -m org.gnome.ScreenSaver.GetActive')"
