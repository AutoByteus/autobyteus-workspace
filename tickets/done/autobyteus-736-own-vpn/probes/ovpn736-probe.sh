#!/usr/bin/env bash
# autobyteus-736: the same proof as wg736-probe.sh, on OpenVPN (2.6, tun, subnet topology, client-to-client), to decide
# whether "Use my own VPN" is VPN-agnostic. Three throwaway containers on their own Docker network:
#   ovpn736-a = the OpenVPN server and a node (10.88.0.1), ovpn736-b = a client and a node, ovpn736-c = a client, no node.
# Touches only these names and the network ovpn736-net. Keys and certificates are made inside the server container and
# copied container to container through pipes; nothing secret is printed.
# Usage: ovpn736-probe.sh up|start|test|down   (PKG=<extracted server package dir> for up)
set -euo pipefail
NAMES=(ovpn736-a ovpn736-b ovpn736-c)
NET=ovpn736-net
cx() { docker exec "$1" bash -c "$2"; }

up() {
  : "${PKG:?PKG=<extracted server package dir>}"
  docker network create "$NET" >/dev/null
  for n in "${NAMES[@]}"; do
    docker run -d --name "$n" --hostname "$n" --network "$NET" --cap-add NET_ADMIN --device /dev/net/tun \
      -v "$PKG":/pkg:ro node:22-bookworm sleep infinity >/dev/null
    cx "$n" 'apt-get update -qq >/dev/null && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq openvpn openssl iproute2 iputils-ping >/dev/null 2>&1'
  done
  # A minimal PKI made with openssl inside the server container (CA, server, two clients) and a tls-crypt key.
  cx ovpn736-a 'set -e; umask 077; mkdir -p /etc/openvpn/pki && cd /etc/openvpn/pki
    openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 2 -subj /CN=ovpn736-ca -keyout ca.key -out ca.crt 2>/dev/null
    for who in server client-b client-c; do
      openssl req -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -subj /CN=$who -keyout $who.key -out $who.csr 2>/dev/null
      ext=$([ $who = server ] && echo "extendedKeyUsage=serverAuth" || echo "extendedKeyUsage=clientAuth")
      printf "%s\n" "$ext" > $who.ext
      openssl x509 -req -in $who.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 2 -extfile $who.ext -out $who.crt 2>/dev/null
    done
    openvpn --genkey secret tc.key
    cat > /etc/openvpn/server.conf <<EOF
dev tun
proto udp
port 1194
topology subnet
server 10.88.0.0 255.255.255.0
client-to-client
keepalive 5 30
ca /etc/openvpn/pki/ca.crt
cert /etc/openvpn/pki/server.crt
key /etc/openvpn/pki/server.key
dh none
tls-crypt /etc/openvpn/pki/tc.key
ifconfig-pool-persist /etc/openvpn/ipp.txt
client-config-dir /etc/openvpn/ccd
verb 1
EOF
    mkdir -p /etc/openvpn/ccd; echo "ifconfig-push 10.88.0.2 255.255.255.0" > /etc/openvpn/ccd/client-b; echo "ifconfig-push 10.88.0.3 255.255.255.0" > /etc/openvpn/ccd/client-c
    openvpn --config /etc/openvpn/server.conf --daemon --log /var/log/ovpn.log'
  local hub; hub="$(docker inspect -f '{{(index .NetworkSettings.Networks "'"$NET"'").IPAddress}}' ovpn736-a)"
  for c in b c; do
    # the client's config, built in a and piped into the client (an .ovpn file, as a server admin hands it out)
    docker exec ovpn736-a bash -c "cd /etc/openvpn/pki; printf 'client\ndev tun\nproto udp\nremote $hub 1194\nnobind\nverb 1\n<ca>\n%s\n</ca>\n<cert>\n%s\n</cert>\n<key>\n%s\n</key>\n<tls-crypt>\n%s\n</tls-crypt>\n' \"\$(cat ca.crt)\" \"\$(cat client-$c.crt)\" \"\$(cat client-$c.key)\" \"\$(cat tc.key)\"" \
      | docker exec -i "ovpn736-$c" bash -c 'umask 077; mkdir -p /etc/openvpn; cat > /etc/openvpn/client.ovpn; openvpn --config /etc/openvpn/client.ovpn --daemon --log /var/log/ovpn.log'
  done
  sleep 6
  for n in "${NAMES[@]}"; do echo "$n: tun0 $(cx "$n" 'ip -4 -o addr show tun0 2>/dev/null | awk "{print \$4}"' || true), link $(cx "$n" 'ip -o link show tun0 2>/dev/null | grep -o "link/[a-z]*" ' || true)"; done
  cx ovpn736-c 'ping -c1 -W2 10.88.0.1 >/dev/null && echo "c reaches the server a (10.88.0.1)"; ping -c1 -W2 10.88.0.2 >/dev/null && echo "c reaches b (10.88.0.2) through the server" || echo "c does NOT reach b"'
}

