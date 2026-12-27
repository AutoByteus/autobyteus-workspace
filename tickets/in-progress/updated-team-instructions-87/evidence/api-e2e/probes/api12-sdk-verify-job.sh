#!/usr/bin/env bash
# API-12 (autobyteus-87): the `verify` job of .github/workflows/release-application-sdk.yml, its run steps in its order,
# on a fresh clone. Usage: api12-sdk.sh <fresh-dir>
set -uo pipefail
d="$1"
run() {
  echo; echo "### STEP: $1"; shift
  env -i PATH="$d/bin:/home/ryan-ai/.nvm/versions/node/v22.23.2/bin:/usr/local/bin:/usr/bin:/bin" HOME="$d/sdk-home" \
    TMPDIR="$d/sdk-tmp" RUNNER_TEMP="$d/sdk-runner" CI=true GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace \
    COREPACK_HOME="$d/corepack" COREPACK_ENABLE_DOWNLOAD_PROMPT=0 LANG=C.UTF-8 bash -c "set -euo pipefail; $*"
  local status=$?; echo "### EXIT $status"; [[ $status == 0 ]] || exit $status
}
cd "$d/sdk" || exit 1
echo "commit $(git rev-parse HEAD) | tree changes: $(git status --porcelain | wc -l) | dist folders present: $(ls -d autobyteus-application-*/dist autobyteus-server-ts/dist 2>/dev/null | wc -l)"
run "Publish step test with the runner's npm, then with npm 11.5.1 or later" 'npm --version; python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py; mkdir -p "$RUNNER_TEMP/publish-job-npm"; npm install --prefix "$RUNNER_TEMP/publish-job-npm" --no-audit --no-fund npm@^11.5.1; export PATH="$RUNNER_TEMP/publish-job-npm/node_modules/.bin:$PATH"; npm --version; python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py'
run "Install dependencies" 'pnpm --version; pnpm install --frozen-lockfile'
run "Build the four packages" 'for p in sdk-contracts frontend-sdk backend-sdk devkit; do pnpm -C autobyteus-application-$p build; done'
run "Test the four packages" 'for p in sdk-contracts frontend-sdk backend-sdk devkit; do pnpm -C autobyteus-application-$p test; done; node --test scripts/application-sdk/application-sdk-release.test.mjs'
run "Check the versions" 'pnpm application-sdk:verify'
run "Pack, inspect and install the packed packages from an empty folder" 'pnpm application-sdk:verify-packed --keep "$RUNNER_TEMP/application-sdk-tarballs"'
run "Dry-run npm publish for each tarball" 'for t in "$RUNNER_TEMP"/application-sdk-tarballs/*.tgz; do npm publish "$t" --access public --dry-run; done'
echo "### DONE"
