#!/usr/bin/env bash
# args: label [extra node --test args]. Builds the devkit in the current package and runs the CLI engine tests (late watcher on).
S=/root/.autobyteus-e2e/ab45-api4; export PATH=/root/.autobyteus-e2e/bin:$PATH; unset NODE_ENV
label=$1; shift
pnpm build >/dev/null || exit 1
echo "$(date -u +%T) load $(cut -d' ' -f1 /proc/loadavg)" > $S/logs/$label.log
timeout 600 node --test "$@" tests/autobyteus-cli-engine.test.mjs >> $S/logs/$label.log 2>&1; code=$?
echo "exit $code" >> $S/logs/$label.log; echo "$label: exit $code (load at start: $(head -1 $S/logs/$label.log | cut -d' ' -f3))"
grep -E "^not ok|^# (tests|pass|fail)|Timed out" $S/logs/$label.log | cut -c1-150
