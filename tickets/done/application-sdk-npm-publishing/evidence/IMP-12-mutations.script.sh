#!/bin/bash
export PATH=/tmp/sm-bin:$PATH
cd /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
RUNNER=autobyteus-application-devkit/src/engine/autobyteus-engine-runner.ts
WF=.github/workflows/release-application-sdk.yml
VP=scripts/application-sdk/verify-packed-packages.mjs
restore() { git checkout -- "$RUNNER" "$WF" "$VP"; pnpm -C autobyteus-application-devkit build >/dev/null 2>&1; git status --short -- "$RUNNER" "$WF" "$VP" | wc -l | sed 's/^/files still changed after restore: /'; }
trap restore EXIT

echo "=== M1: remove the runner's IPC-disconnect trigger (the devkit dying must still close the host)"
sed -i "/process.on('disconnect'/d" "$RUNNER"; git diff --stat -- "$RUNNER" | tail -1
pnpm -C autobyteus-application-devkit build >/dev/null 2>&1
(cd autobyteus-application-devkit && node --test tests/autobyteus-engine.test.mjs 2>&1 | grep -E "^not ok|^# (pass|fail)")
git checkout -- "$RUNNER"

echo "=== M2: remove the runner's SIGINT trigger (Ctrl-C must close the host)"
sed -i "/process.on('SIGINT'/d" "$RUNNER"; git diff --stat -- "$RUNNER" | tail -1
pnpm -C autobyteus-application-devkit build >/dev/null 2>&1
(cd autobyteus-application-devkit && node --test tests/autobyteus-engine.test.mjs 2>&1 | grep -E "^not ok|^# (pass|fail)")
git checkout -- "$RUNNER"

echo "=== M3: give the verify job the publish credential"
python3 - <<'PY'
p='.github/workflows/release-application-sdk.yml'
s=open(p).read()
s=s.replace("      - name: Build the four packages\n","      - name: Build the four packages\n        env:\n          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}\n",1)
open(p,'w').write(s)
PY
git diff --stat -- "$WF" | tail -1
python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py 2>&1 | grep -E "^(FAIL|ERROR)|^Ran|^OK|^FAILED"
git checkout -- "$WF"

