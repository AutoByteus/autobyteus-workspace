#!/bin/bash
# run a command as the container's test user, in its own desktop
exec docker exec -i -u tester -e HOME=/home/tester -e XDG_RUNTIME_DIR=/run/user/1500 -e WAYLAND_DISPLAY=wayland-0 -e DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1500/bus -e GSK_RENDERER=cairo -e LIBGL_ALWAYS_SOFTWARE=1 ab60 "$@"
