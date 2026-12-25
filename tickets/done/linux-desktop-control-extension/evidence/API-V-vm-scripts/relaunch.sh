#!/usr/bin/env bash
# Quits AutoByteus and starts it from inside a scope named like the one the app makes for itself, which is where a
# child of the running app is: what app.relaunch() and the updater's restart do.
R=/var/tmp/ab60-vm-round2; cd "$(dirname "$0")" || exit 1
$R/ssh.sh 'for p in $(pgrep -u tester -f "^/tmp/[.]mount_AutoB.*/autobyteus$"); do kill -TERM $p; done'; sleep 15
left=$($R/ssh.sh 'pgrep -u tester -f "[m]ount_AutoB|[A]utoByteus.AppImage" | wc -l'); [ "$left" = 0 ] || { echo "AutoByteus still running ($left processes)"; exit 1; }
$R/ssh.sh 'export XDG_RUNTIME_DIR=/run/user/$(id -u) DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$(id -u)/bus
set -a; eval "$(systemctl --user show-environment)"; set +a
setsid nohup systemd-run --user --scope --collect -q --unit=app-autobyteus-managed-777 /opt/autobyteus-desktop/1000/app/AutoByteus.AppImage </dev/null >/tmp/relaunch.log 2>&1 &'
sleep 50
./grants.sh
python3 -I vm.py shot 66-relaunched
