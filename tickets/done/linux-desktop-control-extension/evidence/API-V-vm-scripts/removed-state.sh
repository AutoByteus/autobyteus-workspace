#!/usr/bin/env bash
# What Desktop Control has on the test machine: the portal's grants, the app file, the extension's folder, its program.
R=/var/tmp/ab60-vm-round2; cd "$(dirname "$0")" || exit 1
./grants.sh
$R/ssh.sh 'f=~/.local/share/applications/com.autobyteus.DesktopControl.desktop; echo "app file: $([ -e $f ] && echo present || echo absent)"
d=~/.autobyteus/server-data/extensions/desktop-control; echo "extension folder: $([ -e $d ] && echo "present, $(find $d -type f | wc -l) files" || echo absent)"
echo "session programs running: $(pgrep -u tester -fc "[d]esktop_session.py" || true)"'
