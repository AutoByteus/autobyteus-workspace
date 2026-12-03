#!/usr/bin/env bash
# AC-011 part B (AC-003 and AC-005 against the registry): the starter made from the published devkit, run against the released
# AutoByteus v1.5.15-beta.8 (extracted AppImage). Empty folder, throwaway HOME, public registry.
set -uo pipefail
R=/root/.autobyteus-e2e/ab45-dr004
INST=$R/inst/squashfs-root
export HOME=$R/home NPM_CONFIG_USERCONFIG=$R/npmrc NPM_CONFIG_CACHE=$R/npm-cache PATH=/tmp/sm-bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION NPM_CONFIG_REGISTRY
now() { date -u +%T; }
settle() { echo "\$ $*"; out=$("$@" 2>&1); code=$?; echo "$out" | head -${LINES_MAX:-12} | cut -c1-240; echo "exit $code"; return $code; }
engines() { pgrep -f "$INST/autobyteus .*engine-runner|$INST/autobyteus .*autobyteus-engine" | wc -l; }
devkits() { pgrep -f "autobyteus-app (dev|start)" | wc -l; }
http() { curl -s -o /dev/null -m 5 -w "%{http_code}" "$1" 2>/dev/null; }
wait_for() { for _ in $(seq 1 $(($3*2))); do grep -qE "$2" "$1" 2>/dev/null && return 0; sleep 0.5; done; return 1; }
wait_zero() { for _ in $(seq 1 $((${2:-30}*2))); do [ "$($1)" = 0 ] && return 0; sleep 0.5; done; return 1; }
cd $R/work && P=$R/work/app-npm
echo "$(now) installation: $($INST/autobyteus --version 2>/dev/null | head -1); engine pids before: $(engines)"; ELECTRON_RUN_AS_NODE=1 $INST/autobyteus -p "'Electron Node ' + process.versions.node" 2>&1 | tail -1

echo; echo "=== AC-003: validate with the installation"
cd $P && npx autobyteus-app pack >/dev/null 2>&1
settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $INST

echo; echo "=== AC-003: a defect only the engine detects (a Team slot whose package default launch config is incomplete), in a second project"
cd $R/work && rm -rf app-defect && npx --yes --package @autobyteus/application-devkit autobyteus-app create app-defect --id app-defect --name "App Defect" >/dev/null 2>&1 && cd app-defect && npm install --no-audit --no-fund >/dev/null 2>&1
rm -rf src/agent-teams/* && cp -r $R/fixtures/brief-studio/agent-teams/brief-studio-team src/agent-teams/
for a in writer researcher; do python3 -I - "$PWD/src/agent-teams/brief-studio-team/agents/$a/agent-config.json" <<'PY'
import json,sys
p=sys.argv[1]; d=json.load(open(p)); d['toolNames']=[t for t in d['toolNames'] if t!='get_brief_context']; json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
done
python3 -I - "$R/fixtures/brief-studio/application.json" <<'PY'
import json,sys
p='application.json'; d=json.load(open(p)); d['executionResourceSlots']=json.load(open(sys.argv[1]))['executionResourceSlots']
json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
npx autobyteus-app pack >/dev/null 2>&1
echo "--- a valid package with a Team slot"; settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $INST
python3 -I - <<'PY'
import json
p='src/agent-teams/brief-studio-team/team-config.json'; d=json.load(open(p)); d['defaultLaunchConfig']=None; json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
npx autobyteus-app pack >/dev/null 2>&1
echo "--- the defect: (a) the devkit's own checks only"; settle npx autobyteus-app validate --package-root dist/importable-package --target package
echo "--- the defect: (b) with the engine"; settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $INST
python3 -I - <<'PY'
import json
p='src/agent-teams/brief-studio-team/team-config.json'; d=json.load(open(p)); d['defaultLaunchConfig']={"llmModelIdentifier":"gpt-5.6-luna","runtimeKind":"codex_app_server","llmConfig":None}; json.dump(d,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
npx autobyteus-app pack >/dev/null 2>&1
echo "--- restored: passes again"; settle npx autobyteus-app validate --package-root dist/importable-package --autobyteus $INST

# ---- AC-005
cd $P; EV=$R/logs/ev; rm -rf $EV; mkdir -p $EV; STARTED=""
cleanup() { for g in $STARTED; do kill -KILL -- -$g 2>/dev/null; done; }; trap cleanup EXIT
launch() { # name port cmd -> own session; sets PGID DEVKIT_PID
  local name=$1 port=$2 cmd=$3; shift 3; rm -f $EV/$name.out
  setsid bash -c "cd $P && exec npx autobyteus-app $cmd --port $port --autobyteus $INST $* > $EV/$name.out 2>&1" &
  wait_for $EV/$name.out "Standalone application ready|No AutoByteus|rror" 90
  sleep 0.5
  DEVKIT_PID=$(pgrep -f "autobyteus-app $cmd" | head -1); PGID=$(ps -o pgid= -p ${DEVKIT_PID:-0} | tr -d ' '); STARTED="$STARTED $PGID"
}
report() { echo "   devkit processes left: $(devkits); engine processes left: $(engines); port $2: $(http http://127.0.0.1:$2/) (000 = refused)"; }

echo; echo "=== AC-005: dev serves the page; a source edit rebuilds and the restarted host serves the change; Ctrl-C leaves nothing ($(now))"
launch D1 18990 dev --no-open
echo "   ready lines: $(grep -c 'Standalone application ready' $EV/D1.out); GET / -> $(http http://127.0.0.1:18990/); app.js -> $(http http://127.0.0.1:18990/app.js); styles.css -> $(http http://127.0.0.1:18990/styles.css); engines: $(engines)"
echo "   page title: $(curl -s -m 5 http://127.0.0.1:18990/ | grep -o '<title>[^<]*</title>' | head -1); first line of output: $(head -1 $EV/D1.out | cut -c1-120)"
for attempt in 1 2 3 4; do sleep 3; printf '\n/* dr004 edit %s */\n' $attempt >> src/frontend/styles.css; wait_for $EV/D1.out "Application source changed" 20 && break; done
wait_for $EV/D1.out "Standalone application ready.*" 1; for _ in $(seq 1 120); do [ "$(grep -c 'Standalone application ready' $EV/D1.out)" -ge 2 ] && break; sleep 0.5; done
echo "   edit attempts needed: $attempt; ready lines: $(grep -c 'Standalone application ready' $EV/D1.out); 'source changed' lines: $(grep -c 'Application source changed' $EV/D1.out); engines now: $(engines)"
echo "   restarted host serves the edit: styles.css contains the marker: $(curl -s -m 5 http://127.0.0.1:18990/styles.css | grep -c 'dr004 edit')"
echo "--- a failing rebuild keeps the previous package and says so"
cp src/frontend/app.ts $R/app.ts.keep; printf '\nconst = ;\n' >> src/frontend/app.ts
wait_for $EV/D1.out "rror|ailed" 40; sleep 2
echo "   output about the failure: $(grep -E 'rror|ailed' $EV/D1.out | tail -2 | cut -c1-200 | tr '\n' '|'); GET / still -> $(http http://127.0.0.1:18990/); engines: $(engines)"
cp $R/app.ts.keep src/frontend/app.ts; sleep 8
echo "   after the fix: ready lines $(grep -c 'Standalone application ready' $EV/D1.out); GET / -> $(http http://127.0.0.1:18990/)"
echo "--- Ctrl-C (SIGINT to the process group)"; kill -INT -- -$PGID; wait_zero engines 40; sleep 1; report D1 18990

