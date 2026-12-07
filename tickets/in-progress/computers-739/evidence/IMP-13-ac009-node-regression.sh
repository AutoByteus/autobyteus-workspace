#!/bin/bash
# AC-009: the server image on the new base, run as the Docker launcher runs a node.
# One container, named here, removed by exact name at the end.
N=cmp739-ac009-node
IMG=autobyteus-local/autobyteus-server:739
OUT=/tmp/cmp739/ac009.log
: > "$OUT"
log() { echo "$*" >> "$OUT"; }
cleanup() {
  if docker rm -f -v "$N" > /dev/null 2>&1; then log "removed: $N"; fi
  log "left: $(docker ps -a --format '{{.Names}}' | grep -c "^$N\$")"
}
trap cleanup EXIT

docker run -d --name "$N" --cap-add SYS_ADMIN --security-opt seccomp=unconfined \
  -p 127.0.0.1::8000 -e APP_ENV=production -e AUTOBYTEUS_DATA_DIR=/home/autobyteus/data \
  -v /home/autobyteus/data -v /root -v /app/autobyteus-server-ts/workspace -v /home/vncuser/.config/chromium \
  "$IMG" > /dev/null || { log "docker run failed"; exit 1; }
PORT_LINE=$(docker port "$N" 8000/tcp | head -1)
P=${PORT_LINE##*:}
IMG_ID=$(docker image inspect "$IMG" --format '{{.Id}}')
CAPS=$(docker inspect "$N" --format '{{.HostConfig.CapAdd}} {{.HostConfig.SecurityOpt}}')
log "container: $N image: $IMG (${IMG_ID:0:19}) host config: $CAPS"

code=000
i=0
while [ $i -lt 150 ]; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$P/rest/health")
  [ "$code" = 200 ] && break
  sleep 2; i=$((i + 1))
done
log "server /rest/health: $code after about $((i * 2)) s"

version=""
i=0
while [ $i -lt 30 ]; do
  version=$(docker exec "$N" curl -s http://127.0.0.1:9222/json/version | python3 -c 'import sys,json;print(json.load(sys.stdin)["Browser"])' 2>/dev/null)
  [ -n "$version" ] && break
  sleep 2; i=$((i + 1))
done
log "CDP inside: $version"

ENVS=$(docker inspect "$N" --format '{{range .Config.Env}}{{println .}}{{end}}')
log "CHROMIUM_NO_SANDBOX in the container's env: $(echo "$ENVS" | grep -c '^CHROMIUM_NO_SANDBOX')"
log "AUTOBYTEUS_NODE_PROFILE in the container's env: $(echo "$ENVS" | grep -c '^AUTOBYTEUS_NODE_PROFILE')"
PROCS=$(docker exec "$N" ps -eo args)
log "chromium processes: $(echo "$PROCS" | grep -c '[c]hromium')"
log "chromium processes with --no-sandbox: $(echo "$PROCS" | grep '[c]hromium' | grep -c -- '--no-sandbox')"
log "zygote processes: $(echo "$PROCS" | grep '[c]hromium' | grep -c -- '--type=zygote')"
RENDERER=$(docker exec "$N" pgrep -f -- '--type=renderer' | head -1)
if [ -n "$RENDERER" ]; then
  log "a renderer's seccomp mode (2 = filter: Chromium's own sandbox): $(docker exec "$N" grep Seccomp: /proc/$RENDERER/status)"
else
  log "no renderer process found"
fi
log "supervisor programs: $(docker exec "$N" supervisorctl status 2>/dev/null | awk '{printf "%s=%s ", $1, $2}')"
