#!/usr/bin/env bash
# API-08c (autobyteus-22 AC-D1): the step `autobyteus-docker access-code --name <node>` runs against a node, on a disposable
# container: `docker exec <container> node -e "$ACCESS_CODE_CLIENT_JS" <socket> <published>`, with the client JS and socket
# path read from this worktree's launcher. The launcher itself is not run against the real daemon (TESTING.md).
# The code is masked before printing. Usage: API-08c-access-code-in-container.sh <worktree> <server-package>
set -euo pipefail
W="$1"; PKG="$2"; C=ab22-api-gamma; IMAGE=autobyteus/autobyteus-server:beta
eval "$(grep -E '^ACCESS_CODE_(SOCKET|CLIENT_JS)=' "$W/scripts/public/docker/autobyteus-docker.d/bash/commands.sh")"
echo "== docker before"; docker ps -a --format '{{.Names}}' | sort | tr '\n' ' '; echo; docker volume ls --format '{{.Name}}' | grep -c . 
PORT=$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])')
docker run -d --name "$C" -p "127.0.0.1:$PORT:8000" -v ab22-api-gamma-data:/home/autobyteus/data \
  -v "$PKG:/opt/autobyteus/server-package:ro" -e "AUTOBYTEUS_SERVER_HOST=http://localhost:$PORT" "$IMAGE" >/dev/null
trap 'docker rm -f -v "$C" >/dev/null; docker volume rm ab22-api-gamma-data >/dev/null; echo "== docker after"; docker ps -a --format "{{.Names}}" | sort | tr "\n" " "; echo; docker volume ls --format "{{.Name}}" | grep -c .; docker volume ls --format "{{.Name}}" | grep -c ab22 || true' EXIT
for i in $(seq 1 90); do curl -fsS "http://127.0.0.1:$PORT/rest/remote-access/status" >/dev/null 2>&1 && break; sleep 2; done
echo "== node up on 127.0.0.1:$PORT after ~$((i*2)) s"
set +e
answer="$(docker exec "$C" node -e "$ACCESS_CODE_CLIENT_JS" "$ACCESS_CODE_SOCKET" "localhost:$PORT" 2>&1)"; status=$?
set -e
echo "== exit $status"
echo "$answer" | sed -E 's/abps_[A-Za-z0-9_-]+/abps_<masked>/g'
code="$(echo "$answer" | awk '{print $1}')"
python3 - "$code" <<'PY'
import base64, json, sys
c = sys.argv[1]
assert c.startswith("abps_"), "no abps_ code"
p = json.loads(base64.urlsafe_b64decode(c[5:] + "=" * (-len(c[5:]) % 4)))
print("== decoded fields:", sorted(p.keys()), "| address:", p["address"], "| nodeId starts:", p["nodeId"][:4], "| setupCode length:", len(p["setupCode"]))
PY
