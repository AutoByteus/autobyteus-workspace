#!/bin/bash
docker rm -f ab60 >/dev/null 2>&1
docker run -d --name ab60 --init -v $(dirname "$(readlink -f "$0")"):/share:ro --shm-size 512m --cap-add SYS_NICE ab60-gnome-lab bash -c 'mkdir -p /run/dbus /run/user/1500 && chown tester /run/user/1500 && chmod 700 /run/user/1500 && dbus-daemon --system --fork; (python3 -m dbusmock --system --template logind >/tmp/logind.log 2>&1 &); sleep 2; exec setpriv --reuid 1500 --regid 1500 --init-groups bash /share/start.sh' >/dev/null
sleep 20
docker exec -d -u tester -e HOME=/home/tester -e XDG_RUNTIME_DIR=/run/user/1500 -e WAYLAND_DISPLAY=wayland-0 -e DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1500/bus -e GSK_RENDERER=cairo ab60 sh -c 'python3 /share/target.py >/tmp/target.out 2>&1'
sleep 6
