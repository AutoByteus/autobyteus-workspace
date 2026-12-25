#!/bin/bash
# API-16: a control server and a real tailscaled inside the throwaway macOS VM. No account of anyone's is used.
set -euo pipefail
eval "$(/opt/homebrew/bin/brew shellenv)"
L="$HOME/lab"; mkdir -p "$L/hs"
cat > "$L/hs/config.yaml" <<CFG
server_url: http://127.0.0.1:8080
listen_addr: 127.0.0.1:8080
metrics_listen_addr: 127.0.0.1:9090
grpc_listen_addr: 127.0.0.1:50443
grpc_allow_insecure: false
noise:
  private_key_path: $L/hs/noise_private.key
prefixes:
  v4: 100.64.0.0/10
  v6: fd7a:115c:a1e0::/48
  allocation: sequential
derp:
  server:
    enabled: false
  urls:
    - https://controlplane.tailscale.com/derpmap/default
  auto_update_enabled: false
database:
  type: sqlite
  sqlite:
    path: $L/hs/db.sqlite
dns:
  magic_dns: false
  override_local_dns: false
  nameservers:
    global: []
unix_socket: $L/hs/headscale.sock
log:
  level: info
CFG
hs() { "$L/bin/headscale" -c "$L/hs/config.yaml" "$@"; }
pgrep -f "bin/headscale -c" >/dev/null || nohup "$L/bin/headscale" -c "$L/hs/config.yaml" serve > "$L/headscale.log" 2>&1 &
for i in $(seq 1 60); do curl -fsS http://127.0.0.1:8080/health >/dev/null 2>&1 && break; sleep 0.5; done
curl -fsS http://127.0.0.1:8080/health; echo
sudo sh -c "PATH=/usr/bin:/bin:/usr/sbin:/sbin TS_NO_LOGS_NO_SUPPORT=true nohup $(command -v tailscaled) --state=$L/ts.state > $L/tailscaled.log 2>&1 &"
sleep 3
hs users create probe >/dev/null 2>&1 || true
uid="$(hs users list -o json | python3 -I -c 'import json,sys; print(json.load(sys.stdin)[0]["id"])')"
key="$(hs preauthkeys create --user "$uid" --reusable -o json | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["key"])')"
sudo "$(command -v tailscale)" up --login-server http://127.0.0.1:8080 --authkey "$key" --accept-dns=false --hostname=probe --timeout=60s
echo "up: tailscale ip -4 -> $(tailscale ip -4)"
ifconfig | awk '/^utun/{i=$0} $1=="inet" && $2 ~ /^100\./{print i; print}'
