#!/usr/bin/env bash
# API-17b: terminal close (SIGHUP) under `dev --host studio`: at three moments (right after ready, after an edit's reload, twice in a row)
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
export HOME=$W/final/home
NODE_DIR=$W/final/studio-node; URL=http://127.0.0.1:18990; CRED_FILE=$NODE_DIR/credential.secret
P=$W/final/p17; DEVKIT=$P/node_modules/@autobyteus/application-devkit/dist/cli.js
cd $P
alive() { ps -eo pgid= | grep -cE "^ *${PGID:-0}\$"; }  # processes still in the devkit's own session/group (PGID set by run_case)
run_case() { # name, edit(0/1), sighup count
  local name=$1 edit=$2 n=$3 LOG=$W/final/api17b-$1.log; rm -f $LOG
  rm -f $LOG.pid
  setsid env AB45_CREDENTIAL_FILE=$CRED_FILE bash -c "echo \$\$ > $LOG.pid; exec node --import $W/scripts/attach-owner-credential.mjs $DEVKIT dev --host studio --studio-url $URL > $LOG 2>&1" &
  wait_for $LOG "Studio package ready" 120 || { echo "$name: never ready"; return; }
  PID=;PGID=; PID=$(cat $LOG.pid); PGID=$(ps -o pgid= -p $PID | tr -d ' ')
  if [ "$edit" = 1 ]; then
    sed -i "s|STUDIO-EDIT[0-9]*|STUDIO-EDIT$RANDOM|; t; s|<h1>\${escapeHtml(runtimeBootstrap.application.name)}</h1>|<h1>\${escapeHtml(runtimeBootstrap.application.name)} STUDIO-EDIT$RANDOM</h1>|" src/frontend/app.ts
    wait_for $LOG "reload complete" 90 || echo "$name: no reload after edit"
  fi
  echo "[$name] devkit pid $PID group $PGID alive=$(alive); sending SIGHUP x$n at $(now)"
  local t0=$SECONDS
  for i in $(seq 1 $n); do kill -HUP -- -$PGID; echo "  kill -HUP (group $PGID, as a closed terminal does) -> exit $? at $(now)"; sleep 0.2; done
  for _ in $(seq 1 150); do [ "$(alive)" = 0 ] && break; sleep 0.1; done
  echo "[$name] devkit processes left after close: $(alive) (monotonic wait $((SECONDS - t0)) s)"
  if [ "$(alive)" != 0 ]; then echo "  still alive: sending SIGHUP once more"; kill -HUP -- -$PGID; sleep 3; echo "  left now: $(alive)"; fi
  echo "  node still answers: $(curl -s -m 5 -o /dev/null -w %{http_code} $URL/rest/health 2>/dev/null)"
  kill -9 -- -$PGID 2>/dev/null; sleep 0.3
}
run_case hup-after-ready 0 1
run_case hup-after-edit 1 1
run_case hup-twice 0 2
