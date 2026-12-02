#!/bin/bash
# One variant in a fresh container: its own dbus session, an unlocked test keyring, Xvfb with X authorization.
set -u
V=$1
exec dbus-run-session -- bash -c '
  eval "$(printf "test-only-password" | gnome-keyring-daemon --unlock --components=secrets)"
  eval "$(gnome-keyring-daemon --start --components=secrets)"
  export GNOME_KEYRING_CONTROL
  echo "KEYRING_BEFORE $(python3 /home/tester/probe/keyring-items.py 2>&1)"
  xvfb-run -a -s "-screen 0 1280x800x24" node /home/tester/probe/probe.mjs '"$V"'
  echo "KEYRING_AFTER $(python3 /home/tester/probe/keyring-items.py 2>&1)"
'
