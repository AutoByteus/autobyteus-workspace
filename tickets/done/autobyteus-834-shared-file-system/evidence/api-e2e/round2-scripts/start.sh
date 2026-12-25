# Inside my VM: the release folder on loopback and one AutoByteus server with a data folder of its own, under env -i.
set -e
export PATH=$HOME/n/bin:$PATH
mkdir -p ~/j/data ~/j/home/.codex
IP=$(hostname -I | cut -d' ' -f1)
PORT=${1:-$(cat ~/j/port)}; printf '%s' "$PORT" > ~/j/port
printf 'AUTOBYTEUS_SERVER_HOST=http://192.168.64.1:%s\nAPP_ENV=test\nLOG_LEVEL=INFO\nHTTP_ACCESS_LOG_MODE=off\n' $PORT > ~/j/data/.env
printf 'model = "gpt-5.4-mini"\nmodel_provider = "proof"\n[model_providers.proof]\nname = "proof"\nbase_url = "http://192.168.64.1:18112/v1"\nenv_key = "PROOF_TOKEN"\nwire_api = "responses"\n' > ~/j/home/.codex/config.toml
curl -sf -o /dev/null http://127.0.0.1:8911/SHA256SUMS || sudo systemd-run --quiet --collect --unit=e834-catalog --uid=admin --gid=admin --working-directory=$HOME/j/rel python3 -m http.server 8911 --bind 127.0.0.1
curl -sf -o /dev/null http://127.0.0.1:8000/rest/health || sudo systemd-run --quiet --collect --unit=e834-node-$(date +%s) --uid=admin --gid=admin --working-directory=$HOME/j/ab/autobyteus-server-ts \
  -p KillMode=process -p StandardOutput=append:$HOME/j/server.log -p StandardError=append:$HOME/j/server.log \
  env -i PATH="$PATH" HOME=$HOME/j/home TMPDIR=/tmp USER=admin LOGNAME=admin APP_ENV=test HTTP_ACCESS_LOG_MODE=off AUTOBYTEUS_SERVER_HOST=http://192.168.64.1:$PORT \
  AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=192.168.64.0/24 AUTOBYTEUS_ALLOWED_ORIGINS=http://127.0.0.1:3841,http://127.0.0.1:3842 \
  AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL="$(cat ~/j/cred)" \
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL=http://127.0.0.1:8911/extensions-catalog.json AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY="$(cat ~/j/rel/catalog.pub)" \
  AUTOBYTEUS_FILE_SERVER_PROGRAM_URL=http://127.0.0.1:8911 TS_CONTROL_URL="$(cat ~/j/ts-url 2>/dev/null)" \
  ANTHROPIC_BASE_URL=http://192.168.64.1:18111 ANTHROPIC_AUTH_TOKEN="$(cat ~/j/pass)" PROOF_TOKEN="$(cat ~/j/pass)" \
  "$HOME/n/bin/node" dist/app.js --host 0.0.0.0 --port 8000 --data-dir $HOME/j/data
for i in $(seq 1 90); do curl -sf -o /dev/null http://127.0.0.1:8000/rest/health && { echo "up after ${i}s at $IP"; exit 0; }; sleep 1; done
echo "not up"; tail -40 ~/j/server.log; exit 1
