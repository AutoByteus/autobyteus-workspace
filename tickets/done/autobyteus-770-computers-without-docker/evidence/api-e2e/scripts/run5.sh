#!/bin/bash
EV=/private/tmp/ab770w/tickets/in-progress/autobyteus-770-computers-without-docker/evidence/api-e2e
( echo "# every 2 s: CEL engine processes (pid, ppid, pgid, etime, args)"; while true; do echo "$(date +%H:%M:%S)"; ps -axww -o pid=,ppid=,pgid=,etime=,args= | grep "tests/.tmp/cel-" | grep -v grep | cut -c1-220; sleep 2; done ) > "$EV/CEL-10-probe/process-samples.log" 2>&1 &
SAMPLER=$!
cd /private/tmp/ab770w
env -i PATH="$PATH" HOME=/private/tmp/ab770t/home5 USER="$USER" LOGNAME="$LOGNAME" TMPDIR=/private/tmp/ab770t \
  RUN_COMPUTER_ENGINE_LIVE_E2E=1 \
  COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-extensions/computer-engine \
  COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab770d \
  COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR="$EV/CEL-10-probe" \
  COMPUTER_ENGINE_LIVE_E2E_PROBE_C4=1 \
  pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts --no-watch -t "CEL-02 \(|CEL-10 \(" > "$EV/CEL-10-probe/run.log" 2>&1
RC=$?
kill $SAMPLER
echo "exit $RC" >> "$EV/CEL-10-probe/run.log"
