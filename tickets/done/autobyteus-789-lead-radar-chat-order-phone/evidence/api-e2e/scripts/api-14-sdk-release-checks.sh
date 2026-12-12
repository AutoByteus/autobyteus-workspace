#!/bin/bash
# API-14: the SDK release workflow's verify job (.github/workflows/release-application-sdk.yml), on this worktree's
# frozen install (pass a fresh clone as $1 for the fresh-start proof), under env -i: the workflow unittest (runner's npm), build and test of the four packages, the release
# script's test, `application-sdk:verify`, `verify-packed` (pack, inspect, install from an empty folder) and a publish
# dry run of each tarball. Nothing is published.
A=${1:-/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e}
R=/private/tmp/api789/sdk; mkdir -p "$R/home" "$R/tmp"
cd "$A" || exit 1; echo "[api-14] $(date) dir $A commit $(git rev-parse --short HEAD)"
run() { echo "[api-14] \$ $*"; env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" LANG=en_US.UTF-8 "$@" || { echo "[api-14] FAILED: $*"; exit 1; }; }
if [ "$2" != "after-install" ]; then
  run npm --version
  run python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
  run npm install --prefix "$R/publish-job-npm" --no-audit --no-fund npm@^11.5.1
  (export PATH="$R/publish-job-npm/node_modules/.bin:$PATH"; run npm --version; run python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v) || exit 1
  [ "$2" = "publish-test" ] && exit 0
  run pnpm install --frozen-lockfile
fi
for p in autobyteus-application-sdk-contracts autobyteus-application-frontend-sdk autobyteus-application-backend-sdk autobyteus-application-devkit; do run pnpm -C $p build; done
for p in autobyteus-application-sdk-contracts autobyteus-application-frontend-sdk autobyteus-application-backend-sdk autobyteus-application-devkit; do run pnpm -C $p test; done
run node --test scripts/application-sdk/application-sdk-release.test.mjs
run pnpm application-sdk:verify
run pnpm application-sdk:verify-packed --keep "$R/tarballs"
for t in "$R"/tarballs/*.tgz; do run npm publish "$t" --access public --dry-run; done
echo "[api-14] exit 0 $(date)"
