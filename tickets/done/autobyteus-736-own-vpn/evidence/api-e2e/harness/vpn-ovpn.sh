#!/usr/bin/env bash
# API/E2E (autobyteus-736, DEC-736-04): the Your VPN subset on a real OpenVPN 2.6 network (tun, subnet topology,
# client-to-client) of three throwaway containers, THIS branch's built server package mounted read-only.
# ovpn736-a = the OpenVPN server and a node (10.88.0.1), ovpn736-b = a client and a node (10.88.0.2), ovpn736-c = a client
# without a node (10.88.0.3). Only these names and the network ovpn736-net. PKI, keys and owner credentials are made in
# the containers and never printed; access codes are never printed whole.
# Usage: vpn-ovpn.sh up | cases | down
set -euo pipefail
NAMES=(ovpn736-a ovpn736-b ovpn736-c)
NET=ovpn736-net
PKG=/tmp/736-api/pkg/server-package
CATALOG_URL=http://host.docker.internal:47360/extensions-catalog.json
cx() { docker exec "$1" bash -c "$2"; }
c() { docker exec "$1" node /tools/c.mjs "${@:2}"; }
ev() { echo "API736-O $*"; }
eth_of() { docker inspect -f '{{(index .NetworkSettings.Networks "'"$NET"'").IPAddress}}' "$1"; }

