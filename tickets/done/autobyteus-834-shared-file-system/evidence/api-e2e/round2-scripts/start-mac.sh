#!/bin/bash
# Inside my macOS VM, run by a LaunchAgent in the logged-in session (as the desktop app would be): one AutoByteus
# server with a data folder of its own, under env -i.
set -e
mkdir -p ~/j/data ~/j/home
printf 'AUTOBYTEUS_SERVER_HOST=http://192.168.64.1:18803\nAPP_ENV=test\nLOG_LEVEL=INFO\nHTTP_ACCESS_LOG_MODE=off\n' > ~/j/data/.env
curl -sf -o /dev/null http://127.0.0.1:8911/SHA256SUMS || { nohup /usr/bin/python3 -I -m http.server 8911 --bind 127.0.0.1 --directory "$HOME/j/rel" > ~/j/http.log 2>&1 & sleep 1; }
cd ~/j/ab/autobyteus-server-ts
exec env -i PATH=$HOME/n/bin:/usr/bin:/bin:/usr/sbin:/sbin HOME=$HOME/j/home TMPDIR=/tmp USER=admin LOGNAME=admin APP_ENV=test HTTP_ACCESS_LOG_MODE=off \
  AUTOBYTEUS_SERVER_HOST=http://192.168.64.1:18803 AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=192.168.64.0/24 AUTOBYTEUS_ALLOWED_ORIGINS=http://127.0.0.1:3841 \
  AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL="$(cat ~/j/cred)" \
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL=http://127.0.0.1:8911/extensions-catalog.json AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY="$(cat ~/j/rel/catalog.pub)" \
  AUTOBYTEUS_FILE_SERVER_PROGRAM_URL=http://127.0.0.1:8911 \
  ANTHROPIC_BASE_URL=http://192.168.64.1:18111 ANTHROPIC_AUTH_TOKEN="$(cat ~/j/pass)" \
  "$HOME/n/bin/node" dist/app.js --host 0.0.0.0 --port 8000 --data-dir "$HOME/j/data"
