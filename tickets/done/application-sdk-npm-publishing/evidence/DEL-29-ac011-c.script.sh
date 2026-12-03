#!/usr/bin/env bash
# AC-011 part C (AC-005 against the registry, rerun with correct process selection): the starter of part A (devkit 0.1.1 from the
# registry) against the released AutoByteus v1.5.15-beta.8. The devkit is the `node …/.bin/autobyteus-app` process; Ctrl-C is a SIGINT
# to its process group; SIGTERM goes to that process only; a closed terminal is a pty hang-up (pty-terminal.py).
set -uo pipefail
R=/root/.autobyteus-e2e/ab45-dr004
INST=$R/inst/squashfs-root
export HOME=$R/home NPM_CONFIG_USERCONFIG=$R/npmrc NPM_CONFIG_CACHE=$R/npm-cache PATH=/tmp/sm-bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION NPM_CONFIG_REGISTRY
now() { date -u +%T; }
engines() { pgrep -f "$INST/autobyteus .*autobyteus-engine-runner" | wc -l; }
devkits() { pgrep -f "node .*/node_modules/.bin/autobyteus-app (dev|start)" | wc -l; }
http() { curl -s -o /dev/null -m 5 -w "%{http_code}" "$1" 2>/dev/null; }
wait_for() { for _ in $(seq 1 $(($3*2))); do grep -qE "$2" "$1" 2>/dev/null && return 0; sleep 0.5; done; return 1; }
wait_zero() { for _ in $(seq 1 $((${2:-30}*2))); do [ "$($1)" = 0 ] && return 0; sleep 0.5; done; return 1; }
P=$R/work/app-npm; cd $P
EV=$R/logs/ev2; rm -rf $EV; mkdir -p $EV; STARTED=""
cleanup() { for g in $STARTED; do kill -KILL -- -$g 2>/dev/null; done; }; trap cleanup EXIT
clean_start() { echo "   before: engines $(engines), devkits $(devkits)"; [ "$(engines)$(devkits)" = "00" ] || { echo "   LEFTOVER PROCESSES: stopping the case"; return 1; }; }
launch() { # name port cmd [extra] -> own session; DEVKIT_PID, PGID of the devkit's node process
  local name=$1 port=$2 cmd=$3; shift 3; rm -f $EV/$name.out
  setsid bash -c "cd $P && exec npx autobyteus-app $cmd --port $port --autobyteus $INST $* > $EV/$name.out 2>&1" &
  wait_for $EV/$name.out "Standalone application ready|No AutoByteus|rror" 90; sleep 1
  DEVKIT_PID=$(pgrep -f "node .*/node_modules/.bin/autobyteus-app $cmd .*--port $port" | head -1); PGID=$(ps -o pgid= -p ${DEVKIT_PID:-0} | tr -d ' '); STARTED="$STARTED $PGID"
  echo "   devkit pid $DEVKIT_PID (process group $PGID); ready lines: $(grep -c 'Standalone application ready' $EV/$name.out); GET / -> $(http http://127.0.0.1:$port/); engines: $(engines)"
}
report() { echo "   after: devkit processes $(devkits); engine processes $(engines); port $2: $(http http://127.0.0.1:$2/) (000 = refused); the engine's own start-up lines about errors: $(grep -ciE 'unhandled|EADDRINUSE|did not close|stopped unexpectedly' $EV/$1.out 2>/dev/null)"; }

