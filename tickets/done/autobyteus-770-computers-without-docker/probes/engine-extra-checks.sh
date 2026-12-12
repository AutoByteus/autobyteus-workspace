#!/bin/bash
# autobyteus-770 P-1 extra checks on the Lima engine (beyond 739's computer-flow probe):
# host loopback from a computer, memory/CPU limits, file ownership on the host, what the VM sees of the host.
# Usage: engine-extra-checks.sh <image>   (DOCKER_HOST, DOCKER_CONFIG, PATH set by the caller to the engine's docker CLI)
set -euo pipefail
IMAGE="$1"
NAME=autobyteus-cmp_probe770x
DATA=/private/tmp/ab770data
log() { echo "$(date -u +%FT%TZ) $1: $2"; }

# A test HTTP server on the Mac's loopback only (stands in for this node's listener).
mkdir -p "$DATA/host-web" && echo "hello-from-host-loopback" > "$DATA/host-web/index.html"
PORT=$(python3 -I -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1]);s.close()')
python3 -I -m http.server "$PORT" --bind 127.0.0.1 --directory "$DATA/host-web" >/dev/null 2>&1 &
WEB=$!
trap 'kill $WEB 2>/dev/null || true; docker rm -f -v "$NAME" >/dev/null 2>&1 || true' EXIT
sleep 1

docker run -d --name "$NAME" --label autobyteus.probe=770 -p "127.0.0.1::5900" --memory 6g --cpus 4 \
  --mount "type=bind,src=$DATA/workspace,dst=/home/autobyteus/workspace" -e CHROMIUM_NO_SANDBOX=1 "$IMAGE" >/dev/null
sleep 3
log "host loopback via host.docker.internal" "$(docker exec "$NAME" curl -s -m 5 "http://host.docker.internal:$PORT/" || echo FAILED)"
log "memory.max inside" "$(docker exec "$NAME" cat /sys/fs/cgroup/memory.max 2>&1)"
log "cpu.max inside" "$(docker exec "$NAME" cat /sys/fs/cgroup/cpu.max 2>&1)"
log "inspect limits" "$(docker inspect -f 'mem={{.HostConfig.Memory}} nanocpus={{.HostConfig.NanoCpus}}' "$NAME")"
docker exec "$NAME" sh -c 'echo written-in-computer > /home/autobyteus/workspace/owner-check.txt'
log "owner on host of a file the computer wrote" "$(stat -f '%Su:%Sg %Sp' "$DATA/workspace/owner-check.txt")"
log "screen port mapping" "$(docker port "$NAME" 5900)"
log "docker info OperatingSystem" "$(docker info --format '{{.OperatingSystem}} | {{.KernelVersion}} | rootless={{.SecurityOptions}}')"
docker rm -f -v "$NAME" >/dev/null
log "removed" "$NAME"