up() {
  docker network create "$NET" >/dev/null
  for n in "${NAMES[@]}"; do
    docker run -d --name "$n" --hostname "$n" --network "$NET" --cap-add NET_ADMIN --device /dev/net/tun \
      -v "$PKG":/pkg:ro -v /tmp/736-api/tools:/tools:ro -v /tmp/736-api/catalog:/catalog:ro node:22-bookworm sleep infinity >/dev/null
    cx "$n" 'apt-get update -qq >/dev/null && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq openvpn openssl iproute2 iputils-ping curl >/dev/null 2>&1'
    cx "$n" 'umask 077; node -e "process.stdout.write(\"own_\"+require(\"crypto\").randomBytes(32).toString(\"base64url\"))" > /root/cred'
  done
  cx ovpn736-a 'set -e; umask 077; mkdir -p /etc/openvpn/pki && cd /etc/openvpn/pki
    openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 2 -subj /CN=ovpn736-ca -keyout ca.key -out ca.crt 2>/dev/null
    for who in server client-b client-c; do
      openssl req -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -subj /CN=$who -keyout $who.key -out $who.csr 2>/dev/null
      ext=$([ $who = server ] && echo "extendedKeyUsage=serverAuth" || echo "extendedKeyUsage=clientAuth")
      printf "%s\n" "$ext" > $who.ext
      openssl x509 -req -in $who.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 2 -extfile $who.ext -out $who.crt 2>/dev/null
    done
    openvpn --genkey secret tc.key
    printf "dev tun\nproto udp\nport 1194\ntopology subnet\nserver 10.88.0.0 255.255.255.0\nclient-to-client\nkeepalive 5 30\nca /etc/openvpn/pki/ca.crt\ncert /etc/openvpn/pki/server.crt\nkey /etc/openvpn/pki/server.key\ndh none\ntls-crypt /etc/openvpn/pki/tc.key\nclient-config-dir /etc/openvpn/ccd\nverb 1\n" > /etc/openvpn/server.conf
    mkdir -p /etc/openvpn/ccd; echo "ifconfig-push 10.88.0.2 255.255.255.0" > /etc/openvpn/ccd/client-b; echo "ifconfig-push 10.88.0.3 255.255.255.0" > /etc/openvpn/ccd/client-c
    openvpn --config /etc/openvpn/server.conf --daemon --log /var/log/ovpn.log'
  local hub; hub="$(eth_of ovpn736-a)"
  for x in b c; do
    docker exec ovpn736-a bash -c "cd /etc/openvpn/pki; printf 'client\ndev tun\nproto udp\nremote $hub 1194\nnobind\nverb 1\n<ca>\n%s\n</ca>\n<cert>\n%s\n</cert>\n<key>\n%s\n</key>\n<tls-crypt>\n%s\n</tls-crypt>\n' \"\$(cat ca.crt)\" \"\$(cat client-$x.crt)\" \"\$(cat client-$x.key)\" \"\$(cat tc.key)\"" \
      | docker exec -i "ovpn736-$x" bash -c 'umask 077; mkdir -p /etc/openvpn; cat > /etc/openvpn/client.ovpn; openvpn --config /etc/openvpn/client.ovpn --daemon --log /var/log/ovpn.log'
  done
  sleep 8
  for n in "${NAMES[@]}"; do ev "up $n tun0=$(cx "$n" 'ip -4 -o addr show tun0 2>/dev/null | awk "{print \$4}"' || true) eth0=$(eth_of "$n")"; done
  for n in ovpn736-a ovpn736-b; do
    cx "$n" "rm -f /.dockerenv; mkdir -p /data; printf 'APP_ENV=production\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nLOG_LEVEL=INFO\n' > /data/.env
      cd /pkg && (AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=\"\$(cat /root/cred)\" AUTOBYTEUS_EXTENSIONS_CATALOG_URL=$CATALOG_URL AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY=\"\$(cat /catalog/catalog-key.pem)\" \
        nohup node dist/app.js --host 0.0.0.0 --port 8000 --data-dir /data >> /data/server.log 2>&1 &)"
  done
  for n in ovpn736-a ovpn736-b; do
    for i in $(seq 1 90); do cx "$n" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/rest/health' | grep -q 200 && break; sleep 2; done
    ev "start $n health $(cx "$n" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/rest/health')"
  done
}

VPNQ='{ privateNetwork { vpn { state vpns { address range interface } inUse { address range } previous { range address } } } }'
install_own_vpn() {
  c "$1" gql 'mutation { installExtension(id: "private-network-own-vpn") { id state } }' >/dev/null
  for i in $(seq 1 60); do c "$1" gql '{ extensions { extensions { id state } } }' | grep -q '"id":"private-network-own-vpn","state":"installed"' && break; sleep 1; done
}

cases() {
  install_own_vpn ovpn736-a; install_own_vpn ovpn736-b
  ev "O01 a vpn offered $(c ovpn736-a gql "$VPNQ")"
  ev "O01 c->a over OpenVPN before Use: $(c ovpn736-c status http://10.88.0.1:8000)"
  ev "O02 a useVpnNetwork $(c ovpn736-a gql 'mutation { useVpnNetwork(address: "10.88.0.1") { state inUse { address range } } }')"
  ev "O02 c->a over OpenVPN after Use: $(c ovpn736-c status http://10.88.0.1:8000)"
  ev "O02 c->a over the Docker LAN: $(c ovpn736-c status http://$(eth_of ovpn736-a):8000)"
  ev "O03 a created access code points to $(c ovpn736-a code-address)"
  ev "O04 b useVpnNetwork $(c ovpn736-b gql 'mutation { useVpnNetwork(address: "10.88.0.2") { state } }')"
  for n in ovpn736-a ovpn736-b; do c "$n" gql 'mutation { setNodeVisibility(privateNetwork: true) { privateNetwork } }' >/dev/null; done
  sleep 2
  ev "O04 b found $(c ovpn736-b gql '{ foundNodes { privateNetwork { state nodes { nodeId name address provider } } } }')"
  ev "O05 b pairWithNode(a) $(c ovpn736-b gql 'mutation { pairWithNode(address: "http://10.88.0.1:8000") { state requestId } }')"
  sleep 2
  local id; id="$(c ovpn736-a gql '{ pendingPairRequests { id } }' | sed -nE 's/.*"id":"([^"]+)".*/\1/p' | head -1)"
  ev "O05 a acceptPairRequest $(c ovpn736-a gql "mutation { acceptPairRequest(id: \"$id\") { nodeId address provider machine paired } }")"
  sleep 2
  ev "O05 b peerNodes $(c ovpn736-b gql '{ peerNodes { nodeId address provider machine paired } }')"
  ev "O05 b->a availability $(c ovpn736-b gql "{ peerNodeAvailability(nodeId: \"$(c ovpn736-a nodeid)\") { available refusalCode } }")"
  # the VPN client disconnects on a's side (the server's tunnel restarts) and comes back
  cx ovpn736-a 'pkill -x openvpn; sleep 1; ip link show tun0 >/dev/null 2>&1 && echo still || true'; sleep 3
  ev "O06 a vpn while OpenVPN is down $(c ovpn736-a gql "$VPNQ")"
  cx ovpn736-a 'openvpn --config /etc/openvpn/server.conf --daemon --log /var/log/ovpn.log'; sleep 15
  ev "O06 a vpn after OpenVPN came back $(c ovpn736-a gql "$VPNQ")"
  ev "O06 c->a over OpenVPN again: $(c ovpn736-c status http://10.88.0.1:8000)"
}

down() {
  for n in "${NAMES[@]}"; do docker rm -f "$n" >/dev/null 2>&1 && echo "removed $n" || true; done
  docker network rm "$NET" >/dev/null 2>&1 && echo "removed $NET" || true
}

case "${1:-}" in
  up) up ;; cases) cases ;; down) down ;;
  *) echo "usage: $0 up|cases|down" >&2; exit 2 ;;
esac
