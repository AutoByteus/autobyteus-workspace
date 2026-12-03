#!/bin/bash
export PATH=/root/.local/bin:/tmp/sm-bin:$PATH
export HOME=/root
W=/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing
L=/tmp/ab45-dr004/logs
TAG=application-sdk-v0.1.1
cd "$W"
step() { local name="$1"; shift; echo "=== STEP $name: $* ($(date -u +%H:%M:%S), load $(cut -d' ' -f1 /proc/loadavg))" >> $L/progress.log; "$@" > "$L/$name.log" 2>&1; local rc=$?; echo "=== STEP $name exit=$rc ($(date -u +%H:%M:%S))" >> $L/progress.log; echo "exit code: $rc" >> "$L/$name.log"; }
step 01-install pnpm install --frozen-lockfile
step 02-verify-tag pnpm application-sdk:verify --tag $TAG
step 03-contract-dist pnpm check:contract-dist
step 04-server-typecheck pnpm -C autobyteus-server-ts typecheck
step 05-web-typecheck pnpm -C autobyteus-web typecheck
step 06-build-contracts pnpm -C autobyteus-application-sdk-contracts build
step 07-build-frontend pnpm -C autobyteus-application-frontend-sdk build
step 08-build-backend pnpm -C autobyteus-application-backend-sdk build
step 09-build-devkit pnpm -C autobyteus-application-devkit build
step 10-devkit-tests env -u NODE_ENV pnpm -C autobyteus-application-devkit test
rm -rf autobyteus-application-devkit/.tmp-tests
step 11-release-script-test node --test scripts/application-sdk/application-sdk-release.test.mjs
step 12-workflow-test-runner-npm python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
rm -rf /tmp/ab45-dr004/publish-job-npm; mkdir -p /tmp/ab45-dr004/publish-job-npm
step 13-install-publish-job-npm npm install --prefix /tmp/ab45-dr004/publish-job-npm --no-audit --no-fund 'npm@^11.5.1'
step 14-workflow-test-publish-job-npm env PATH=/tmp/ab45-dr004/publish-job-npm/node_modules/.bin:$PATH bash -c 'echo "npm used: $(command -v npm) $(npm --version)"; python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v'
rm -rf /tmp/ab45-dr004/tarballs
step 15-verify-packed env -u NODE_ENV pnpm application-sdk:verify-packed --keep /tmp/ab45-dr004/tarballs
rm -rf autobyteus-application-devkit/.tmp-tests
step 16-integration-prepare pnpm -C autobyteus-server-ts test:integration:prepare
step 17-portable-defaults pnpm -C autobyteus-server-ts exec vitest run tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts --no-watch --testTimeout=60000
step 18-boundaries pnpm -C autobyteus-server-ts exec vitest run tests/architecture/application-framework-boundaries.test.ts --no-watch --testTimeout=60000
step 19-licensing python3 scripts/check_licensing.py
step 20-hygiene python3 scripts/check_repository_artifact_hygiene.py
# the packed tarballs: files, versions, dependencies, the minimum, a secret scan of the unpacked content
{
  for t in /tmp/ab45-dr004/tarballs/*.tgz; do
    n=$(basename "$t"); echo "$n files=$(tar -tzf "$t" | wc -l) top=$(tar -tzf "$t" | sed -E 's#^package/([^/]+).*#\1#' | sort -u | tr '\n' ' ')"
    tar -xzOf "$t" package/package.json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const p=JSON.parse(s);const deps=Object.entries({...p.dependencies,...p.peerDependencies}).map(([k,v])=>k+"@"+v).join(", ");console.log("  "+p.name+"@"+p.version+" license="+p.license+" access="+(p.publishConfig&&p.publishConfig.access)+" deps: "+deps)})'
  done
  echo "devkit minimum in the tarball: $(tar -xzOf /tmp/ab45-dr004/tarballs/autobyteus-application-devkit-0.1.1.tgz package/dist/engine/minimum-autobyteus-version.js | grep -o "1\.5\.15-beta\.[0-9]*" | head -1)"
  echo "starter ranges in the devkit tarball:"; tar -xzOf /tmp/ab45-dr004/tarballs/autobyteus-application-devkit-0.1.1.tgz package/templates/basic/package.json | grep -E '"\^|"version"'
  rm -rf /tmp/ab45-dr004/unpacked; mkdir -p /tmp/ab45-dr004/unpacked; for t in /tmp/ab45-dr004/tarballs/*.tgz; do d=/tmp/ab45-dr004/unpacked/$(basename "$t" .tgz); mkdir -p "$d"; tar -xzf "$t" -C "$d"; done
  gitleaks dir /tmp/ab45-dr004/unpacked --no-banner 2>&1 | tail -2
} > $L/21-tarballs-inspection.log 2>&1
step 22-secret-gate scripts/check_secrets.sh
rm -rf autobyteus-application-devkit/.tmp-tests
echo ALL-DONE >> $L/progress.log
touch /tmp/ab45-dr004/rerun.done
