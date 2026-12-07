#!/bin/bash
# F-02: release-application-sdk.yml `verify` job steps in order, from a fresh clone after `pnpm install --frozen-lockfile` only.
set -euo pipefail
cd /private/tmp/api749/fresh-sdk
echo "start $(date -u +%FT%TZ) commit $(git rev-parse HEAD) node $(node -v) pnpm $(pnpm -v) npm $(npm -v)"
echo "== Test the publish step with the real npm (runner's npm)"
python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
mkdir -p /private/tmp/api749/ev/F-02/publish-job-npm
npm install --prefix /private/tmp/api749/ev/F-02/publish-job-npm --no-audit --no-fund npm@^11.5.1
export PATH="/private/tmp/api749/ev/F-02/publish-job-npm/node_modules/.bin:${PATH}"
test "$(command -v npm)" = "/private/tmp/api749/ev/F-02/publish-job-npm/node_modules/.bin/npm"
echo "the publish job's npm: $(npm --version)"
python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
echo "== Build the four packages"
pnpm -C autobyteus-application-sdk-contracts build
pnpm -C autobyteus-application-frontend-sdk build
pnpm -C autobyteus-application-backend-sdk build
pnpm -C autobyteus-application-devkit build
echo "== Test the four packages"
pnpm -C autobyteus-application-sdk-contracts test
pnpm -C autobyteus-application-frontend-sdk test
pnpm -C autobyteus-application-backend-sdk test
pnpm -C autobyteus-application-devkit test
node --test scripts/application-sdk/application-sdk-release.test.mjs
echo "== Check the versions"
pnpm application-sdk:verify
echo "== Pack, inspect and install the packed packages"
pnpm application-sdk:verify-packed --keep /private/tmp/api749/ev/F-02/tarballs
echo "== Dry-run npm publish"
for tarball in /private/tmp/api749/ev/F-02/tarballs/*.tgz; do npm publish "${tarball}" --access public --dry-run; done
echo "F-02 PASS $(date -u +%FT%TZ)"
