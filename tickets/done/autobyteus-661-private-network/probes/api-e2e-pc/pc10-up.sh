#!/bin/bash
# API-PC-10 (autobyteus-661 round 16): the test network, the T-6 stack (B joined through the real program cd8421a) and
# D1, a packaged desktop built from 426d1b06e8 whose embedded node joins through the same program.
# PM safety rule: every process below starts under env -i with an allowlist (PATH, HOME = a fresh temp folder, TMPDIR,
# USER, LANG and the run's own variables); no DATABASE_URL, ENABLE_* or *_API_KEY; every data root under /private/tmp.
set -u
R=/tmp/661-api/r16; D=/private/tmp/661-api/r16/pc10; C=$R/clone; A=$R/app-clone; N=$R/net; PC=$(cd "$(dirname "$0")" && pwd)
G=(HTTPS_PROXY=http://127.0.0.1:9 HTTP_PROXY=http://127.0.0.1:9 https_proxy=http://127.0.0.1:9 http_proxy=http://127.0.0.1:9 NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost)
P="$PATH:/usr/sbin:/sbin"
home() { mkdir -p "$D/home-$1" && (cd "$D/home-$1" && pwd -P); }
E() { local h=$1; shift; env -i PATH="$P" HOME="$(home $h)" TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 "$@"; }
mkdir -p $D/tn $D/s $D/an $D/shots
case "$D" in "$HOME"/.autobyteus*) echo "refusing: data under ~/.autobyteus"; exit 1;; esac
echo "## network $(date +%T)"; rm -f $D/tn/admin-url $D/tn/control-url
(cd $D && E tn "${G[@]}" ABN_E2E_SERVE=$D/tn ABN_E2E_ONLINE=1 ABN_E2E_SAMEUSER=1 nohup $N/e2enet.test -test.run TestServeNetwork -test.timeout 0 -test.v > $D/tn.log 2>&1 &)
for i in $(seq 1 60); do [ -f $D/tn/admin-url ] && break; sleep 1; done; echo "admin url present: $([ -f $D/tn/admin-url ] && echo yes)"
echo "## stack $(date +%T)"; rm -f $D/s/stop $D/s/stack.json
cp $PC/../api-e2e-t6/t6-stack.probe.e2e.test.ts $C/autobyteus-server-ts/tests/e2e/private-network/t6-stack.probe.e2e.test.ts
(cd $C/autobyteus-server-ts && E stack "${G[@]}" T6_STACK_DIR=$D/s ABN_NET_DIR=$D/tn ABN_BIN=$N/autobyteus-network nohup node_modules/.bin/vitest run tests/e2e/private-network/t6-stack.probe.e2e.test.ts --no-watch > $D/stack.log 2>&1 &)
for i in $(seq 1 180); do [ -f $D/s/stack.json ] && break; sleep 2; done; grep -a "STACK READY" $D/stack.log | tail -1
echo "## D1 first start (makes the data root) $(date +%T)"
rm -rf $D/d1 && mkdir -p $D/d1
(cd $A && E d1 AUTOBYTEUS_UPDATER_REPOSITORY=AutoByteus/autobyteus-workspace node autobyteus-web/scripts/isolated-app/cli.mjs start --from-worktree --data-root $D/d1 > $D/d1-start1.json 2> $D/d1-start1.err); echo "start1 exit $?"
ID=$(python3 -c "import json;print(json.load(open('$D/d1-start1.json'))['result']['instanceId'])")
(cd $A && E d1 node autobyteus-web/scripts/isolated-app/cli.mjs stop $ID > /dev/null)
python3 - "$D" <<'PY'
import json,sys
D=sys.argv[1]; s=json.load(open(D+'/s/stack.json'))
pem=s['catalog']['publicKeyPem'].strip().replace('\n','\\n')
open(D+'/d1/server-data/.env','a').write('\n# API/E2E round 16\n'+'\n'.join([f'AUTOBYTEUS_EXTENSIONS_CATALOG_URL={s["catalog"]["url"]}',f'AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY="{pem}"',f'PN_PROGRAM_BIN={s["bin"]}',f'PN_CONTROL_URL={s["controlUrl"]}',f'PN_STATE_DIR={D}/an/a','PN_HOSTNAME=abx-desk-a'])+'\n')
PY
echo "## D1 start $(date +%T)"
(cd $A && E d1 AUTOBYTEUS_UPDATER_REPOSITORY=AutoByteus/autobyteus-workspace node autobyteus-web/scripts/isolated-app/cli.mjs start --from-worktree --data-root $D/d1 > $D/d1.json 2> $D/d1.err); echo "start exit $?"
read CP SP LOG <<< "$(python3 -c "import json;r=json.load(open('$D/d1.json'))['result'];print(r['controlPort'],r['serverPort'],r['logPath'])")"
echo "D1 cdp $CP server $SP"; echo "$CP $SP $LOG" > $D/d1-ports
node $PC/cdp.mjs $CP "(async()=>{ const g=async(q)=>(await (await fetch('http://127.0.0.1:$SP/graphql',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:q})})).json()); await g('mutation{ installExtension(id: \"pn-real\"){ id } }'); for (let i=0;i<60;i++){ const e=(await g('query{ extensions(refreshCatalog: true){ extensions{ id state enabled ready } } }')).data.extensions.extensions.find(x=>x.id==='pn-real'); if (e&&e.ready) return e; await new Promise(r=>setTimeout(r,1000)); } return 'not ready'; })()"
for i in $(seq 1 60); do [ -f $D/an/a.login-url ] && break; sleep 1; done
ADMIN=$(cat $D/tn/admin-url); curl -s "$ADMIN/complete?url=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1],safe=''))" "$(cat $D/an/a.login-url)")"; echo
for i in $(seq 1 60); do grep -q "through the node's relay" $LOG && break; sleep 2; done; grep "private network" $LOG | tail -2
echo "## up $(date +%T)"
