#!/bin/bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq
sudo apt-get install -y -qq --no-install-recommends xvfb xauth libgtk-3-0t64 libnss3 libasound2t64 libgbm1 libxss1 libxtst6 libnotify4 libsecret-1-0 dbus-x11 build-essential python3 git curl ca-certificates iproute2 iputils-ping tcpdump nftables docker.io xz-utils fonts-noto-cjk >/dev/null
W=$(mktemp -d)
cd "$W"
V=v22.23.1
curl -fsSL -o node-$V-linux-arm64.tar.xz https://nodejs.org/dist/$V/node-$V-linux-arm64.tar.xz
curl -fsSL -o SHASUMS256.txt https://nodejs.org/dist/$V/SHASUMS256.txt
grep " node-$V-linux-arm64.tar.xz\$" SHASUMS256.txt | sha256sum -c -
sudo tar -xJf node-$V-linux-arm64.tar.xz -C /usr/local --strip-components=1
sudo corepack enable
node -v
