#!/bin/bash
set -uo pipefail
say() { echo "\$ $*"; "$@" 2>&1; echo "  -> exit $?"; }
addr=100.64.0.1
sudo docker pull -q busybox:stable
say sudo tailscale down
say tailscale status
say tailscale ip -4
echo "--- interfaces holding $addr: $(ip -4 addr show | grep -c "inet $addr/")"
# The real engine, the real address the computer no longer has (plain docker; no launcher, no volumes, own names).
say sudo docker run -d --name ab953-probe-run -p "$addr:18000:80" busybox:stable sleep 30
say sudo docker ps -a --format '{{.Names}} {{.Status}}'
say sudo docker rm -f ab953-probe-run
say sudo tailscale up
for i in $(seq 1 20); do ip -4 addr show | grep -q "inet $addr/" && break; sleep 0.5; done
echo "--- interfaces holding $addr after up: $(ip -4 addr show | grep -c "inet $addr/")"
say sudo docker run -d --name ab953-probe-held -p "$addr:18000:80" busybox:stable sleep 300
say sudo docker stop -t 1 ab953-probe-held
say sudo tailscale down
say sudo docker start ab953-probe-held
say sudo docker rm -f ab953-probe-held
# Never present on this computer (TEST-NET), as the investigation used on macOS.
say sudo docker run -d --name ab953-probe-testnet -p 192.0.2.10:18000:80 busybox:stable sleep 30
say sudo docker rm -f ab953-probe-testnet
say sudo tailscale up
