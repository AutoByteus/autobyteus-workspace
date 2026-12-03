#!/usr/bin/env bash
# args: label. Builds the devkit in the scratch clone and runs the CLI engine tests (with the late watcher).
S=/root/.autobyteus-e2e/ab45-api3; export PATH=/root/.autobyteus-e2e/bin:$PATH; unset NODE_ENV
cd $S/clone/autobyteus-application-devkit && pnpm build >/dev/null || exit 1
echo "$(date -u +%T) load $(cut -d' ' -f1 /proc/loadavg); HEAD $(git rev-parse --short HEAD); changed: $(git status --short -- . | grep -v dist | tr '\n' ' ')" > $S/logs/$1.log
timeout 600 node --test tests/autobyteus-cli-engine.test.mjs >> $S/logs/$1.log 2>&1; code=$?
echo "exit $code" >> $S/logs/$1.log; echo "$1: exit $code"; grep -E "^not ok|^# (tests|pass|fail)|Timed out" $S/logs/$1.log | cut -c1-140
