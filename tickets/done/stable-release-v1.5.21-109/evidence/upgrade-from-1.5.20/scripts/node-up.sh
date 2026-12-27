#!/bin/bash
# Run a released server image on the check's own volumes, without any network.
# Usage: node-up.sh <container> <image> <label>
set -euo pipefail
name=$1 image=$2 label=$3
here=$(cd "$(dirname "$0")" && pwd)
docker run -d --name "$name" --network none --init \
  -v abt109-data:/home/autobyteus/data -v abt109-ws:/home/autobyteus/workspace -v abt109-root:/root \
  --entrypoint sleep "$image" infinity >/dev/null
docker exec "$name" mkdir -p /root/abt/logs
docker cp "$here/." "$name:/root/abt/"
docker cp "$here/../fixture" "$name:/root/abt/"
# The image's entrypoint writes this file on a new node; the server needs it.
docker exec "$name" bash -c '[ -f /home/autobyteus/data/.env ] || printf "APP_ENV=production\nAUTOBYTEUS_SERVER_HOST=http://localhost:8000\nLOG_LEVEL=INFO\n" > /home/autobyteus/data/.env'
docker exec -d "$name" bash -c "node /root/abt/fake-model.mjs 47571 /root/abt/logs/model-requests-$label.log > /root/abt/logs/fake-$label.log 2>&1"
# The node's own owner credential, made up for this check, as the desktop passes it at launch.
docker exec "$name" bash -c '[ -f /root/abt/owner ] || { umask 077; node -p "\"own_\"+require(\"crypto\").randomBytes(32).toString(\"base64url\")" > /root/abt/owner; }'
docker exec -d "$name" bash -c "cd /opt/autobyteus/server-package && AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=\$(cat /root/abt/owner) HOME=/root USER=root NODE_ENV=production AUTOBYTEUS_DATA_DIR=/home/autobyteus/data AUTOBYTEUS_SERVER_HOST=http://localhost:8000 exec node dist/app.js --host 127.0.0.1 --port 8000 --data-dir /home/autobyteus/data > /root/abt/logs/server-$label.log 2>&1"
for _ in $(seq 1 120); do
  docker exec "$name" curl -fs --max-time 2 http://127.0.0.1:8000/rest/health >/dev/null 2>&1 && { echo "$label ready"; exit 0; }
  sleep 1
done
echo "$label not ready"; docker exec "$name" tail -n 40 "/root/abt/logs/server-$label.log"; exit 1
