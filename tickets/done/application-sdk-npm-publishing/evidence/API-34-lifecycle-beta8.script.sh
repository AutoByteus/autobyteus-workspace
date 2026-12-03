#!/usr/bin/env bash
# API-15 (AC-005, QR-003): `start` and every way it ends, against the real released engine v1.5.15-beta.8.
# API-16 (AC-005, REQ-006, SR-006): closing the terminal window under `start` and `dev`, with the real engine.
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api4/scripts/lib.sh
export HOME=$W/final/home
P=$W/final/p15; rm -rf $P; cd $W/final
npx --yes --package @autobyteus/application-devkit autobyteus-app create p15 --id p15 --name "P15 Plain" 2>&1 | grep -v "^npm notice"
cd $P && npm install --no-audit --no-fund 2>&1 | tail -1 && npm run build 2>&1 | tail -2
STARTED_GROUPS=""
cleanup() { for g in $STARTED_GROUPS; do kill -KILL -- -$g 2>/dev/null; done; }
trap cleanup EXIT
EV=$W/final/api15-events; rm -rf $EV; mkdir -p $EV
launch() { # name port cmd...   -> starts `npm run <cmd>` in its own session with the observation hook; sets PGID
  local name=$1 port=$2; shift 2
  rm -f $EV/$name.out $EV/$name.events
  setsid env AB45_EXIT_LOG=$EV/$name.events NODE_OPTIONS="--require $W/scripts/exit-logger.cjs" bash -c "cd $P && npm run $* > $EV/$name.out 2>&1; echo \"[wrapper] npm run $1 ended with exit code \$?\" >> $EV/$name.out" &
  sleep 0.3; wait_for $EV/$name.out "Standalone application ready|ended with exit code" 90
  PGID=$(ps -eo pid,pgid,args | grep -E "[a]utobyteus-app $1" | awk '{print $2}' | head -1); STARTED_GROUPS="$STARTED_GROUPS $PGID"
  DEVKIT_PID=$(ps -eo pid,args | grep -E "node .*[.]bin/autobyteus-app $1" | awk '{print $1}' | head -1)
  ENGINE_PID=$(engines | head -1)
}
report() { # name port
  echo "   devkit processes left: $(devkit_procs | wc -l); engine processes left: $(engine_count); port $2: $(http http://127.0.0.1:$2/) (000 = refused)"
  grep -E "\[wrapper\]|stopped unexpectedly|did not close|EADDRINUSE|already in use|Error" $EV/$1.out | head -4 | cut -c1-230
  echo "   engine process observations ($1):"; grep -E "engine-pid=$ENGINE_PID " $EV/$1.events | sed 's/^/     /'
}
echo "engine processes before: $(engine_count); HOME=$HOME; engine = extracted v1.5.15-beta.8; project p15 packed once with 'npm run build'"

echo; echo "=== API-15-A: start serves the existing build; Ctrl-C = SIGINT to the process group ($(now))"
launch A 18980 start -- --port 18980 --autobyteus $BETA8
echo "   ready: $(grep -c 'Standalone application ready' $EV/A.out); GET / -> $(http http://127.0.0.1:18980/); app.js -> $(http http://127.0.0.1:18980/app.js); standalone data dir: $(ls -d $P/.autobyteus/standalone-data 2>&1)"
kill -INT -- -$PGID; wait_count engine_count 0 40; wait_for $EV/A.out "\[wrapper\]" 30; report A 18980

echo; echo "=== API-15-B: SIGTERM to the devkit process only ($(now))"
launch B 18981 start -- --port 18981 --autobyteus $BETA8
echo "   ready: $(grep -c 'Standalone application ready' $EV/B.out); GET / -> $(http http://127.0.0.1:18981/)"
kill -TERM $DEVKIT_PID; wait_count engine_count 0 40; wait_for $EV/B.out "\[wrapper\]" 30; report B 18981

echo; echo "=== API-15-C: kill -9 of the devkit (no chance to clean up): the engine sees its channel close ($(now))"
launch C 18982 start -- --port 18982 --autobyteus $BETA8
echo "   ready: $(grep -c 'Standalone application ready' $EV/C.out); GET / -> $(http http://127.0.0.1:18982/); devkit pid $DEVKIT_PID, engine pid $ENGINE_PID"
kill -KILL $DEVKIT_PID; wait_count engine_count 0 40; wait_for $EV/C.out "\[wrapper\]" 30; report C 18982

