#!/usr/bin/env bash
# API-14 (AC-005): `dev` against the real released engine v1.5.15-beta.7, in its own session (its own foreground process group, as a terminal gives).
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
export HOME=$W/final/home
P=$W/final/p14; PORT=18970; URL=http://127.0.0.1:$PORT
rm -rf $P; cd $W/final
npx --yes --package @autobyteus/application-devkit autobyteus-app create p14 --id p14 --name "P14 Plain" 2>&1 | grep -v "^npm notice"
cd $P && npm install --no-audit --no-fund 2>&1 | tail -1
LOG=$W/final/api14-dev.log; ENGLOG=$W/final/api14-engine-events.log; rm -f $LOG $ENGLOG
echo "engine processes before: $(engine_count); port $PORT before: $(http $URL/)"
echo "== start: npm run dev -- --no-open --port $PORT --autobyteus <extracted beta.7>   ($(now))"
setsid env AB45_EXIT_LOG=$ENGLOG NODE_OPTIONS="--require $W/scripts/exit-logger.cjs" bash -c "npm run dev -- --no-open --port $PORT --autobyteus $BETA7 > $LOG 2>&1; echo \"[wrapper] npm run dev ended with exit code \$?\" >> $LOG" &
sleep 0.5
wait_for $LOG "Standalone application ready" 90 && echo "ready line seen ($(now))" || { echo "NO READY LINE"; tail -20 $LOG; }
grep -E "^Using AutoByteus|Standalone application ready|App data directory" $LOG | head -4
PGID=$(ps -eo pid,pgid,args | grep -E "[a]utobyteus-app dev" | awk '{print $2}' | head -1); echo "devkit process group: $PGID"
E1=$(engines | head -1); echo "engine pid: $E1 ; engine processes: $(engine_count)"
echo "== page"; echo "GET $URL/ -> $(http $URL/)"
echo "GET $URL/app.js -> $(http $URL/app.js)"
echo "-- rendered DOM (headless Chromium, after the page's scripts ran):"
/usr/bin/chromium --headless=new --no-sandbox --disable-gpu --virtual-time-budget=10000 --dump-dom $URL/ 2>/dev/null | grep -E "app-shell|<h1>|\"ok\"|applicationId|storageRoot" | head -8 | cut -c1-200
echo "-- data folder: $(ls $P/.autobyteus/dev/ 2>&1 | tr '\n' ' ') ; data dir has: $(ls $P/.autobyteus/dev/data 2>&1 | tr '\n' ' ')"
echo "== edit 1: a source edit rebuilds and the restarted host serves it ($(now))"
sed -i 's|<h1>${escapeHtml(runtimeBootstrap.application.name)}</h1>|<h1>${escapeHtml(runtimeBootstrap.application.name)} EDIT-ONE</h1>|' src/frontend/app.ts
wait_for $LOG "Application source changed" 30 && echo "change noticed"; 
for _ in $(seq 1 120); do c=$(grep -c "Standalone application ready" $LOG); [ "$c" -ge 2 ] && break; sleep 0.5; done
echo "ready lines now: $(grep -c 'Standalone application ready' $LOG); source-changed lines: $(grep -c 'Application source changed' $LOG)"
E2=$(engines | head -1); echo "engine pid after restart: $E2 (was $E1); old engine still running: $(ps -p $E1 -o pid= 2>/dev/null | wc -l); engine processes: $(engine_count)"
echo "GET $URL/app.js after the edit contains EDIT-ONE: $(curl -s -m 5 $URL/app.js | grep -c EDIT-ONE) match line(s)"
echo "-- rendered DOM after the restart:"; /usr/bin/chromium --headless=new --no-sandbox --disable-gpu --virtual-time-budget=10000 --dump-dom $URL/ 2>/dev/null | grep -E "<h1>" | head -2 | cut -c1-200
echo "== edit 2: a breaking edit (syntax error): the build fails, the error is reported, the previous package stays on disk ($(now))"
cp src/frontend/app.ts /tmp/ab45-app.ts.good; printf '\nthis is not valid typescript ((\n' >> src/frontend/app.ts
wait_for $LOG "Application rebuild failed" 60 && echo "rebuild failure reported ($(now))"; sleep 2
echo "-- dev output after the breaking edit:"; sed -n '/Application rebuild failed/,$p' $LOG | head -4 | cut -c1-220
echo "devkit still running: $(devkit_procs | wc -l) process(es)"
echo "previous package kept on disk: ui/app.js has EDIT-ONE: $(grep -c EDIT-ONE $P/.autobyteus/dev/package/applications/p14/ui/app.js) line(s); has the syntax error text: $(grep -c 'not valid typescript' $P/.autobyteus/dev/package/applications/p14/ui/app.js); folders under .autobyteus/dev: $(ls $P/.autobyteus/dev | tr '\n' ' ')"
echo "package folder listing (no staging or previous scratch directories left): $(ls $P/.autobyteus/dev/package | tr '\n' ' ')"
echo "engine processes while the rebuild is broken: $(engine_count) (the host is closed before repacking, as in the base code: stop, pack, start); GET / -> $(http $URL/)"
echo "== edit 3: the fix is picked up ($(now))"
cp /tmp/ab45-app.ts.good src/frontend/app.ts; sed -i 's/EDIT-ONE/EDIT-TWO/' src/frontend/app.ts
for _ in $(seq 1 120); do c=$(grep -c "Standalone application ready" $LOG); [ "$c" -ge 3 ] && break; sleep 0.5; done
E3=$(engines | head -1); echo "ready lines: $(grep -c 'Standalone application ready' $LOG); engine pid now: $E3; engine processes: $(engine_count); app.js has EDIT-TWO: $(curl -s -m 5 $URL/app.js | grep -c EDIT-TWO), EDIT-ONE: $(curl -s -m 5 $URL/app.js | grep -c EDIT-ONE)"
echo "== Ctrl-C: SIGINT to the whole foreground process group $PGID ($(now))"
kill -INT -- -$PGID
wait_count engine_count 0 40 && echo "engine processes: 0 after $(now)" || echo "ENGINE STILL RUNNING: $(engines)"
wait_for $LOG "\[wrapper\]" 40 && grep "\[wrapper\]" $LOG
echo "devkit processes left: $(devkit_procs | wc -l); engine processes left: $(engine_count); port $PORT: $(http $URL/) (000 = refused)"
echo "== the engine process's own observations (test-only hook through NODE_OPTIONS; one block per engine process)"
cat $ENGLOG
echo "== shutdown error lines in dev output: $(grep -ciE 'could not close|did not close|unexpected|EPIPE|EIO|uncaught' $LOG)"
