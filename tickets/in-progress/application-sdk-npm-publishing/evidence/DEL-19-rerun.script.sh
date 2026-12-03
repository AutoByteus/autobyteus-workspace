#!/bin/bash
export PATH=/root/.local/bin:/tmp/sm-bin:$PATH
export HOME=/root
W=/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
L=/tmp/ab45-dr003/logs
cd "$W"
step() { local name="$1"; shift; echo "=== STEP $name: $* ($(date -u +%H:%M:%S), load $(cut -d' ' -f1 /proc/loadavg))" >> $L/progress.log; "$@" > "$L/$name.log" 2>&1; local rc=$?; echo "=== STEP $name exit=$rc ($(date -u +%H:%M:%S))" >> $L/progress.log; echo "exit code: $rc" >> "$L/$name.log"; }
step 01-install pnpm install --frozen-lockfile
step 02-verify-tag pnpm application-sdk:verify --tag application-sdk-v0.1.0
step 03-contract-dist pnpm check:contract-dist
step 04-server-typecheck pnpm -C autobyteus-server-ts typecheck
step 05-build-contracts pnpm -C autobyteus-application-sdk-contracts build
step 06-build-frontend pnpm -C autobyteus-application-frontend-sdk build
step 07-build-backend pnpm -C autobyteus-application-backend-sdk build
step 08-build-devkit pnpm -C autobyteus-application-devkit build
step 09-devkit-tests env -u NODE_ENV pnpm -C autobyteus-application-devkit test
rm -rf autobyteus-application-devkit/.tmp-tests
step 10-release-script-test node --test scripts/application-sdk/application-sdk-release.test.mjs
step 11-workflow-test python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
rm -rf /tmp/ab45-dr003/tarballs
step 12-verify-packed env -u NODE_ENV pnpm application-sdk:verify-packed --keep /tmp/ab45-dr003/tarballs
rm -rf autobyteus-application-devkit/.tmp-tests
step 13-integration-prepare pnpm -C autobyteus-server-ts test:integration:prepare
step 14-portable-defaults pnpm -C autobyteus-server-ts exec vitest run tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts --no-watch --testTimeout=60000
step 15-boundaries pnpm -C autobyteus-server-ts exec vitest run tests/architecture/application-framework-boundaries.test.ts --no-watch --testTimeout=60000
step 16-licensing python3 scripts/check_licensing.py
step 17-hygiene python3 scripts/check_repository_artifact_hygiene.py
step 18-secret-gate scripts/check_secrets.sh
rm -rf autobyteus-application-devkit/.tmp-tests
echo ALL-DONE >> $L/progress.log
touch /tmp/ab45-dr003/rerun.done
