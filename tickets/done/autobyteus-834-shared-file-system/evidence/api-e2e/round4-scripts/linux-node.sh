# Inside my Linux VM: the released node package (v1.5.21-beta.5, linux-arm64), one server under env -i with its own data.
set -e
PORT=$1
sudo rm -rf /usr/local/lib/autobyteus-files /Volumes/autobyteus-files /etc/sudoers.d/autobyteus-files
if [ ! -d ~/j/node/dist ]; then rm -rf ~/j/ab ~/j/data ~/j/home; mkdir -p ~/j/node && tar -xzf ~/j/node.tar.gz -C ~/j/node; fi
mkdir -p ~/j/data ~/j/home; chmod 700 ~/j
[ -f ~/j/cred ] || { printf 'own_%s' "$(openssl rand -hex 24)" > ~/j/cred; printf 'authorization: Bearer %s' "$(cat ~/j/cred)" > ~/j/auth; chmod 600 ~/j/cred ~/j/auth; }
printf 'AUTOBYTEUS_SERVER_HOST=http://192.168.64.1:%s\nAPP_ENV=test\nLOG_LEVEL=INFO\nHTTP_ACCESS_LOG_MODE=off\n' $PORT > ~/j/data/.env
curl -sf -o /dev/null http://127.0.0.1:8911/SHA256SUMS || sudo systemd-run --quiet --collect --unit=e834-catalog --uid=admin --gid=admin --working-directory=$HOME/j/rel python3 -m http.server 8911 --bind 127.0.0.1
curl -sf -o /dev/null http://127.0.0.1:8000/rest/health || sudo systemd-run --quiet --collect --unit=e834-node-$(date +%s) --uid=admin --gid=admin --working-directory=$HOME/j/node \
  -p KillMode=process -p StandardOutput=append:$HOME/j/server.log -p StandardError=append:$HOME/j/server.log \
  env -i PATH="$HOME/n/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" HOME=$HOME/j/home TMPDIR=/tmp USER=admin LOGNAME=admin APP_ENV=test HTTP_ACCESS_LOG_MODE=off \
  AUTOBYTEUS_SERVER_HOST=http://192.168.64.1:$PORT AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=192.168.64.0/24 AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL="$(cat ~/j/cred)" \
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL=http://127.0.0.1:8911/extensions-catalog.json AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY="$(cat ~/j/rel/catalog.pub)" \
  AUTOBYTEUS_FILE_SERVER_PROGRAM_URL=http://127.0.0.1:8911 \
  "$HOME/n/bin/node" dist/app.js --host 0.0.0.0 --port 8000 --data-dir $HOME/j/data
for i in $(seq 1 120); do curl -sf -o /dev/null http://127.0.0.1:8000/rest/health && { echo "up after ${i}s"; exit 0; }; sleep 1; done
echo "not up"; tail -30 ~/j/server.log; exit 1
