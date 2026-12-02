#!/usr/bin/env bash
# API-20d (AC-010/AC-005; docs: "Set AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE ..." and "keeps running until Ctrl-C"): the controlled browser of `pnpm dev`, and what Ctrl-C leaves of it.
# The browser is the machine's Chromium run headless through a wrapper (no display here). The browser's own pids are recorded before Ctrl-C and checked by pid afterwards.
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
export HOME=$W/final/home COREPACK_HOME=$W/final/corepack-fresh COREPACK_ENABLE_DOWNLOAD_PROMPT=0 AUTOBYTEUS_INSTALLATION=$BETA7
export AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE=$W/scripts/chromium-headless-wrapper.sh
cd $W/final/walk2/a/my-app
descendants() { ps -eo pid=,ppid=,args= | awk -v root=$1 '{pp[$1]=$2; a[$1]=$0} END{for(p in pp){q=p; while(q in pp){if(q==root){print p; break}; q=pp[q]}}}' | sort -n; }
for run in 1 2; do
  LOG=$PWD/dev-controlled-$run.log; rm -f $LOG $LOG.pid
  echo "=== run $run: pnpm dev with AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE (headless Chromium wrapper)"
  setsid bash -c "echo \$\$ > $LOG.pid; exec pnpm dev > $LOG 2>&1" &
  wait_for $LOG "Standalone application ready|Unable to launch|ELIFECYCLE" 90; sleep 4
  PID=$(cat $LOG.pid); PG=$(ps -o pgid= -p $PID | tr -d ' ')
  all=$(descendants $PID)
  br=$(for p in $all; do ps -o pid=,args= -p $p 2>/dev/null | grep -E 'chromium' | awk '{print $1}'; done)
  echo "devkit command pid $PID; its descendants: $(echo $all | wc -w); chromium processes among them: $(echo $br | wc -w) (pids: $(echo $br))"
  grep -E "Standalone application ready|Unable" $LOG | cut -c1-200
  echo "-- Ctrl-C (SIGINT to the command's group)"; t0=$SECONDS; kill -INT -- -$PG
  for _ in $(seq 1 200); do [ "$(ps -eo pgid= | grep -cE "^ *$PG\$")" = 0 ] && break; sleep 0.1; done
  echo "group processes left: $(ps -eo pgid= | grep -cE "^ *$PG\$"); engines left: $(engine_count)"
  left=""; for p in $br; do kill -0 $p 2>/dev/null && left="$left $p"; done
  echo "the recorded chromium pids still alive right after the command ended:${left:- none}"
  for _ in $(seq 1 100); do l=""; for p in $br; do kill -0 $p 2>/dev/null && l="$l $p"; done; [ -z "$l" ] && break; sleep 0.1; done
  echo "after waiting up to 10 s: alive:${l:- none} (waited $((SECONDS - t0)) s in total)"
  for p in $l; do kill -9 $p 2>/dev/null; done
done
