#!/bin/bash
# Mutation checks for the review-fix round: break one rule, rerun its test, restore from git.
export PATH=/tmp/sm-bin:/root/.local/bin:$PATH
cd /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
D=autobyteus-application-devkit
RUNNER=$D/src/engine/autobyteus-engine-runner.ts
LIFE=$D/src/development/development-process-lifetime.ts
CTRL=$D/src/engine/autobyteus-engine-controller.ts
restore() { git checkout -- "$RUNNER" "$LIFE" "$CTRL"; pnpm -C $D build >/dev/null 2>&1; echo "files still changed after restore: $(git status --short -- "$RUNNER" "$LIFE" "$CTRL" | wc -l)"; }
trap restore EXIT
run() { # label file test-name-pattern
  (cd $D && node --test --test-name-pattern="$2" "$1" 2>&1 | grep -E "^not ok|^ok|^# (pass|fail)")
}
mutate_and_run() { # description  sed-expression  file  testfile  pattern
  echo "=== $1"
  sed -i "$2" "$3"; git diff --stat -- "$3" | tail -1
  pnpm -C $D build >/dev/null 2>&1
  run "$4" "$5"
  git checkout -- "$3"
}
mutate_and_run "M1: the runner has no SIGHUP trigger (terminal close must close the host)" \
  "/process.on('SIGHUP'/d" $RUNNER tests/autobyteus-engine.test.mjs "terminal close"
mutate_and_run "M2: the runner does not ignore write errors on its stdout/stderr" \
  "s/^  ignoreOutputErrors();$//" $RUNNER tests/autobyteus-engine.test.mjs "write error on the runner"
mutate_and_run "M3: the devkit's shutdown helper has no SIGHUP trigger (a wedged engine would be orphaned)" \
  "/process.on('SIGHUP', shutdown)/d" $LIFE tests/autobyteus-engine.test.mjs "never finishes closing"
pkill -f 'abx-engine-terminal-close-wedged' || true
mutate_and_run "M4: the command's shutdown budget equals the controller's force-kill wait (the CR-001 defect)" \
  "s/export const ENGINE_COMMAND_SHUTDOWN_BUDGET_MS = 2 \* ENGINE_STOP_TIMEOUT_MS;/export const ENGINE_COMMAND_SHUTDOWN_BUDGET_MS = ENGINE_STOP_TIMEOUT_MS;/" $CTRL tests/autobyteus-cli-engine.test.mjs "force-stops an engine whose close never yields"
