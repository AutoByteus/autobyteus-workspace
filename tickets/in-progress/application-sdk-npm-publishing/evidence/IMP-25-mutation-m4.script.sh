#!/bin/bash
export PATH=/tmp/sm-bin:$PATH
cd /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
D=autobyteus-application-devkit; CTRL=$D/src/engine/autobyteus-engine-controller.ts
trap 'git checkout -- "$CTRL"; pnpm -C $D build >/dev/null 2>&1; echo "files still changed after restore: $(git status --short -- "$CTRL" | wc -l)"' EXIT
echo "=== M4: the command's shutdown budget equals the controller's force-kill wait (the CR-001 defect), against the final CLI test"
sed -i "s/export const ENGINE_COMMAND_SHUTDOWN_BUDGET_MS = 2 \* ENGINE_STOP_TIMEOUT_MS;/export const ENGINE_COMMAND_SHUTDOWN_BUDGET_MS = ENGINE_STOP_TIMEOUT_MS;/" $CTRL; git diff --stat -- $CTRL | tail -1
pnpm -C $D build >/dev/null 2>&1
(cd $D && node --test --test-name-pattern="force-stops an engine whose close never yields" tests/autobyteus-cli-engine.test.mjs 2>&1 | grep -E "^(not )?ok|^# (pass|fail)|Application process did not close|code: [01]")
