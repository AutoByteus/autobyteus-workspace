#!/bin/bash
# Final read-only gate, twice 20 s apart; update autobyteus-server-0 only if both are quiet.
quiet() {
  docker exec autobyteus-server-0 sh -c '
    R=$(grep -c "\"status\": \"running\"" /home/autobyteus/data/restart-resume/busy-runs.json)
    W=$(find /home/autobyteus/data/memory -type f -mmin -0.5 -name "raw_traces_active.jsonl" 2>/dev/null | wc -l)
    D=$(ps -eo args | grep -Ei "nuxt|vite|next dev|webpack|vitest|pnpm|git (commit|push|merge)" | grep -v grep | wc -l)
    echo "$(date -u +%T)Z running=$R rawtrace_writes_30s=$W dev_or_test_procs=$D"
    [ "$R" = "0" ] && [ "$W" = "0" ] && [ "$D" = "0" ]'
}
quiet || { echo "NOT QUIET (1st) - no update"; exit 3; }
sleep 20
quiet || { echo "NOT QUIET (2nd) - no update"; exit 3; }
echo "QUIET twice - updating"
cd /tmp
autobyteus-docker update --name autobyteus-server-0 > /tmp/dlv-b12/logs/node-update-server-0.log 2>&1
echo "update rc=$?"
cut -c1-240 /tmp/dlv-b12/logs/node-update-server-0.log | tail -8
