#!/bin/bash
set -eu
S=/private/tmp/api789/sdk
cd /private/tmp/api789/sdk-clean
echo "API-14 $(date) $(git rev-parse --short HEAD) dedicated pnpm 10.28.2 + current corepack"
run() { echo "[api-14] $*"; env -i PATH="$S/pnpm/node_modules/.bin:$S/runner/node_modules/.bin:$PATH" HOME="$S/home" COREPACK_HOME="$S/corepack37" TMPDIR="$S/tmp" LANG=en_US.UTF-8 "$@"; }
run npm install --prefix "$S/runner" --no-audit --no-fund corepack@0.37.0
run npm install --prefix "$S/pnpm" --no-audit --no-fund pnpm@10.28.2
run corepack --version
run pnpm --version
run pnpm application-sdk:verify-packed --keep "$S/packed"
for f in "$S"/packed/*.tgz; do run npm publish "$f" --access public --dry-run; done
echo "API-14 PASS"
