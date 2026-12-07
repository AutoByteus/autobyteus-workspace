#!/usr/bin/env bash
# autobyteus-736 throwaway WireGuard probe. Three containers on their own Docker network form a REAL WireGuard network
# (kernel WireGuard of Docker's Linux VM), hub and spoke like Alex's (a = the server): wg736-a and wg736-b run the published v1.5.15-beta.10 server package as a
# plain process (not the Docker launcher: /.dockerenv is removed so the node takes the non-container admission path, as
# on a Mac or Linux computer); wg736-c stands for a phone or a desktop on the VPN.
# Touches nothing else: only the names wg736-a/b/c and the network wg736-net, created and removed by name.
# Private keys are generated inside each container and never printed; no access code or credential is printed whole.
# Usage: wg736-probe.sh up|start|test|setnet|down   (PKG=<extracted server package dir> for up)
set -euo pipefail
NAMES=(wg736-a wg736-b wg736-c)
NET=wg736-net
vpn_of() { case "$1" in wg736-a) echo 10.77.0.1 ;; wg736-b) echo 10.77.0.2 ;; wg736-c) echo 10.77.0.3 ;; esac; }
cx() { docker exec "$1" bash -c "$2"; }

up() {  # hub and spoke, like Alex's setup: wg736-a is the WireGuard server (his Mac mini); b and c have only a as peer
  : "${PKG:?PKG=<extracted server package dir>}"
  docker network create "$NET" >/dev/null
  for n in "${NAMES[@]}"; do
    local extra=(); [[ "$n" == wg736-a ]] && extra=(--sysctl net.ipv4.ip_forward=1)
    docker run -d --name "$n" --hostname "$n" --network "$NET" --cap-add NET_ADMIN ${extra[@]+"${extra[@]}"} \
      -v "$PKG":/pkg:ro node:22-bookworm sleep infinity >/dev/null
    cx "$n" 'apt-get update -qq >/dev/null && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq iproute2 wireguard-tools iputils-ping >/dev/null 2>&1'
    cx "$n" 'umask 077; wg genkey > /root/wg.key; wg pubkey < /root/wg.key > /root/wg.pub'
  done
  local hub_ep; hub_ep="$(docker inspect -f '{{(index .NetworkSettings.Networks "'"$NET"'").IPAddress}}' wg736-a)"
  for n in "${NAMES[@]}"; do
    cx "$n" "ip link add wg0 type wireguard && ip addr add $(vpn_of "$n")/24 dev wg0 && wg set wg0 listen-port 51820 private-key /root/wg.key && ip link set wg0 up"
  done
  for p in wg736-b wg736-c; do   # the hub knows each client by its /32; each client knows only the hub, for the whole /24
    cx wg736-a "wg set wg0 peer $(docker exec "$p" cat /root/wg.pub) allowed-ips $(vpn_of "$p")/32"
    cx "$p" "wg set wg0 peer $(docker exec wg736-a cat /root/wg.pub) endpoint $hub_ep:51820 allowed-ips 10.77.0.0/24 persistent-keepalive 5"
  done
  for n in "${NAMES[@]}"; do echo "$n: wg0 $(cx "$n" 'ip -4 -o addr show wg0 | awk "{print \$4}"'), eth0 $(cx "$n" 'ip -4 -o addr show eth0 | awk "{print \$4}"')"; done
  cx wg736-c 'ping -c1 -W2 10.77.0.1 >/dev/null && echo "c reaches the hub a (10.77.0.1)"; ping -c1 -W2 10.77.0.2 >/dev/null && echo "c reaches b (10.77.0.2) THROUGH the hub" || echo "c does NOT reach b"'
}

start() {  # (re)start the server process on a and b
  for n in wg736-a wg736-b; do
    cx "$n" 'pkill -f "^node dist/app.js" || true; sleep 1; rm -f /.dockerenv; mkdir -p /data; grep -q ^APP_ENV= /data/.env 2>/dev/null || printf "APP_ENV=production\\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\\nLOG_LEVEL=INFO\\n" >> /data/.env;
      cd /pkg && (nohup node dist/app.js --host 0.0.0.0 --port 8000 --data-dir /data > /data/server.log 2>&1 &)'
  done
  for n in wg736-a wg736-b; do
    for i in $(seq 1 60); do
      cx "$n" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/rest/health' | grep -q 200 && break; sleep 2
    done
    echo "$n: health $(cx "$n" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/rest/health')"
  done
}

status_from() {  # status_from <client> <url>: HTTP code and the refusal code, if any
  cx "$1" "curl -s -m 5 -w ' HTTP=%{http_code}' $2/rest/remote-access/status" | sed -E 's/.*"code":"([A-Z_]+)".*HTTP=/\1 HTTP=/; s/.*"nodeId":"([^"]+)".* HTTP=/nodeId=\1 HTTP=/'
}

