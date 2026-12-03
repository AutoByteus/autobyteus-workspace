#!/usr/bin/env bash
# API-01: the SDK workflow's `verify` job, reproduced from a fresh clone (no build output, install alone, then the job's steps in its order).
# Usage: api01-verify-job.sh <worktree> <commit> <clone-dir> <runner-temp-dir>
set -euo pipefail
WT="$1"; COMMIT="$2"; CLONE="$3"; RT="$4"
export PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV
export RUNNER_TEMP="$RT"
step() { echo; echo "=== STEP: $1 ($(date -u +%H:%M:%S))"; }
rm -rf "$CLONE" "$RT"; mkdir -p "$RT"
step "checkout (git clone --no-local, full history and tags like fetch-depth: 0)"
git clone --no-local --quiet "$WT" "$CLONE"
cd "$CLONE"; git checkout --quiet "$COMMIT"
# the clone carries the worktree's local tags? fetch the v* tags from the worktree as actions/checkout fetches them from origin
git fetch --quiet --tags "$WT" 'refs/tags/*:refs/tags/*' || true
echo "HEAD $(git rev-parse HEAD); v* tags: $(git tag -l 'v*' | wc -l); untracked build output: $(git status --porcelain --ignored | grep -c dist/ || true)"
echo "node $(node -v); pnpm $(pnpm --version)"
step "Install dependencies: pnpm install --frozen-lockfile"
pnpm install --frozen-lockfile
step "Build the four packages"
pnpm -C autobyteus-application-sdk-contracts build
pnpm -C autobyteus-application-frontend-sdk build
pnpm -C autobyteus-application-backend-sdk build
pnpm -C autobyteus-application-devkit build
step "Test the four packages"
pnpm -C autobyteus-application-sdk-contracts test
pnpm -C autobyteus-application-frontend-sdk test
pnpm -C autobyteus-application-backend-sdk test
pnpm -C autobyteus-application-devkit test
node --test scripts/application-sdk/application-sdk-release.test.mjs
step "Check the versions (branch run: no --tag)"
pnpm application-sdk:verify
step "Pack, inspect and install the packed packages from an empty folder"
pnpm application-sdk:verify-packed --keep "${RUNNER_TEMP}/application-sdk-tarballs"
step "Dry-run npm publish for each tarball"
for tarball in "${RUNNER_TEMP}"/application-sdk-tarballs/*.tgz; do
  echo "--- $tarball"
  npm publish "${tarball}" --access public --dry-run
done
step "DONE ($(date -u +%H:%M:%S))"
