#!/bin/bash
# API-01 (continued): the `verify` job's steps from the step that failed in logs/API-01.log (devkit test, test 34
# timed out at load ~52), in order. Same clone, commit b3dd5ccecd.
set -euo pipefail
C=/private/tmp/ab810-api/clone
KEEP=/private/tmp/ab810-api/sdk-tarballs
cd "$C"
echo "# API-01b; commit $(git rev-parse --short HEAD); $(date); load: $(uptime | sed 's/.*averages://')"
echo "== Test the four packages (devkit, then the release test)"
pnpm -C autobyteus-application-devkit test
node --test scripts/application-sdk/application-sdk-release.test.mjs
echo "== Check the versions"
pnpm application-sdk:verify
echo "== Pack, inspect and install the packed packages from an empty folder"
rm -rf "$KEEP"
pnpm application-sdk:verify-packed --keep "$KEEP"
echo "== Dry-run npm publish for each tarball"
for tarball in "$KEEP"/*.tgz; do
  npm publish "${tarball}" --access public --dry-run
done
echo "== API-01 ALL STEPS PASSED $(date)"
