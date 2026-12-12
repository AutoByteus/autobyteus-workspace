#!/bin/bash
# API-03 base check: the one failing engine-config test on the base commit a8d348cd22, same scripted agy.
set -uo pipefail
B=/private/tmp/ab810-api/base-clone
W=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript
echo "# API-03 base check $(date)"
rm -rf "$B"; git clone -q --no-local "$W" "$B" && cd "$B" && git checkout -q --detach a8d348cd22 && git log --oneline -1
CI=true pnpm install --frozen-lockfile > /private/tmp/ab810-api/logs/base-install.log 2>&1; echo "install exit $?"
pnpm -C autobyteus-application-devkit test:engine-config:prepare > /private/tmp/ab810-api/logs/base-prepare.log 2>&1; echo "prepare exit $?"
cd autobyteus-application-devkit
for i in 1 2; do node --test --test-name-pattern="bare Escape key before Enter" tests/application-config-terminal.test.mjs 2>&1 | grep -E "^not ok|^ok|OSError|^# (pass|fail)"; done
echo "== done $(date)"