echo; echo "=== API-15-D: the port is already in use: start fails with exit 1 and leaves nothing ($(now))"
python3 -I -m http.server 18983 --bind 127.0.0.1 >/dev/null 2>&1 & BUSY=$!
sleep 1
rm -f $EV/D.out; (cd $P && npm run start -- --port 18983 --autobyteus $BETA8 > $EV/D.out 2>&1; echo "[wrapper] npm run start ended with exit code $?" >> $EV/D.out)
grep -E "\[wrapper\]|EADDRINUSE|in use|Error|error" $EV/D.out | head -5 | cut -c1-250
echo "   devkit processes left: $(devkit_procs | wc -l); engine processes left: $(engine_count)"; kill $BUSY 2>/dev/null

echo; echo "=== API-15-E: the engine process is killed while start runs ($(now))"
launch E 18984 start -- --port 18984 --autobyteus $BETA8
echo "   ready: $(grep -c 'Standalone application ready' $EV/E.out); engine pid $ENGINE_PID"
kill -KILL $ENGINE_PID; wait_for $EV/E.out "\[wrapper\]" 40
grep -E "\[wrapper\]|stopped unexpectedly" $EV/E.out | cut -c1-230
echo "   devkit processes left: $(devkit_procs | wc -l); engine processes left: $(engine_count); port: $(http http://127.0.0.1:18984/)"

echo; echo "=== API-15-F: the engine is killed while dev runs: dev says so and keeps watching; the next change starts a new host ($(now))"
launch F 18985 dev -- --no-open --port 18985 --autobyteus $BETA8
echo "   ready: $(grep -c 'Standalone application ready' $EV/F.out); engine pid $ENGINE_PID; devkit pid $DEVKIT_PID"
kill -KILL $ENGINE_PID; wait_for $EV/F.out "stopped unexpectedly" 30
grep -E "stopped unexpectedly" $EV/F.out | cut -c1-230; echo "   devkit still running: $(ps -p $DEVKIT_PID -o pid= | wc -l); engines: $(engine_count)"
printf '\n/* touch */\n' >> $P/src/frontend/styles.css
for _ in $(seq 1 120); do [ "$(grep -c 'Standalone application ready' $EV/F.out)" -ge 2 ] && break; sleep 0.5; done
echo "   ready lines: $(grep -c 'Standalone application ready' $EV/F.out); engines: $(engine_count); GET / -> $(http http://127.0.0.1:18985/)"
kill -INT -- -$PGID; wait_count engine_count 0 40; wait_for $EV/F.out "\[wrapper\]" 30
echo "   after Ctrl-C: devkit processes left: $(devkit_procs | wc -l); engine processes left: $(engine_count); port: $(http http://127.0.0.1:18985/)"

term_close() { # name port subcommand-words...
  local name=$1 port=$2; shift 2
  rm -f $EV/$name.events $EV/$name.pty $EV/$name.fifo; mkfifo $EV/$name.fifo
  local line="cd $P && AB45_EXIT_LOG=$EV/$name.events NODE_OPTIONS='--require $W/scripts/exit-logger.cjs' npm run $*"
  python3 -I $W/scripts/pty-terminal.py "$line" "Standalone application ready" < $EV/$name.fifo > $EV/$name.pty 2>&1 &
  local pypid=$!; exec 7>$EV/$name.fifo
  wait_for $EV/$name.pty "^ready" 100 || { echo "   terminal never became ready"; cat $EV/$name.pty | tail -5; exec 7>&-; return; }
  ENGINE_PID=$(engines | head -1)
  echo "   terminal is ready; GET / -> $(http http://127.0.0.1:$port/); engine pid $ENGINE_PID; engine processes: $(engine_count)"
  local t0=$(date +%s%N); echo close >&7
  wait_count engine_count 0 60 && echo "   engine processes: 0 after $(( ($(date +%s%N)-t0)/1000000 )) ms" || echo "   ENGINE STILL RUNNING: $(engines)"
  wait_for $EV/$name.pty "^closed" 60; exec 7>&-; wait $pypid 2>/dev/null
  echo "   terminal harness: $(grep -E '^(ready|closed)' $EV/$name.pty | tr '\n' ' '); devkit processes left: $(devkit_procs | wc -l); engine processes left: $(engine_count); port $port: $(http http://127.0.0.1:$port/) (000 = refused)"
  echo "   engine process observations ($name):"; grep -E "engine-pid=$ENGINE_PID " $EV/$name.events | sed 's/^/     /'
}
echo; echo "=== API-16-A: close the terminal window while start runs (a real pseudo-terminal, interactive bash, SIGHUP, writes fail with EIO) ($(now))"
term_close TA 18986 start -- --port 18986 --autobyteus $BETA8
echo; echo "=== API-16-B: close the terminal window while dev runs ($(now))"
term_close TB 18987 dev -- --no-open --port 18987 --autobyteus $BETA8
echo; echo "engine processes at the end: $(engine_count); devkit processes at the end: $(devkit_procs | wc -l); ($(now))"
