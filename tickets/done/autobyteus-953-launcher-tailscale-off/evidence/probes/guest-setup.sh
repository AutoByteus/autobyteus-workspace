#!/bin/bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq
sudo apt-get install -y -qq docker.io python3 iproute2 curl >/dev/null
# Real Tailscale client (static build), checksum from the same server.
mkdir -p "$HOME/dl-ts" && cd "$HOME/dl-ts"
ver="$(curl -fsSL 'https://pkgs.tailscale.com/stable/?mode=json' | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["TarballsVersion"])')"
curl -fsSLO "https://pkgs.tailscale.com/stable/tailscale_${ver}_arm64.tgz"
echo "$(curl -fsSL "https://pkgs.tailscale.com/stable/tailscale_${ver}_arm64.tgz.sha256")  tailscale_${ver}_arm64.tgz" | sha256sum -c -
tar -xzf "tailscale_${ver}_arm64.tgz"
sudo install -m 755 "tailscale_${ver}_arm64/tailscale" "tailscale_${ver}_arm64/tailscaled" /usr/local/bin/
# Local control server.
mkdir -p "$HOME/dl-hs" && cd "$HOME/dl-hs"
tag="$(curl -fsSL https://api.github.com/repos/juanfont/headscale/releases/latest | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["tag_name"])')"
hs="${tag#v}"
curl -fsSLO "https://github.com/juanfont/headscale/releases/download/${tag}/headscale_${hs}_linux_arm64"
curl -fsSLO "https://github.com/juanfont/headscale/releases/download/${tag}/checksums.txt"
grep " headscale_${hs}_linux_arm64\$" checksums.txt | sha256sum -c -
sudo install -m 755 "headscale_${hs}_linux_arm64" /usr/local/bin/headscale
echo "tailscale $(tailscale version | head -n1); headscale ${tag}; docker $(sudo docker version --format '{{.Server.Version}}'); bash $BASH_VERSION; $(ip -V); ifconfig: $(command -v ifconfig || echo absent)"
