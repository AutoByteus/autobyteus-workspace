#!/bin/bash
# F-02 (continued): the verify job's steps after the devkit test step, which stopped on FU-749-05.
set -euo pipefail
cd /private/tmp/api749/fresh-sdk
export PATH="/private/tmp/api749/ev/F-02/publish-job-npm/node_modules/.bin:${PATH}"
echo "start $(date -u +%FT%TZ) npm $(npm -v)"
node --test scripts/application-sdk/application-sdk-release.test.mjs
echo "== Check the versions"
pnpm application-sdk:verify
echo "== Pack, inspect and install the packed packages"
pnpm application-sdk:verify-packed --keep /private/tmp/api749/ev/F-02/tarballs
echo "== Dry-run npm publish"
for tarball in /private/tmp/api749/ev/F-02/tarballs/*.tgz; do npm publish "${tarball}" --access public --dry-run; done
echo "F-02 rest PASS $(date -u +%FT%TZ)"
