#!/bin/bash
set -euo pipefail
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends socat jq >/dev/null
W=/home/labuser/w/repo
grep -c "foundOnLocalNetwork" $(grep -rl "foundOnLocalNetwork" $W/autobyteus-web/electron-dist/linux-arm64-unpacked/resources/server/dist 2>/dev/null | head -3)
ls $W/autobyteus-web/electron-dist/linux-arm64-unpacked/autobyteus
# The app keeps Chromium's sandbox: the same permission the product grants its AppImage on Ubuntu 24.04, for this build.
sudo tee /etc/apparmor.d/av944-app >/dev/null <<PROFILE
abi <abi/4.0>,
include <tunables/global>
profile av944-app $W/autobyteus-web/electron-dist/linux-arm64-unpacked/autobyteus flags=(unconfined) {
  userns,
}
PROFILE
sudo apparmor_parser -r /etc/apparmor.d/av944-app
mkdir -p ~/lab/evidence
chmod o+x ~ ~/w; chmod -R o+rX ~/w ~/lab
