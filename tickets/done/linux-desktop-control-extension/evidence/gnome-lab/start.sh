#!/bin/bash
# run as tester, everything in the container's own session
export XDG_RUNTIME_DIR=/run/user/1500 HOME=/home/tester XDG_SESSION_TYPE=wayland XDG_CURRENT_DESKTOP=GNOME LIBGL_ALWAYS_SOFTWARE=1 NO_AT_BRIDGE=0
export DBUS_SESSION_BUS_ADDRESS=unix:path=$XDG_RUNTIME_DIR/bus
dbus-daemon --session --address=$DBUS_SESSION_BUS_ADDRESS --fork --nopidfile
gsettings set org.gnome.shell welcome-dialog-last-shown-version 99 2>/dev/null
gsettings set org.gnome.desktop.interface toolkit-accessibility true
pipewire >/tmp/pw.log 2>&1 &
sleep 1; wireplumber >/tmp/wp.log 2>&1 &
sleep 1; gnome-shell --headless --virtual-monitor 1280x800 >/tmp/shell.log 2>&1 &
sleep 8; echo WAYLAND: $(ls $XDG_RUNTIME_DIR)
dbus-update-activation-environment WAYLAND_DISPLAY=wayland-0 XDG_CURRENT_DESKTOP XDG_SESSION_TYPE LIBGL_ALWAYS_SOFTWARE
sleep infinity