start() {
  for n in ovpn736-a ovpn736-b; do
    cx "$n" 'pkill -f "^node dist/app.js" || true; sleep 1; rm -f /.dockerenv; mkdir -p /data; grep -q ^APP_ENV= /data/.env 2>/dev/null || printf "APP_ENV=production\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nLOG_LEVEL=INFO\n" >> /data/.env;
      cd /pkg && (nohup node dist/app.js --host 0.0.0.0 --port 8000 --data-dir /data > /data/server.log 2>&1 &)'
  done
  for n in ovpn736-a ovpn736-b; do
    for i in $(seq 1 60); do cx "$n" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/rest/health' | grep -q 200 && break; sleep 2; done
    echo "$n: health $(cx "$n" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/rest/health')"
  done
}

status_from() { cx "$1" "curl -s -m 5 -w ' HTTP=%{http_code}' $2/rest/remote-access/status" | sed -E 's/.*"code":"([A-Z_]+)".*HTTP=/\1 HTTP=/; s/.*"nodeId":"([^"]+)".* HTTP=/nodeId=\1 HTTP=/'; }

test_() {
  echo "== O1 c -> a over OpenVPN, no setting: $(status_from ovpn736-c http://10.88.0.1:8000)"
  for n in ovpn736-a ovpn736-b; do cx "$n" "sed -i '/^AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=/d' /data/.env; echo AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=10.88.0.0/24 >> /data/.env"; done
  start
  echo "== O2 c -> a with the range set: $(status_from ovpn736-c http://10.88.0.1:8000)"
  echo "== O3 b -> a (node to node): $(status_from ovpn736-b http://10.88.0.1:8000)"
  # the node's own view of its network (what Phone Setup's 'Your VPN' way and a provider would read): a local exchange
  cx ovpn736-a 'cd /pkg && node dist/node-access-cli.js access-code --data-dir /data --address 10.88.0.1:8000 2>&1 | grep -o "abps_[A-Za-z0-9_-]*" | head -1 > /root/code.txt
    node -e "const b=JSON.parse(Buffer.from(require(\"fs\").readFileSync(\"/root/code.txt\",\"utf8\").trim().slice(5),\"base64url\").toString());require(\"fs\").writeFileSync(\"/root/req.json\",JSON.stringify({setupCode:b.setupCode,desktopName:\"probe\"}))"
    umask 077; curl -s -o /root/cred.json -H "content-type: application/json" --data-binary @/root/req.json http://127.0.0.1:8000/rest/node-access/setup-exchanges; rm -f /root/code.txt /root/req.json
    node -e "const c=JSON.parse(require(\"fs\").readFileSync(\"/root/cred.json\",\"utf8\")).credential; fetch(\"http://127.0.0.1:8000/rest/remote-access/network\",{headers:{authorization:\"Bearer \"+c}}).then(r=>r.text()).then(t=>console.log(\"== O4 a network facts: \"+t.slice(0,400)))"; rm -f /root/cred.json'
  cx ovpn736-a "sed -i '/^LOCAL_NETWORK_VISIBLE=/d' /data/.env; echo LOCAL_NETWORK_VISIBLE=true >> /data/.env"
  start
  cx ovpn736-b 'node -e "
    const t0 = Date.now(); const hits = [];
    const ask = (i) => fetch(\"http://10.88.0.\" + i + \":8000/rest/remote/info\", { method: \"POST\", headers: { \"content-type\": \"application/json\" }, body: \"{}\", signal: AbortSignal.timeout(1500) })
      .then(async (r) => { const t = await r.text(); if (r.ok) hits.push(\"10.88.0.\" + i + \" \" + t.slice(0, 120)); }, () => {});
    const all = []; for (let i = 1; i < 255; i++) all.push(ask(i));
    Promise.all(all).then(() => console.log(\"== O5 scan of 254 addresses from b in \" + (Date.now() - t0) + \" ms; answers: \" + (hits.join(\" | \") || \"none\")));"'
}

down() {
  for n in "${NAMES[@]}"; do docker rm -f "$n" >/dev/null 2>&1 && echo "removed $n" || true; done
  docker network rm "$NET" >/dev/null 2>&1 && echo "removed $NET" || true
}

case "${1:-}" in
  up) up ;; start) start ;; test) test_ ;; down) down ;;
  *) echo "usage: $0 up|start|test|down" >&2; exit 2 ;;
esac
