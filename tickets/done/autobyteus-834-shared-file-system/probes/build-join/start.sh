# Inside my VM: a catalog server on loopback and one AutoByteus server with a data folder of its own.
set -e
export PATH=$HOME/n/bin:$PATH
mkdir -p ~/j/data ~/j/home
(umask 077; [ -e ~/j/cred ] || node -e 'process.stdout.write("own_"+require("crypto").randomBytes(32).toString("base64url"))' > ~/j/cred; printf 'Authorization: Bearer %s\n' "$(cat ~/j/cred)" > ~/j/auth)
IP=$(hostname -I | cut -d' ' -f1)
# The other node reaches this one through the Mac's forwarder (the VMs are isolated); that address is what it advertises.
case $IP in 192.168.64.10) PORT=18800;; 192.168.64.13) PORT=18801;; esac
printf 'AUTOBYTEUS_SERVER_HOST=http://192.168.64.1:%s\nAPP_ENV=test\nLOG_LEVEL=INFO\nHTTP_ACCESS_LOG_MODE=off\n' $PORT > ~/j/data/.env
# Transient system units under my account: detached from the exec session, so the call that starts them returns.
curl -sf -o /dev/null http://127.0.0.1:8911/SHA256SUMS || sudo systemd-run --quiet --collect --unit=ab834-catalog --uid=admin --gid=admin --working-directory=$HOME/j/rel python3 -m http.server 8911 --bind 127.0.0.1
sudo systemctl is-active --quiet ab834-node || sudo systemd-run --quiet --collect --unit=ab834-node --uid=admin --gid=admin --working-directory=$HOME/j/ab/autobyteus-server-ts \
  -p KillMode=process -p StandardOutput=append:$HOME/j/server.log -p StandardError=append:$HOME/j/server.log \
  env -i PATH="$PATH" HOME=$HOME/j/home TMPDIR=/tmp APP_ENV=test HTTP_ACCESS_LOG_MODE=off AUTOBYTEUS_SERVER_HOST=http://192.168.64.1:$PORT AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=192.168.64.0/24 \
  AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL="$(cat ~/j/cred)" \
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL=http://127.0.0.1:8911/extensions-catalog.json AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY="$(cat ~/j/rel/catalog.pub)" \
  AUTOBYTEUS_FILE_SERVER_PROGRAM_URL=http://127.0.0.1:8911 \
  "$HOME/n/bin/node" dist/app.js --host 0.0.0.0 --port 8000 --data-dir $HOME/j/data
for i in $(seq 1 90); do curl -sf -o /dev/null http://127.0.0.1:8000/rest/health && { echo "up after ${i}s at $IP"; exit 0; }; sleep 1; done
echo "not up"; tail -40 ~/j/server.log; exit 1
