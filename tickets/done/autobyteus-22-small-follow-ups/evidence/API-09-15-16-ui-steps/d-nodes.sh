#!/usr/bin/env bash
# autobyteus-22 API-09: two disposable Docker nodes as the public launcher publishes them (image beta + this worktree's
# server package, read-only): ab22-api-d1 on 127.0.0.1:<p1> (added by address, no code: the D.1 notice), ab22-api-d2 on
# 127.0.0.1:<p2> and this computer's Tailscale address 100.100.151.112:<p2> (added from its access code: D.2).
# The access code goes to a mode-600 file outside the evidence. Usage: d-nodes.sh start|stop <server-package> <state-dir>
set -euo pipefail
cmd="$1"; PKG="$2"; ST="$3"; IMAGE=autobyteus/autobyteus-server:beta; TS=100.100.151.112
free() { python3 -c 'import socket;s=socket.socket();s.bind(("0.0.0.0",0));print(s.getsockname()[1])'; }
state() { echo "-- docker ps -a"; docker ps -a --format '{{.Names}}' | sort | tr '\n' ' '; echo; echo "-- ab22 volumes: $(docker volume ls --format '{{.Name}}' | grep -c '^ab22-api-' || true) of $(docker volume ls -q | wc -l)"; }
if [[ "$cmd" == start ]]; then
  state
  p1=$(free); p2=$(free)
  docker run -d --name ab22-api-d1 -p "127.0.0.1:$p1:8000" -v ab22-api-d1-data:/home/autobyteus/data \
    -v "$PKG:/opt/autobyteus/server-package:ro" -e "AUTOBYTEUS_SERVER_HOST=http://localhost:$p1" "$IMAGE" >/dev/null
  docker run -d --name ab22-api-d2 -p "127.0.0.1:$p2:8000" -p "$TS:$p2:8000" -v ab22-api-d2-data:/home/autobyteus/data \
    -v "$PKG:/opt/autobyteus/server-package:ro" -e "AUTOBYTEUS_SERVER_HOST=http://localhost:$p2" "$IMAGE" >/dev/null
  for p in $p1 $p2; do for i in $(seq 1 90); do curl -fsS "http://127.0.0.1:$p/rest/remote-access/status" >/dev/null 2>&1 && break; sleep 2; done; done
  docker exec ab22-api-d2 node /opt/autobyteus/server-package/dist/node-access-cli.js access-code --data-dir /home/autobyteus/data --address "$TS:$p2" \
    | sed -n 's/.*Access code: \(\S*\).*/\1/p' > "$ST/d2-access-code"; chmod 600 "$ST/d2-access-code"
  echo "d1 http://localhost:$p1 | d2 $TS:$p2 (code in $ST/d2-access-code, $(wc -c < "$ST/d2-access-code") bytes)"
  echo "$p1 $p2" > "$ST/d-ports"
  curl -fsS "http://$TS:$p2/rest/remote-access/status" >/dev/null && echo "d2 answers at $TS:$p2"
  state
else
  for c in ab22-api-d1 ab22-api-d2; do docker rm -f -v "$c" >/dev/null 2>&1 || true; docker volume rm "$c-data" >/dev/null 2>&1 || true; done
  rm -f "$ST/d2-access-code"
  state
fi
