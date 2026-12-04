#!/usr/bin/env bash
# API-37 round 3: the devkit's standalone host runs Lead Radar (bd9f1b7 build); output is the evidence body.
S=/root/.autobyteus-e2e/a36/devkit-scratch; APP=/root/.autobyteus-e2e/a36/app2; SRV=/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/autobyteus-server-ts
DATA=/root/.autobyteus-e2e/a36/api37r3/data; PORT=28437; BASE=http://127.0.0.1:$PORT
rm -rf /root/.autobyteus-e2e/a36/api37r3; mkdir -p $DATA
cd $APP
export APP_ENV=test
echo "## Host start"
echo '$ APP_ENV=test autobyteus-app start --autobyteus <server dir> --package-root dist/importable-package --data-dir <scratch>/api37r3/data --host 127.0.0.1 --port 28437'
nohup node $S/dist/cli.js start --autobyteus $SRV --package-root dist/importable-package --data-dir $DATA --host 127.0.0.1 --port $PORT > /root/.autobyteus-e2e/a36/logs/api-37-r3-host.log 2>&1 &
HOST=$!
for i in $(seq 1 120); do grep -q "Standalone application ready" /root/.autobyteus-e2e/a36/logs/api-37-r3-host.log && break; sleep 1; done
grep "Standalone application ready" /root/.autobyteus-e2e/a36/logs/api-37-r3-host.log
call() { curl -s -m 20 -w ' [HTTP %{http_code}]' -X POST -H 'content-type: application/json' -d "$2" "$BASE/_autobyteus/backend/$1"; echo; }
cfg() { echo "\$ autobyteus-app config $*"; node $S/dist/cli.js config "$@" --autobyteus $SRV --package-root dist/importable-package --data-dir $DATA 2>&1; echo "exit $?"; }
echo; echo "## getSettings on a fresh standalone data dir"; call queries/getSettings '{"input":{}}'
echo; echo "## Configuration through the devkit"
cfg list
cfg set maxLeads 25
cfg set maxLeads 0
echo; echo "## startSearch with no key (the defaults otherwise), and with a bad target"
echo '$ startSearch {"target":"cal.com"}'; call commands/startSearch '{"input":{"target":"cal.com"}}'
echo '$ startSearch {"target":""}'; call commands/startSearch '{"input":{"target":""}}'
echo; echo "## No site chosen (and still no key): the site refusal comes first"
cfg set platforms ""
call queries/getSettings '{"input":{}}'
echo '$ startSearch {"target":"cal.com"}'; call commands/startSearch '{"input":{"target":"cal.com"}}'
cfg clear platforms
echo; echo "## The key through the devkit (stdin, hidden): a synthetic key that real Tavily will refuse"
echo '$ echo <synthetic key> | autobyteus-app config set-secret tavilyApiKey'
echo "tvly-synthetic-standalone-$RANDOM$RANDOM" | node $S/dist/cli.js config set-secret tavilyApiKey --autobyteus $SRV --package-root dist/importable-package --data-dir $DATA 2>&1; echo "exit $?"
cfg list
call queries/getSettings '{"input":{}}'
echo; echo "## A search with the key set: the page read goes to the real api.tavily.com with the synthetic key, so Tavily answers 401"
echo '$ startSearch {"target":"cal.com"}'
OUT=$(call commands/startSearch '{"input":{"target":"cal.com"}}'); echo "$OUT"
SID=$(echo "$OUT" | python3 -c "import sys,json,re; t=sys.stdin.read(); print(json.loads(t[:t.rindex('[HTTP')])['result']['searchId'])")
for i in $(seq 1 90); do
  R=$(call queries/getSearch "{\"input\":{\"searchId\":\"$SID\"}}"); echo "$R" | grep -q '"status":"running"' || break; sleep 4
done
echo "$R" | python3 -c "import sys,json; t=sys.stdin.read(); d=json.loads(t[:t.rindex('[HTTP')])['result']; print('getSearch ->', json.dumps({k:d[k] for k in ('status','stage','failureKind','failureMessage')}))"
echo; echo "## Stop: SIGINT to the devkit process"
kill -INT $HOST; sleep 6
echo "devkit/engine processes left mentioning the port or data dir: $(ps aux | grep -E "28437|api37r3" | grep -v grep | wc -l)"
