#!/bin/bash
export PATH=/tmp/sm-bin:$PATH
export HOME=/root
W=/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
L=/tmp/ab45-dr002/logs
cd "$W"
step() { local name="$1"; shift; echo "=== STEP $name: $* ($(date -u +%H:%M:%S))" >> $L/progress.log; "$@" > "$L/$name.log" 2>&1; local rc=$?; echo "=== STEP $name exit=$rc ($(date -u +%H:%M:%S))" >> $L/progress.log; echo "exit code: $rc" >> "$L/$name.log"; }
step 01-verify-tag pnpm application-sdk:verify --tag application-sdk-v0.1.0
step 02-install pnpm install --frozen-lockfile
step 03-build-contracts pnpm -C autobyteus-application-sdk-contracts build
step 04-build-frontend pnpm -C autobyteus-application-frontend-sdk build
step 05-build-backend pnpm -C autobyteus-application-backend-sdk build
step 06-build-devkit pnpm -C autobyteus-application-devkit build
step 07-devkit-tests env -u NODE_ENV pnpm -C autobyteus-application-devkit test
step 08-release-script-test node --test scripts/application-sdk/application-sdk-release.test.mjs
step 09-workflow-test python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
rm -rf /tmp/ab45-dr002/tarballs
step 10-verify-packed env -u NODE_ENV pnpm application-sdk:verify-packed --keep /tmp/ab45-dr002/tarballs
step 11-licensing python3 scripts/check_licensing.py
step 12-hygiene python3 scripts/check_repository_artifact_hygiene.py
rm -rf autobyteus-application-devkit/.tmp-tests
echo ALL-DONE >> $L/progress.log
touch /tmp/ab45-dr002/prepublish.done
