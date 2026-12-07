#!/bin/bash
# F-02 (continued): verify-packed and the publish dry run. setup-node puts corepack on the runner's PATH; add node's own bin here.
set -euo pipefail
cd /private/tmp/api749/fresh-sdk
export PATH="${PATH}:/Users/normy/.hermes/node/bin"
echo "start $(date -u +%FT%TZ) corepack $(corepack --version)"
echo "== Pack, inspect and install the packed packages"
rm -rf /private/tmp/api749/ev/F-02/tarballs
pnpm application-sdk:verify-packed --keep /private/tmp/api749/ev/F-02/tarballs
echo "== Dry-run npm publish (npm $(/private/tmp/api749/ev/F-02/publish-job-npm/node_modules/.bin/npm -v))"
for tarball in /private/tmp/api749/ev/F-02/tarballs/*.tgz; do /private/tmp/api749/ev/F-02/publish-job-npm/node_modules/.bin/npm publish "${tarball}" --access public --dry-run; done
echo "F-02 rest PASS $(date -u +%FT%TZ)"