echo "$(now) AC-005 lifecycle, installation $($INST/autobyteus --version 2>/dev/null | head -1) $(basename $(dirname $INST))"
echo; echo "=== dev: page, edit, rebuild, a failing rebuild, Ctrl-C ($(now))"; clean_start || exit 1
launch D1 18990 dev --no-open
echo "   page title: $(curl -s -m 5 http://127.0.0.1:18990/ | grep -o '<title>[^<]*</title>' | head -1); styles.css -> $(http http://127.0.0.1:18990/styles.css)"
for attempt in 1 2 3 4; do sleep 3; printf '\n/* dr004c edit %s */\n' $attempt >> src/frontend/styles.css; wait_for $EV/D1.out "Application source changed" 20 && break; done
for _ in $(seq 1 120); do [ "$(grep -c 'Standalone application ready' $EV/D1.out)" -ge 2 ] && break; sleep 0.5; done
echo "   edit attempts needed: $attempt; 'source changed': $(grep -c 'Application source changed' $EV/D1.out); ready lines: $(grep -c 'Standalone application ready' $EV/D1.out); the restarted host serves the edit: $(curl -s -m 5 http://127.0.0.1:18990/styles.css | grep -c 'dr004c edit') marker line(s); engines: $(engines)"
cp src/frontend/app.ts $R/app.ts.keep; printf '\nconst = ;\n' >> src/frontend/app.ts
wait_for $EV/D1.out "Application rebuild failed" 40; sleep 2
echo "   breaking edit: '$(grep -m1 -A1 'Application rebuild failed' $EV/D1.out | tr '\n' ' ' | cut -c1-160)'; the previous package kept on disk (styles marker): $(grep -c 'dr004c edit' $P/.autobyteus/dev/package/applications/app-npm/ui/styles.css); devkit still running: $(devkits); engines while broken: $(engines); GET / -> $(http http://127.0.0.1:18990/)"
cp $R/app.ts.keep src/frontend/app.ts
for _ in $(seq 1 60); do [ "$(grep -c 'Standalone application ready' $EV/D1.out)" -ge 3 ] && break; sleep 0.5; done
echo "   after the fix: ready lines $(grep -c 'Standalone application ready' $EV/D1.out); GET / -> $(http http://127.0.0.1:18990/); engines $(engines)"
echo "   Ctrl-C: SIGINT to process group $PGID"; kill -INT -- -$PGID; wait_zero engines 40; wait_zero devkits 20; report D1 18990

echo; echo "=== start: serves the existing build; SIGTERM to the devkit process ($(now))"; clean_start || exit 1
launch S1 18991 start
kill -TERM $DEVKIT_PID; wait_zero engines 40; wait_zero devkits 20; report S1 18991
echo; echo "=== start: Ctrl-C ($(now))"; clean_start || exit 1
launch S2 18992 start
kill -INT -- -$PGID; wait_zero engines 40; wait_zero devkits 20; report S2 18992
echo; echo "=== start: the devkit is killed with SIGKILL (no chance to clean up); the engine sees its channel close ($(now))"; clean_start || exit 1
launch S3 18995 start
kill -KILL $DEVKIT_PID; wait_zero engines 40; sleep 1; echo "   after SIGKILL of the devkit: engine processes $(engines); port 18995: $(http http://127.0.0.1:18995/) (000 = refused)"

term_close() { # name port cmd...
  local name=$1 port=$2 cmd=$3; shift 3; rm -f $EV/$name.pty $EV/$name.fifo; mkfifo $EV/$name.fifo
  python3 -I /tmp/ab45-dr004-scripts/pty-terminal.py "cd $P && npx autobyteus-app $cmd --port $port --autobyteus $INST $*" "Standalone application ready" < $EV/$name.fifo > $EV/$name.pty 2>&1 &
  exec 7>$EV/$name.fifo
  wait_for $EV/$name.pty "^ready" 100 || { echo "   terminal never became ready"; tail -3 $EV/$name.pty; exec 7>&-; return; }
  echo "   terminal is ready; GET / -> $(http http://127.0.0.1:$port/); engines: $(engines); devkits: $(devkits)"
  local t0=$(date +%s%N); echo close >&7
  wait_zero engines 60 && echo "   engine processes: 0 after $(( ($(date +%s%N)-t0)/1000000 )) ms" || echo "   ENGINE STILL RUNNING: $(engines)"
  wait_zero devkits 20; sleep 1; exec 7>&-; echo "   after: devkit processes $(devkits); engine processes $(engines); port $port: $(http http://127.0.0.1:$port/) (000 = refused)"
}
echo; echo "=== the terminal window is closed under start ($(now))"; clean_start || exit 1; term_close T1 18993 start
echo; echo "=== the terminal window is closed under dev ($(now))"; clean_start || exit 1; term_close T2 18994 dev --no-open
echo; echo "$(now) done; processes left: engines $(engines), devkits $(devkits)"