echo; echo "=== AC-005: start serves the existing build; SIGTERM to the devkit ($(now))"
launch S1 18991 start
echo "   ready: $(grep -c 'Standalone application ready' $EV/S1.out); GET / -> $(http http://127.0.0.1:18991/); engines: $(engines)"
kill -TERM $DEVKIT_PID; wait_zero engines 40; sleep 1; report S1 18991

echo; echo "=== AC-005: Ctrl-C on start ($(now))"
launch S2 18992 start; echo "   ready: $(grep -c 'Standalone application ready' $EV/S2.out); GET / -> $(http http://127.0.0.1:18992/)"
kill -INT -- -$PGID; wait_zero engines 40; sleep 1; report S2 18992

term_close() { # name port cmd...
  local name=$1 port=$2 cmd=$3; shift 3; rm -f $EV/$name.pty $EV/$name.fifo; mkfifo $EV/$name.fifo
  python3 -I /tmp/ab45-dr004-scripts/pty-terminal.py "cd $P && npx autobyteus-app $cmd --port $port --autobyteus $INST $*" "Standalone application ready" < $EV/$name.fifo > $EV/$name.pty 2>&1 &
  exec 7>$EV/$name.fifo
  wait_for $EV/$name.pty "^ready" 100 || { echo "   terminal never became ready"; tail -3 $EV/$name.pty; exec 7>&-; return; }
  echo "   terminal is ready; GET / -> $(http http://127.0.0.1:$port/); engines: $(engines); devkits: $(devkits)"
  local t0=$(date +%s%N); echo close >&7
  wait_zero engines 60 && echo "   engine processes: 0 after $(( ($(date +%s%N)-t0)/1000000 )) ms" || echo "   ENGINE STILL RUNNING: $(engines)"
  sleep 1; exec 7>&-; report $name $port
}
echo; echo "=== AC-005: the terminal window is closed under start ($(now))"; term_close T1 18993 start
echo; echo "=== AC-005: the terminal window is closed under dev ($(now))"; term_close T2 18994 dev --no-open
echo; echo "$(now) done; all processes: engines $(engines), devkits $(devkits), stray http.server $(pgrep -f 'http.server 1899' | wc -l)"
