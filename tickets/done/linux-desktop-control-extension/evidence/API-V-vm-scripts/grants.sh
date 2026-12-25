#!/usr/bin/env bash
# What the VM's portal has stored for remote desktop (the app id each grant belongs to; no token is printed), and the
# systemd scope of the node's server.
R=/var/tmp/ab60-vm-round2
$R/ssh.sh 'export XDG_RUNTIME_DIR=/run/user/$(id -u) DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$(id -u)/bus
S="gdbus call --session -d org.freedesktop.impl.portal.PermissionStore -o /org/freedesktop/impl/portal/PermissionStore -m org.freedesktop.impl.portal.PermissionStore"
ids=$($S.List remote-desktop | grep -oE "[0-9a-f-]{36}"); [ -n "$ids" ] || echo "grants: none"
for id in $ids; do echo "grant for app id: $($S.Lookup remote-desktop $id | grep -oE "^\(\{[^}]*\}" | tr -d "(")"; done
p=$(pgrep -u tester -f "resources/server/dist/[a]pp.js"); [ -n "$p" ] && echo "node server scope: $(cut -d/ -f6- /proc/$p/cgroup)"
f=~/.autobyteus/server-data/extensions/desktop-control/data/permission.json; echo "permission.json: $([ -e $f ] && echo present || echo absent)"'
