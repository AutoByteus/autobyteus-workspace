#!/bin/bash
# API-PC-12 (autobyteus-661 round 17): the packaged desktop D1 (35f360dedb) and a plain built node C (no launch credential:
# a node this desktop does not control yet). PM safety rule: env -i with an allowlist, fresh HOMEs, data under /private/tmp.
set -u
R=/tmp/661-api/r16; D=/private/tmp/661-api/r16/pc12; C=$R/clone; A=$R/app-clone
P="$PATH:/usr/sbin:/sbin"
home() { mkdir -p "$D/home-$1" && (cd "$D/home-$1" && pwd -P); }
E() { local h=$1; shift; env -i PATH="$P" HOME="$(home $h)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 "$@"; }
case "$D" in "$HOME"/.autobyteus*) echo "refusing: data under ~/.autobyteus"; exit 1;; esac
rm -rf $D && mkdir -p $D/c/data $D/shots
PORT=$(python3 -c "import socket;s=socket.socket();s.bind(('127.0.0.1',0));print(s.getsockname()[1])")
printf 'AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:%s\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n' $PORT > $D/c/data/.env
(cd $C/autobyteus-server-ts && E c APP_ENV=test LOG_LEVEL=WARN AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:$PORT nohup node dist/app.js --host 127.0.0.1 --port $PORT --data-dir $D/c/data > $D/c.log 2>&1 &)
for i in $(seq 1 120); do curl -sf http://127.0.0.1:$PORT/rest/health >/dev/null && break; sleep 1; done; echo "C on $PORT: $(curl -s http://127.0.0.1:$PORT/rest/health | head -c 60)"
echo "$PORT $D/c/data" > $D/c-info
mkdir -p $D/d1
(cd $A && E d1 AUTOBYTEUS_UPDATER_REPOSITORY=AutoByteus/autobyteus-workspace node autobyteus-web/scripts/isolated-app/cli.mjs start --from-worktree --data-root $D/d1 > $D/d1.json 2> $D/d1.err); echo "D1 start exit $?"
python3 -c "import json;r=json.load(open('$D/d1.json'))['result'];print(r['controlPort'],r['serverPort'],r['instanceId'])" > $D/d1-ports; cat $D/d1-ports