test_() {
  local a_eth; a_eth="$(docker inspect -f '{{(index .NetworkSettings.Networks "'"$NET"'").IPAddress}}' wg736-a)"
  echo "== T1 c -> a over WireGuard (10.77.0.1): $(status_from wg736-c http://10.77.0.1:8000)"
  echo "== T2 c -> a over the Docker LAN ($a_eth): $(status_from wg736-c http://$a_eth:8000)"
  echo "== T3 b -> a over WireGuard (node to node): $(status_from wg736-b http://10.77.0.1:8000)"
  echo "== T4 a's access-code address (This node card): $(cx wg736-a 'curl -s http://127.0.0.1:8000/rest/node-access/access-codes/address')"
  echo "== T5 a's network facts (what Phone Setup offers): $(cx wg736-a 'curl -s http://127.0.0.1:8000/rest/remote-access/network' | head -c 600)"
  echo "== T6a access code by CLI without --address: $(cx wg736-a 'cd /pkg && node dist/node-access-cli.js access-code --data-dir /data 2>&1 | sed -E "s/abps_[A-Za-z0-9_-]+/abps_<redacted>/g" | head -3')"
  echo "== T6b access code by CLI with --address 10.77.0.1:8000, then the setup exchange from c over WireGuard:"
  cx wg736-a 'cd /pkg && node dist/node-access-cli.js access-code --data-dir /data --address 10.77.0.1:8000 2>&1 | grep -o "abps_[A-Za-z0-9_-]*" | head -1 > /root/code.txt; test -s /root/code.txt && echo "  code made (not printed)"'
  cx wg736-a 'node -e "const b=JSON.parse(Buffer.from(require(\"fs\").readFileSync(\"/root/code.txt\",\"utf8\").trim().slice(5),\"base64url\").toString());console.log(\"  code carries address: \"+b.address);require(\"fs\").writeFileSync(\"/root/setup.txt\",b.setupCode,{mode:0o600})"'
  # the setup code goes container to container through a pipe, never to the terminal
  docker exec wg736-a cat /root/setup.txt | docker exec -i wg736-c bash -c 'umask 077; cat > /root/setup.txt'
  cx wg736-c 'node -e "require(\"fs\").writeFileSync(\"/root/req.json\",JSON.stringify({setupCode:require(\"fs\").readFileSync(\"/root/setup.txt\",\"utf8\"),desktopName:\"wg736-c\"}))"'
  cx wg736-c "curl -s -m 5 -o /root/exchange.json -w '  exchange from c over WireGuard: HTTP=%{http_code}' -H 'content-type: application/json' --data-binary @/root/req.json http://10.77.0.1:8000/rest/node-access/setup-exchanges"
  echo "; answer keys: $(docker exec wg736-c node -e 'try{const o=JSON.parse(require("fs").readFileSync("/root/exchange.json","utf8"));console.log(Object.keys(o).join(","), o.code||"")}catch(e){console.log("not JSON")}')"
  cx wg736-c 'rm -f /root/setup.txt /root/req.json'; cx wg736-a 'rm -f /root/setup.txt /root/code.txt'
}

