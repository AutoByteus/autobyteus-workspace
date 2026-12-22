#!/bin/bash
# autobyteus-916 API/E2E (E2E-08): a program in a Docker container on the Linux node's own computer calls the node's
# local-network address, without and with Docker's network in AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS. Token on stdin of curl.
set -eu
base="$HOME/ab916"
body='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"ab916-docker-step","version":"1"}}}'
header() {
  "$base/node/bin/node" -e '
    const fs=require("node:fs");
    fetch("http://127.0.0.1:8000/rest/mcp-gateway/token",{headers:{authorization:"Bearer "+fs.readFileSync(process.argv[1],"utf8").trim()}})
      .then((r)=>r.json()).then(({token})=>process.stdout.write("authorization: Bearer "+token+"\n"));' "$base/owner"
}
call() {
  header | sudo docker run --rm -i curlimages/curl:latest -sk -o /dev/null -w 'from a container: HTTP %{http_code} (seen as %{local_ip})\n' \
    -H @- -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' -d "$body" \
    https://192.168.2.172:8000/mcp/gateway
}
for value in '192.168.2.0/24' '192.168.2.0/24,172.17.0.0/16'; do
  printf 'AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=%s\n' "$value" > "$base/node.env"
  "$base/probes/vm-node.sh" restart >/dev/null
  echo "setting: AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=$value"
  call
done
grep -c 'refus' "$base/logs/server.log" | sed 's/^/refusal lines in the node log: /'
grep -i 'refus' "$base/logs/server.log" | tail -2 | cut -c1-260
printf 'AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=192.168.2.0/24\n' > "$base/node.env"
"$base/probes/vm-node.sh" restart >/dev/null
echo "restored: AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=192.168.2.0/24"
