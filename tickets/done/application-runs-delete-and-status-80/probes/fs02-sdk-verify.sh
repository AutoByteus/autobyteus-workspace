#!/bin/bash
# FS-02: the release-application-sdk.yml `verify` job's run steps, in order, on a fresh clone of the commit under test.
# The two `uses:` steps (pnpm 10.28.2, Node 22) are the host's: /root/.autobyteus-e2e/bin/pnpm and the installed Node 22.
set -uo pipefail
COMMIT=$1; ROOT=/root/.autobyteus-e2e/a80/fs/fs02
export PATH=/root/.autobyteus-e2e/bin:$PATH
rm -rf $ROOT && mkdir -p $ROOT/runner-temp
git clone --quiet --no-local /home/autobyteus/workspace/autobyteus-80 $ROOT/clone && cd $ROOT/clone && git checkout --quiet $COMMIT && git log --oneline -1 | cut -c1-80
export RUNNER_TEMP=$ROOT/runner-temp
echo "pnpm $(pnpm --version), node $(node --version)"
step() { echo "== STEP: $1"; }
fail=0
step "Test the publish step with the real npm"
( set -euo pipefail
  echo "runner's npm: $(npm --version)"
  python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
  mkdir -p "${RUNNER_TEMP}/publish-job-npm"
  npm install --prefix "${RUNNER_TEMP}/publish-job-npm" --no-audit --no-fund npm@^11.5.1
  export PATH="${RUNNER_TEMP}/publish-job-npm/node_modules/.bin:${PATH}"
  test "$(command -v npm)" = "${RUNNER_TEMP}/publish-job-npm/node_modules/.bin/npm"
  echo "the publish job's npm: $(npm --version)"
  python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v ) || { echo "STEP FAILED"; fail=1; }
step "Install dependencies"; pnpm install --frozen-lockfile || { echo "STEP FAILED"; fail=1; }
step "Build the four packages"
( set -euo pipefail
  pnpm -C autobyteus-application-sdk-contracts build
  pnpm -C autobyteus-application-frontend-sdk build
  pnpm -C autobyteus-application-backend-sdk build
  pnpm -C autobyteus-application-devkit build ) || { echo "STEP FAILED"; fail=1; }
step "Test the four packages"
( set -euo pipefail
  pnpm -C autobyteus-application-sdk-contracts test
  pnpm -C autobyteus-application-frontend-sdk test
  pnpm -C autobyteus-application-backend-sdk test
  pnpm -C autobyteus-application-devkit test
  node --test scripts/application-sdk/application-sdk-release.test.mjs ) || { echo "STEP FAILED"; fail=1; }
step "Check the versions (branch push: no tag)"; pnpm application-sdk:verify || { echo "STEP FAILED"; fail=1; }
step "Pack, inspect and install the packed packages from an empty folder"; pnpm application-sdk:verify-packed --keep "${RUNNER_TEMP}/application-sdk-tarballs" || { echo "STEP FAILED"; fail=1; }
step "Dry-run npm publish for each tarball"
( set -euo pipefail
  for tarball in "${RUNNER_TEMP}"/application-sdk-tarballs/*.tgz; do npm publish "${tarball}" --access public --dry-run; done ) || { echo "STEP FAILED"; fail=1; }
echo "FS02_DONE fail=$fail"
