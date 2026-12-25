#!/usr/bin/env bash
# Sends a several-click task and presses Super+L as soon as the agent's first click reaches TEST WINDOW; then waits and
# prints what reached TEST WINDOW and what the extension logged.
R=/var/tmp/ab60-vm-round2; cd "$(dirname "$0")" || exit 1
count() { $R/ssh.sh 'grep -c "\"press\"" /tmp/window.log 2>/dev/null || true'; }
before=$(count)
start=$($R/ssh.sh 'date +%s')
lines=$($R/ssh.sh 'wc -l < ~/.autobyteus/server-data/extensions/desktop-control/extension.log')
python3 -I vm.py click 640 730; sleep 1; python3 -I vm.py type "Press the BUTTON in TEST WINDOW five times: one click per tool call, and look at the screen after each click. If a desktop tool refuses, quote its message and stop; do not try another way."; sleep 1
python3 -I vm.py click 832 757
sleep 3; ./runlog.sh "$start" | grep -q " user " && echo "message received by the node: yes" || { echo "message NOT received - stop"; exit 1; }
for i in $(seq 240); do sleep 0.5; now=$(count); [ "${now:-0}" -gt "${before:-0}" ] && break; done
python3 -I vm.py key meta_l+l; echo "Super+L sent at $(date -u '+%T') UTC, presses then: $(count) (before: ${before:-0})"
sleep 5; echo "ScreenSaver active: $($R/ssh.sh 'DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$(id -u)/bus gdbus call --session -d org.gnome.ScreenSaver -o /org/gnome/ScreenSaver -m org.gnome.ScreenSaver.GetActive')"
sleep 90
echo "90 s later: presses $(count); ScreenSaver active: $($R/ssh.sh 'DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$(id -u)/bus gdbus call --session -d org.gnome.ScreenSaver -o /org/gnome/ScreenSaver -m org.gnome.ScreenSaver.GetActive')"
echo "extension log since:"; $R/ssh.sh "tail -n +$((lines + 1)) ~/.autobyteus/server-data/extensions/desktop-control/extension.log | cut -c1-200"
python3 -I vm.py shot r3-v04-locked-mid-turn
