#!/bin/bash
set -euo pipefail
# DEC-012 use 1 / DEC-007: four variants of this branch's unpackaged Electron main, each in its own throwaway container
# (`api623-linux-<variant>`, --rm). A bind-mounted output folder keeps each variant's screenshot. No volume is created.
IMG=api623-linux-probe:a28445e787; OUT=/tmp/623-api/linux/out; L=/tmp/623-api/logs
for v in isolated isolated-no-xauth direct-e2e direct-production; do
  echo "## $v $(date +%T) load: $(uptime | sed 's/.*averages: //')"
  rc=0
  docker run --rm --name "api623-linux-$v" --shm-size=1g -v "$OUT:/out" "$IMG" \
    bash -c "bash /home/tester/probe/run-variant.sh $v; cp /tmp/$v.png /out/ 2>/dev/null || true" > "$L/linux-$v.log" 2>&1 || rc=$?
  echo "$v exit $rc"
  grep -o 'PROBE_RESULT .*' "$L/linux-$v.log" | cut -c1-1200 || echo "(no PROBE_RESULT)"
  grep -E '^KEYRING_(BEFORE|AFTER)' "$L/linux-$v.log" | cut -c1-400 || true
done