# --- owner credentials (kept in files inside the containers, never printed) and GraphQL calls with them
# gql <container> <credfile> <url> <query>: prints only the JSON answer (the credential stays in the file)
gql() {
  docker exec -e Q="$4" -e U="$3" -e F="$2" "$1" node -e '
    const cred = JSON.parse(require("fs").readFileSync(process.env.F, "utf8")).credential;
    fetch(process.env.U + "/graphql", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + cred },
      body: JSON.stringify({ query: process.env.Q }) }).then(r => r.text()).then(t => console.log(t.slice(0, 900)), e => console.log("ERR " + e.message))'
}
# rest <container> <credfile> <url>: GET with the credential
rest() {
  docker exec -e U="$3" -e F="$2" "$1" node -e '
    const cred = JSON.parse(require("fs").readFileSync(process.env.F, "utf8")).credential;
    fetch(process.env.U, { headers: { authorization: "Bearer " + cred } }).then(r => r.text()).then(t => console.log(t.slice(0, 900)), e => console.log("ERR " + e.message))'
}
creds() {  # credA on a (from the exchange c made over WireGuard, piped c -> a), credB on b (b's own local exchange)
  docker exec wg736-c cat /root/exchange.json | docker exec -i wg736-a bash -c 'umask 077; cat > /root/credA.json'
  cx wg736-c 'rm -f /root/exchange.json'
  cx wg736-b 'cd /pkg && node dist/node-access-cli.js access-code --data-dir /data --address 10.77.0.2:8000 2>&1 | grep -o "abps_[A-Za-z0-9_-]*" | head -1 > /root/code.txt
    node -e "const b=JSON.parse(Buffer.from(require(\"fs\").readFileSync(\"/root/code.txt\",\"utf8\").trim().slice(5),\"base64url\").toString());require(\"fs\").writeFileSync(\"/root/req.json\",JSON.stringify({setupCode:b.setupCode,desktopName:\"wg736-b-desktop\"}))"
    umask 077; curl -s -o /root/credB.json -w "credB exchange HTTP=%{http_code}\n" -H "content-type: application/json" --data-binary @/root/req.json http://127.0.0.1:8000/rest/node-access/setup-exchanges; rm -f /root/code.txt /root/req.json'
  echo "credA kept on a: $(cx wg736-a 'test -s /root/credA.json && echo yes')"
}
facts() {
  echo "== F1 a's access-code address (This node card): $(rest wg736-a /root/credA.json http://127.0.0.1:8000/rest/node-access/access-codes/address)"
  echo "== F2 a's network facts (Phone Setup's ways): $(rest wg736-a /root/credA.json http://127.0.0.1:8000/rest/remote-access/network)"
  echo "== F3 a's visibility now: $(gql wg736-a /root/credA.json http://127.0.0.1:8000 '{ nodeVisibility { privateNetwork localNetwork } }')"
  echo "== F4 turn on Visible on my local network on a (the VPN is not its local network): $(gql wg736-a /root/credA.json http://127.0.0.1:8000 'mutation { setNodeVisibility(localNetwork: true) { privateNetwork localNetwork } }')"
}
pair() {  # b asks a to pair, by a's WireGuard address; a's owner accepts; the answer returns to b as a new connection
  echo "== P1 b pairWithNode(a at 10.77.0.1): $(gql wg736-b /root/credB.json http://127.0.0.1:8000 'mutation { pairWithNode(address: "http://10.77.0.1:8000") { __typename } }')"
  sleep 2
  local pending; pending="$(gql wg736-a /root/credA.json http://127.0.0.1:8000 '{ pendingPairRequests { id nodeId name address machine } }')"
  echo "== P2 a pendingPairRequests: $pending"
  local id; id="$(echo "$pending" | sed -nE 's/.*"id":"([^"]+)".*/\1/p' | head -1)"
  [ -n "$id" ] && echo "== P3 a acceptPairRequest: $(gql wg736-a /root/credA.json http://127.0.0.1:8000 "mutation { acceptPairRequest(id: \"$id\") { nodeId name address } }")"
  sleep 2
  echo "== P4 b peerNodes: $(gql wg736-b /root/credB.json http://127.0.0.1:8000 '{ peerNodes { nodeId name address } }')"
  echo "== P5 a peerNodes: $(gql wg736-a /root/credA.json http://127.0.0.1:8000 '{ peerNodes { nodeId name address } }')"
}
discover() {  # what a range scan would find: POST /rest/remote/info to every address of 10.77.0.0/24 from b
  cx wg736-b 'node -e "
    const t0 = Date.now(); const hits = [];
    const ask = (i) => fetch(\"http://10.77.0.\" + i + \":8000/rest/remote/info\", { method: \"POST\", headers: { \"content-type\": \"application/json\" }, body: \"{}\", signal: AbortSignal.timeout(1500) })
      .then(async (r) => { const t = await r.text(); if (r.ok) hits.push(\"10.77.0.\" + i + \" \" + t.slice(0, 120)); else if (r.status !== 404) hits.push(\"10.77.0.\" + i + \" HTTP \" + r.status + \" \" + t.slice(0, 80)); }, () => {});
    const all = []; for (let i = 1; i < 255; i++) all.push(ask(i));
    Promise.all(all).then(() => console.log(\"scan of 254 addresses in \" + (Date.now() - t0) + \" ms; answers: \" + (hits.join(\" | \") || \"none\")));"'
}

setnet() {  # setnet <node> <cidr|''>: write AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS in the node's .env (what Server settings writes)
  cx "$1" "touch /data/.env; sed -i '/^AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=/d' /data/.env; [ -z '$2' ] || echo 'AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=$2' >> /data/.env; grep ALLOWED /data/.env || echo '(no setting)'"
}

down() {
  for n in "${NAMES[@]}"; do docker rm -f "$n" >/dev/null 2>&1 && echo "removed $n" || true; done
  docker network rm "$NET" >/dev/null 2>&1 && echo "removed $NET" || true
}

case "${1:-}" in
  up) up ;; start) start ;; test) test_ ;; creds) creds ;; facts) facts ;; pair) pair ;; discover) discover ;; visible) cx "$2" "sed -i '/^LOCAL_NETWORK_VISIBLE=/d' /data/.env; echo LOCAL_NETWORK_VISIBLE=true >> /data/.env" ;; setnet) setnet "$2" "${3:-}" ;; down) down ;;
  *) echo "usage: $0 up|start|test|setnet <node> <cidr>|down" >&2; exit 2 ;;
esac
