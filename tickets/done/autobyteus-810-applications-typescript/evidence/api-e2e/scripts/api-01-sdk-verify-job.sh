#!/bin/bash
# API-01: the SDK release workflow's `verify` job steps (.github/workflows/release-application-sdk.yml), in order,
# from the fresh clone after `pnpm install --frozen-lockfile` (H1). Commit b3dd5ccecd (code 1fe7795f0f).
set -euo pipefail
C=/private/tmp/ab810-api/clone
KEEP=/private/tmp/ab810-api/sdk-tarballs
cd "$C"
echo "# API-01 SDK verify job steps; commit $(git rev-parse --short HEAD); $(date); node $(node -v); pnpm $(pnpm -v); npm $(npm -v)"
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
echo "== Pack, inspect and install the packed packages from an empty folder"
rm -rf "$KEEP"
pnpm application-sdk:verify-packed --keep "$KEEP"
echo "== Dry-run npm publish for each tarball"
for tarball in "$KEEP"/*.tgz; do
  npm publish "${tarball}" --access public --dry-run
done
echo "== API-01 ALL STEPS PASSED $(date)"
