#!/usr/bin/env bash
# API/E2E (autobyteus-736, DEC-736-04): Your VPN on a real WireGuard network of three throwaway containers, THIS branch's
# Linux server package (built by docker-build.sh) mounted read-only. Hub and spoke: wg736-a is the WireGuard server and a
# node (10.77.0.1), wg736-b a client and a node (10.77.0.2), wg736-c a client without a node (a phone or desktop, 10.77.0.3).
# Only the names wg736-a/b/c and the network wg736-net, created and removed by exact name. Keys and owner credentials are
# made inside the containers and never printed; access codes are never printed whole.
# Usage: vpn-wg.sh up | start <node> [container] | cases | down
set -euo pipefail
NAMES=(wg736-a wg736-b wg736-c)
NET=wg736-net
PKG=/tmp/736-api/pkg/server-package
CATALOG_URL=http://host.docker.internal:47360/extensions-catalog.json
cx() { docker exec "$1" bash -c "$2"; }
c() { docker exec "$1" node /tools/c.mjs "${@:2}"; }      # the in-container client
ev() { echo "API736-V $*"; }
vpn_of() { case "$1" in wg736-a) echo 10.77.0.1 ;; wg736-b) echo 10.77.0.2 ;; wg736-c) echo 10.77.0.3 ;; esac; }
eth_of() { docker inspect -f '{{(index .NetworkSettings.Networks "'"$NET"'").IPAddress}}' "$1"; }

up() {
  docker network create "$NET" >/dev/null
  for n in "${NAMES[@]}"; do
    local extra=(); [[ "$n" == wg736-a ]] && extra=(--sysctl net.ipv4.ip_forward=1)
    docker run -d --name "$n" --hostname "$n" --network "$NET" --cap-add NET_ADMIN ${extra[@]+"${extra[@]}"} \
      -v "$PKG":/pkg:ro -v /tmp/736-api/tools:/tools:ro -v /tmp/736-api/catalog:/catalog:ro node:22-bookworm sleep infinity >/dev/null
    cx "$n" 'apt-get update -qq >/dev/null && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq iproute2 wireguard-tools iputils-ping curl >/dev/null 2>&1'
    cx "$n" 'umask 077; wg genkey > /root/wg.key; wg pubkey < /root/wg.key > /root/wg.pub; node -e "process.stdout.write(\"own_\"+require(\"crypto\").randomBytes(32).toString(\"base64url\"))" > /root/cred'
  done
  for n in "${NAMES[@]}"; do wg_up "$n" "$(vpn_of "$n")/24"; done
  for n in "${NAMES[@]}"; do ev "up $n wg0=$(cx "$n" 'ip -4 -o addr show wg0 | awk "{print \$4}"') eth0=$(eth_of "$n")"; done
  ev "up c->b through the hub: $(cx wg736-c 'ping -c1 -W2 10.77.0.2 >/dev/null && echo reachable || echo NOT')"
}
# wg_up <node> <cidr>: the node's tunnel as its VPN app makes it (hub knows each client's /32; clients know the hub for the /24)
wg_up() {
  local n=$1 cidr=$2 hub_ep; hub_ep="$(eth_of wg736-a)"
  cx "$n" "ip link add wg0 type wireguard && ip addr add $cidr dev wg0 && wg set wg0 listen-port 51820 private-key /root/wg.key && ip link set wg0 up"
  if [[ "$n" == wg736-a ]]; then
    for p in wg736-b wg736-c; do cx wg736-a "wg set wg0 peer $(docker exec "$p" cat /root/wg.pub) allowed-ips $(vpn_of "$p")/32" ; done
  else
    cx "$n" "wg set wg0 peer $(docker exec wg736-a cat /root/wg.pub) endpoint $hub_ep:51820 allowed-ips 10.77.0.0/24 persistent-keepalive 5"
  fi
}
wg_down() { cx "$1" 'ip link del wg0 2>/dev/null || true'; }   # a VPN app's disconnect removes the tunnel

