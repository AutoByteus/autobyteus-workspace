#!/bin/bash
# Gate (read-only), twice 20 s apart; update autobyteus-server-0 only if quiet, no experiment run, and not past 06:05 UTC.
gate() {
  docker exec autobyteus-server-0 sh -c '
    R=$(grep -c "\"status\": \"running\"" /home/autobyteus/data/restart-resume/busy-runs.json 2>/dev/null); R=${R:-0}
    W=$(find /home/autobyteus/data/memory -type f -mmin -0.5 -name "raw_traces_active.jsonl" 2>/dev/null | wc -l)
    D=$(ps -eo args | grep -Ei "nuxt|vite|next dev|webpack|vitest|pnpm |git (commit|push|merge)|playwright" | grep -v grep | wc -l)
    OP=$(ps -eo pid,args | grep "tools/run-c057.py" | grep -v grep | awk "{print \$1}" | head -1)
    OC=0; [ -n "$OP" ] && OC=$(ps -eo ppid | awk -v P=$OP "\$1==P" | wc -l)
    echo "$(date -u +%T)Z running=$R rawtrace_writes_30s=$W dev_or_test=$D orchestrator_pid=${OP:-none} orchestrator_children=$OC"
    [ "$R" = "0" ] && [ "$W" = "0" ] && [ "$D" = "0" ] && [ "$OC" = "0" ]'
}
if [ "$(date -u +%H%M)" -ge 0605 ]; then echo "PAST 06:05 - no update"; exit 4; fi
gate || { echo "NOT QUIET (1st) - no update"; exit 3; }
sleep 20
gate || { echo "NOT QUIET (2nd) - no update"; exit 3; }
if [ "$(date -u +%H%M)" -ge 0605 ]; then echo "PAST 06:05 - no update"; exit 4; fi
echo "QUIET twice - updating at $(date -u +%T)Z"
cd /tmp
autobyteus-docker update --name autobyteus-server-0 > /tmp/b13/logs/node-update-server-0.log 2>&1
echo "update rc=$? finished $(date -u +%T)Z"
cut -c1-200 /tmp/b13/logs/node-update-server-0.log | tail -8
