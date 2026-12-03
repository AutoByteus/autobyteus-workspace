#!/bin/bash
export HOME=/root
unset NODE_ENV
W=/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/autobyteus-application-devkit
L=/tmp/ab45-dr002/logs
F=$W/dist/development/standalone-development-session.js
cd "$W"
T() { node --test --test-name-pattern "force-stops an engine whose close never yields" tests/autobyteus-cli-engine.test.mjs; }
cp "$F" /tmp/ab45-dr002/session.js.orig
sed -i 's/^\(\s*\)watcher = await watchApplicationProject({/\1await new Promise((resolve) => setTimeout(resolve, 1500)); \/\/ DELIVERY EXPERIMENT\n\1watcher = await watchApplicationProject({/' "$F"
grep -n "DELIVERY EXPERIMENT" "$F" > $L/20-injected-line.txt
T > $L/21-with-delayed-watcher.log 2>&1; echo "exit code: $?" >> $L/21-with-delayed-watcher.log
cp /tmp/ab45-dr002/session.js.orig "$F"
grep -c "DELIVERY EXPERIMENT" "$F" > $L/22-restored-count.txt
for i in 1 2 3 4 5; do T > $L/23-unmodified-run-$i.log 2>&1; echo "run $i exit=$?" >> $L/23-unmodified-summary.log; done
rm -rf .tmp-tests
touch /tmp/ab45-dr002/race.done