# start <node>: (re)start the node's server as on a computer (no /.dockerenv), or as in a container with "container"
start() {
  local n=$1 mode=${2:-computer}
  cx "$n" "pkill -f '^node dist/app.js' || true; sleep 1; mkdir -p /data; [ '$mode' = container ] && touch /.dockerenv || rm -f /.dockerenv
    grep -q ^APP_ENV= /data/.env 2>/dev/null || printf 'APP_ENV=production\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nLOG_LEVEL=INFO\n' >> /data/.env
    cd /pkg && (AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=\"\$(cat /root/cred)\" AUTOBYTEUS_EXTENSIONS_CATALOG_URL=$CATALOG_URL AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY=\"\$(cat /catalog/catalog-key.pem)\" \
      nohup node dist/app.js --host 0.0.0.0 --port 8000 --data-dir /data >> /data/server.log 2>&1 &)"
  for i in $(seq 1 90); do cx "$n" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/rest/health' | grep -q 200 && break; sleep 2; done
  ev "start $n ($mode) health $(cx "$n" 'curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/rest/health')"
}
VPNQ='{ privateNetwork { vpn { state vpns { address range interface } inUse { address range } previous { range address } } } }'
EXTQ='{ extensions(refreshCatalog: true) { extensions { id state enabled ready notAvailableReason installedVersion } } }'
vpn() { c "$1" gql "$VPNQ"; }
ext() { c "$1" gql "$EXTQ" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const e=JSON.parse(s).data.extensions.extensions.filter(x=>x.id!=="voice-input");console.log(JSON.stringify(e))}catch{console.log(s.slice(0,400))}})'; }
install_own_vpn() {
  c "$1" gql 'mutation { installExtension(id: "private-network-own-vpn") { id state } }' >/dev/null
  for i in $(seq 1 60); do ext "$1" | grep -q '"id":"private-network-own-vpn","state":"installed"' && break; sleep 1; done
}
switch_preview() { c "$1" rest GET "/rest/private-network/provider-switch?to=$2"; }

