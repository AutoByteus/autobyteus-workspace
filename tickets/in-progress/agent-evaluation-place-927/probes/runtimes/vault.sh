. /private/tmp/e927rt/env.sh
cd /Applications/AutoByteus.app/Contents/Resources/server
nohup env -i HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" SHELL="$SHELL" PATH="$PATH" TMPDIR="$TMPDIR" ELECTRON_RUN_AS_NODE=1 "$PROG" "$ENTRY" --port 29780 --host 127.0.0.1 --data-dir "$HOME/.autobyteus-test/sharing-node" > $T/vault.log 2>&1 < /dev/null &
echo $! > $T/vault.pid
for i in $(seq 1 120); do c=$(curl -sk -m 3 -o /dev/null -w '%{http_code}' https://127.0.0.1:29780/rest/health); [ "$c" = 200 ] && break; sleep 1; done
echo "key server: $c after $i s"
