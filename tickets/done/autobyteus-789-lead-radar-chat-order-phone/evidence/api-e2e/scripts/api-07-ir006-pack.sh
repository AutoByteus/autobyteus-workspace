#!/bin/bash
# API-REV-006. Export only the four SDK projects from the fixed commit. The scratch consumer must install
# these tarballs even though they have the same version numbers as the defective registry packages.
set -euo pipefail
out=$1
rev=5520d355c8
case "$out" in /*) ;; *) echo "Use an absolute scratch path"; exit 1 ;; esac
commit=$(git rev-parse "$rev^{commit}")
mkdir -m 700 "$out"
mkdir "$out"/{home,tmp,tree,packed}
run(){ env -i PATH="$PATH" HOME="$out/home" TMPDIR="$out/tmp" COREPACK_HOME="$HOME/.cache/node/corepack" LANG=en_US.UTF-8 "$@"; }
echo "API-07 IR-006 build and pack $commit, $(date), $(uname -sm), $(node -v)"
git archive "$commit" package.json pnpm-lock.yaml pnpm-workspace.yaml autobyteus-application-{sdk-contracts,backend-sdk,frontend-sdk,devkit} | tar -xf - -C "$out/tree"
cd "$out/tree"
run pnpm install --frozen-lockfile --child-concurrency=1 --network-concurrency=4
for p in sdk-contracts frontend-sdk backend-sdk devkit; do
  run pnpm -C "autobyteus-application-$p" build
  run pnpm -C "autobyteus-application-$p" pack --pack-destination "$out/packed" > "$out/pack-$p.log"
done
shasum -a 256 "$out/packed/"*.tgz
shasum -a 256 autobyteus-application-frontend-sdk/dist/agent-chat/agent-chat.js
echo "exit 0 $(date)"