cases() {
  local a_eth b_eth; a_eth="$(eth_of wg736-a)"; b_eth="$(eth_of wg736-b)"
  # V00 REQ-007: a node in a container does not offer Your VPN
  start wg736-b container
  ev "V00 b in a container: extensions $(ext wg736-b)"
  start wg736-a; start wg736-b

  # V01 install on a: offered, not yet used; a VPN client is not admitted yet
  install_own_vpn wg736-a
  ev "V01 a extensions $(ext wg736-a)"
  ev "V01 a vpn $(vpn wg736-a)"
  ev "V01 c->a over WireGuard before Use: $(c wg736-c status http://10.77.0.1:8000)"

  # V02 Use: admitted at once, no restart
  ev "V02 a useVpnNetwork $(c wg736-a gql 'mutation { useVpnNetwork(address: "10.77.0.1") { state inUse { address range } } }')"
  ev "V02 c->a over WireGuard after Use: $(c wg736-c status http://10.77.0.1:8000)"
  ev "V02 c->a over the Docker LAN ($a_eth): $(c wg736-c status http://$a_eth:8000)"

  # V03 the access code carries the VPN address
  ev "V03 a access-code address $(c wg736-a rest GET /rest/node-access/access-codes/address)"
  ev "V03 a created access code points to $(c wg736-a code-address)"

  # V04 visible and found (b also uses Your VPN)
  install_own_vpn wg736-b
  ev "V04 b useVpnNetwork $(c wg736-b gql 'mutation { useVpnNetwork(address: "10.77.0.2") { state } }')"
  for n in wg736-a wg736-b; do c "$n" gql 'mutation { setNodeVisibility(privateNetwork: true) { privateNetwork } }' >/dev/null; done
  sleep 2
  ev "V04 b found $(c wg736-b gql '{ foundNodes { privateNetwork { state nodes { nodeId name address provider } } } }')"

  # V05 pair over the VPN: provider recorded, no machine
  ev "V05 b pairWithNode(a) $(c wg736-b gql 'mutation { pairWithNode(address: "http://10.77.0.1:8000") { state requestId } }')"
  sleep 2
  local id; id="$(c wg736-a gql '{ pendingPairRequests { id } }' | sed -nE 's/.*"id":"([^"]+)".*/\1/p' | head -1)"
  ev "V05 a acceptPairRequest $(c wg736-a gql "mutation { acceptPairRequest(id: \"$id\") { nodeId address provider machine paired } }")"
  sleep 2
  ev "V05 b peerNodes $(c wg736-b gql '{ peerNodes { nodeId address provider machine paired } }')"
  ev "V05 a peerNodes $(c wg736-a gql '{ peerNodes { nodeId address provider machine paired } }')"
  local a_id; a_id="$(c wg736-a nodeid)"
  ev "V05 b->a availability $(c wg736-b gql "{ peerNodeAvailability(nodeId: \"$a_id\") { available refusalCode } }")"

  # V06 the VPN goes off on a and comes back: used again
  wg_down wg736-a; sleep 3
  ev "V06 a vpn after its VPN went off $(vpn wg736-a)"
  ev "V06 b->a availability while off $(c wg736-b gql "{ peerNodeAvailability(nodeId: \"$a_id\") { available refusalCode } }")"
  wg_up wg736-a 10.77.0.1/24; sleep 6
  ev "V06 a vpn after it came back $(vpn wg736-a)"
  ev "V06 c->a over WireGuard again: $(c wg736-c status http://10.77.0.1:8000)"
  ev "V06 b->a availability again $(c wg736-b gql "{ peerNodeAvailability(nodeId: \"$a_id\") { available refusalCode } }")"

  # V07 a different range on a: offered, not used
  wg_down wg736-a; cx wg736-a 'ip link add wg0 type wireguard && ip addr add 10.79.0.1/24 dev wg0 && wg set wg0 private-key /root/wg.key && ip link set wg0 up'; sleep 3
  ev "V07 a vpn with a different range $(vpn wg736-a)"
  wg_down wg736-a; wg_up wg736-a 10.77.0.1/24; sleep 6
  ev "V07 a vpn back on its range $(vpn wg736-a)"

  # V08 NAS-66: a full tunnel on b (the default route through wg0, as wg-quick with AllowedIPs 0.0.0.0/0, in its own
  # table 51820); the Docker LAN stays directly connected on eth0. A LAN address is refused, the VPN client admitted.
  ev "V08 control: c->b over the Docker LAN ($b_eth) with a split tunnel: $(c wg736-c status http://$b_eth:8000)"
  cx wg736-b "wg set wg0 peer $(docker exec wg736-a cat /root/wg.pub) allowed-ips 0.0.0.0/0 && ip route add default dev wg0 table 51820 && ip rule add not fwmark 51820 table 51820 priority 100 && ip rule add table main suppress_prefixlength 0 priority 99 && wg set wg0 fwmark 51820"
  sleep 4
  ev "V08 b routes $(cx wg736-b 'ip -4 route show table all | grep -E "wg0|default" | tr "\n" ";"')"
  ev "V08 b vpn in a full tunnel $(vpn wg736-b)"
  ev "V08 c->b over the Docker LAN ($b_eth) in b's full tunnel: $(c wg736-c status http://$b_eth:8000)"
  ev "V08 c->b over WireGuard (10.77.0.2): $(c wg736-c status http://10.77.0.2:8000)"
  cx wg736-b "ip rule del priority 99; ip rule del priority 100; ip route del default dev wg0 table 51820; wg set wg0 fwmark 0 peer $(docker exec wg736-a cat /root/wg.pub) allowed-ips 10.77.0.0/24"
  sleep 3
  ev "V08 b vpn back to the /24 $(vpn wg736-b)"

  # V09 the switch from Your VPN to an overlay that never joins: held, rolled back after 60 s; a VPN client watches
  c wg736-a gql 'mutation { installExtension(id: "pn-never") { id state } }' >/dev/null; sleep 5
  ev "V09 a preview to pn-never $(switch_preview wg736-a pn-never)"
  ( c wg736-c watch http://10.77.0.1:8000 80 /tmp/watch-v09.jsonl > /tmp/736-api/logs/watch-v09.out 2>&1 & )
  sleep 1
  ev "V09 a POST switch to pn-never $(c wg736-a rest POST /rest/private-network/provider-switch '{"to":"pn-never"}')"
  sleep 5
  ev "V09 a during the wait: extensions $(ext wg736-a)"
  sleep 75
  ev "V09 c watched a over WireGuard through the switch: $(cat /tmp/736-api/logs/watch-v09.out)"
  ev "V09 a lastSwitch read on a new request $(switch_preview wg736-a pn-never)"
  ev "V09 a vpn after the rollback $(vpn wg736-a)"
  ev "V09 c->a after the rollback: $(c wg736-c status http://10.77.0.1:8000)"

  # V10 the switch to an overlay that joins: switched, the hold released, visibility off
  c wg736-a gql 'mutation { installExtension(id: "pn-joins") { id state } }' >/dev/null; sleep 5
  ev "V10 a POST switch to pn-joins $(c wg736-a rest POST /rest/private-network/provider-switch '{"to":"pn-joins"}')"
  sleep 8
  ev "V10 a lastSwitch $(switch_preview wg736-a pn-joins)"
  ev "V10 a visibility $(c wg736-a gql '{ nodeVisibility { privateNetwork localNetwork } }')"
  ev "V10 c->a over WireGuard after the switch away from Your VPN: $(c wg736-c status http://10.77.0.1:8000)"

  # V11 the switch from the overlay back to Your VPN, a VPN client watching
  ( c wg736-c watch http://10.77.0.1:8000 25 /tmp/watch-v11.jsonl > /tmp/736-api/logs/watch-v11.out 2>&1 & )
  ev "V11 a POST switch to Your VPN $(c wg736-a rest POST /rest/private-network/provider-switch '{"to":"private-network-own-vpn","address":"10.77.0.1"}')"
  sleep 28
  ev "V11 c watched a: $(cat /tmp/736-api/logs/watch-v11.out)"
  ev "V11 a lastSwitch $(switch_preview wg736-a private-network-own-vpn)"
  ev "V11 a vpn $(vpn wg736-a)"

  # V12 REQ-008: remove Your VPN while on and visible
  c wg736-a gql 'mutation { setNodeVisibility(privateNetwork: true) { privateNetwork } }' >/dev/null
  ev "V12 a visibility before $(c wg736-a gql '{ nodeVisibility { privateNetwork } }')"
  ev "V12 a removeExtension $(c wg736-a gql 'mutation { removeExtension(id: "private-network-own-vpn") { id state } }')"
  sleep 3
  ev "V12 a visibility after $(c wg736-a gql '{ nodeVisibility { privateNetwork } }')"
  ev "V12 c->a over WireGuard after the removal: $(c wg736-c status http://10.77.0.1:8000)"
  ev "V12 a choice.json gone: $(cx wg736-a 'ls /data/extensions/private-network-own-vpn 2>&1 | head -2')"
}

down() {
  for n in "${NAMES[@]}"; do docker rm -f "$n" >/dev/null 2>&1 && echo "removed $n" || true; done
  docker network rm "$NET" >/dev/null 2>&1 && echo "removed $NET" || true
}

case "${1:-}" in
  up) up ;; start) start "$2" "${3:-computer}" ;; cases) cases ;; down) down ;;
  *) echo "usage: $0 up|start <node> [container]|cases|down" >&2; exit 2 ;;
esac
