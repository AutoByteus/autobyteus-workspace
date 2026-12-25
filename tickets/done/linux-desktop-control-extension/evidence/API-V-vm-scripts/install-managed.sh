#!/usr/bin/env bash
# Inside the test machine, as root: the state the app's own installer leaves (provision_linux.go), without its update
# service: service account, root-owned directories, the image owned by that account, and its AppArmor profile.
set -euo pipefail
image=$1
id abdesk-1000 >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin abdesk-1000
install -d -m 0755 /opt/autobyteus-desktop /opt/autobyteus-desktop/1000 /opt/autobyteus-desktop/1000/support
install -d -m 0755 -o abdesk-1000 -g abdesk-1000 /opt/autobyteus-desktop/1000/app
install -m 0555 -o abdesk-1000 -g abdesk-1000 "$image" /opt/autobyteus-desktop/1000/app/AutoByteus.AppImage
printf 'abi <abi/4.0>,\ninclude <tunables/global>\nprofile autobyteus-desktop-1000 /opt/autobyteus-desktop/1000/app/AutoByteus.AppImage flags=(unconfined) {\n  userns,\n}\n' > /etc/apparmor.d/autobyteus-desktop-1000
apparmor_parser -r /etc/apparmor.d/autobyteus-desktop-1000
ls -l /opt/autobyteus-desktop/1000/app
