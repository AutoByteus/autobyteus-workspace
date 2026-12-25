#!/bin/bash
set -euo pipefail
sudo mkdir -p /etc/headscale /var/lib/headscale /var/run/headscale /var/run/tailscale /tmp/ts
cat <<'CFG' | sudo tee /etc/headscale/config.yaml >/dev/null
server_url: http://127.0.0.1:8080
listen_addr: 127.0.0.1:8080
metrics_listen_addr: 127.0.0.1:9090
grpc_listen_addr: 127.0.0.1:50443
grpc_allow_insecure: false
noise:
  private_key_path: /var/lib/headscale/noise_private.key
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
    path: /var/lib/headscale/db.sqlite
dns:
  magic_dns: false
  override_local_dns: false
  nameservers:
    global: []
unix_socket: /var/run/headscale/headscale.sock
log:
  level: info
CFG
sudo systemd-run --unit=ab953-headscale --quiet /usr/local/bin/headscale serve
for i in $(seq 1 40); do curl -fsS http://127.0.0.1:8080/health >/dev/null 2>&1 && break; sleep 0.5; done
curl -fsS http://127.0.0.1:8080/health; echo
sudo systemd-run --unit=ab953-tailscaled --quiet --setenv=TS_NO_LOGS_NO_SUPPORT=true /usr/local/bin/tailscaled --state=/tmp/ts/state --socket=/var/run/tailscale/tailscaled.sock
sudo headscale users create probe >/dev/null
uid="$(sudo headscale users list -o json | python3 -I -c 'import json,sys; print(json.load(sys.stdin)[0]["id"])')"
key="$(sudo headscale preauthkeys create --user "$uid" --reusable -o json | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["key"])')"
sleep 2
sudo tailscale up --login-server http://127.0.0.1:8080 --authkey "$key" --accept-dns=false --hostname=probe --timeout=40s
echo "up: tailscale ip -4 -> $(tailscale ip -4)"
ip -4 addr show dev tailscale0
