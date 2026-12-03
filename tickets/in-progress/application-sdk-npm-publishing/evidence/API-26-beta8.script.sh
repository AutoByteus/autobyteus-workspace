#!/usr/bin/env bash
# API-26 (AC-003, AC-005, AC-007 on the new minimum): the packed devkit of this head against the released AutoByteus v1.5.15-beta.8 (extracted AppImage),
# which the release preparation made the devkit's minimum. A starter made through a local registry in an empty folder; npm.
set -uo pipefail
S=/root/.autobyteus-e2e/ab45-api3
B8=$S/ex-beta8/squashfs-root
export HOME=$S/e2e/home PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV AUTOBYTEUS_INSTALLATION
REG=
node $S/scripts/scoped-registry.mjs $S/tarballs 18874 > $S/logs/api26-registry.log 2>&1 &
REG=$!; trap 'kill $REG 2>/dev/null' EXIT
for _ in $(seq 1 50); do curl -s -o /dev/null -m 1 http://127.0.0.1:18874/@autobyteus%2fapplication-devkit && break; sleep 0.2; done
now() { date -u +%T; }
engines() { ps -eo args | grep -cE "[s]quashfs-root/autobyteus .*autobyteus-engine-runner"; }
devkits() { ps -eo args | grep -cE "[a]utobyteus-app (dev|start)"; }
http() { curl -s -o /dev/null -m 5 -w "%{http_code}" "$1" 2>/dev/null; }
wait_for() { for _ in $(seq 1 $(($3*2))); do grep -qE "$2" "$1" 2>/dev/null && return 0; sleep 0.5; done; return 1; }
W=$S/e2e/work; rm -rf $W; mkdir -p $W; cd $W
echo "$(now) node $(node -v) npm $(npm -v); engine folder: $B8"
echo "== create (npx, packed devkit through the registry) and npm install"
npx --yes --package @autobyteus/application-devkit autobyteus-app create smoke-app --id smoke-app --name 'Smoke App' 2>&1 | tail -3
cd smoke-app; npm install 2>&1 | tail -2
echo "installed devkit: $(node -p "require('./node_modules/@autobyteus/application-devkit/package.json').version"); its minimum: $(grep -ho "1\.5\.15-beta\.[0-9]*" node_modules/@autobyteus/application-devkit/dist/engine/minimum-autobyteus-version.js | head -1)"
npm run build 2>&1 | tail -2
echo "== validate"
npx autobyteus-app validate --package-root dist/importable-package --autobyteus $B8 2>&1 | grep -vE "ExperimentalWarning|trace-warnings|AgentFactory"; echo "exit ${PIPESTATUS[0]}"
for cmd in start dev; do
  port=18971; extra=""; [ $cmd = dev ] && { port=18972; extra="--no-open"; }
  LOG=$W/$cmd.log; rm -f $LOG $LOG.pid
  echo "== $cmd $extra --port $port"
  setsid bash -c "echo \$\$ > $LOG.pid; exec npx autobyteus-app $cmd $extra --autobyteus $B8 --port $port > $LOG 2>&1" &
  wait_for $LOG "Standalone application ready" 90 || echo "NOT READY"
  grep -E "Using AutoByteus|Standalone application ready" $LOG | cut -c1-200
  echo "GET / -> $(http http://127.0.0.1:$port/); engines: $(engines)"
  if [ $cmd = dev ]; then
    sleep 3   # a person's pause before the first edit
    echo "/* EDIT-B8 */" >> src/frontend/app.ts; echo "console.log('EDIT-B8-MARKER');" >> src/frontend/app.ts
    for _ in $(seq 1 120); do [ "$(grep -c 'Standalone application ready' $LOG)" = 2 ] && break; sleep 0.5; done
    grep -E "Application source changed|rebuild failed" $LOG | cut -c1-200; echo "ready lines: $(grep -c 'Standalone application ready' $LOG)"
    ui=$(curl -s -m 5 http://127.0.0.1:$port/ | grep -oE 'src="[^"]+\.js"' | head -1 | cut -d'"' -f2); echo "page script: $ui; carries the edit: $(curl -s -m 5 "http://127.0.0.1:$port/${ui#./}" | grep -c EDIT-B8-MARKER)"
  fi
  PID=$(cat $LOG.pid); PG=$(ps -o pgid= -p $PID | tr -d ' ')
  echo "-- Ctrl-C (SIGINT to the group)"; kill -INT -- -$PG
  for _ in $(seq 1 200); do [ "$(ps -eo pgid= | grep -cE "^ *$PG\$")" = 0 ] && break; sleep 0.2; done
  echo "group processes left: $(ps -eo pgid= | grep -cE "^ *$PG\$"); engines: $(engines); devkit: $(devkits); port: $(http http://127.0.0.1:$port/) (000 = refused)"
  grep -E "force-stopped|did not close|rror" $LOG | head -3 | cut -c1-200
done
echo "== done $(now); engines: $(engines); devkit: $(devkits)"
