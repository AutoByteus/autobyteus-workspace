#!/bin/bash
# API-68-22: a fresh clone of the commit under test, the release jobs' install and build commands in their order.
# Usage (from run-evidence.sh, cwd = the clone's parent): run-fresh.sh <worktree> <clone dir>
set -u
worktree=$1 clone=$2
step() { echo; echo "\$ $*"; local t0=$SECONDS; "$@" > "$clone.step.log" 2>&1; local rc=$?; tail -12 "$clone.step.log"; echo "status $rc after $((SECONDS - t0))s"; [ $rc -eq 0 ] || failed="$failed [$*]"; }
failed=
# A HOME of its own beside the clone (same disk), so the runner-like install starts from an empty pnpm store and cache
# and nothing large lands in the RAM-backed /tmp.
export HOME="$clone-home"; mkdir -p "$HOME"
git clone --no-local --quiet "$worktree" "$clone" || exit 1
cd "$clone" || exit 1
git checkout --quiet "$(git -C "$worktree" rev-parse HEAD)" || exit 1
echo "clone at $(git rev-parse --short=10 HEAD); untracked or modified: $(git status --porcelain | wc -l)"
step python3 scripts/check_repository_artifact_hygiene.py
step python3 scripts/check_licensing.py
step pnpm install --frozen-lockfile
# .github/workflows/release-application-sdk.yml, job `verify`
step python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py
step pnpm -C autobyteus-application-sdk-contracts build
step pnpm -C autobyteus-application-frontend-sdk build
step pnpm -C autobyteus-application-backend-sdk build
step pnpm -C autobyteus-application-devkit build
step pnpm -C autobyteus-application-sdk-contracts test
step pnpm -C autobyteus-application-frontend-sdk test
step pnpm -C autobyteus-application-backend-sdk test
step pnpm -C autobyteus-application-devkit test
step node --test scripts/application-sdk/application-sdk-release.test.mjs
step pnpm application-sdk:verify
step pnpm application-sdk:verify-packed --keep "$clone-tarballs"
for tarball in "$clone-tarballs"/*.tgz; do step npm publish "$tarball" --access public --dry-run; done
# the server build the release jobs make, then both typechecks and the web guards
step pnpm -C autobyteus-server-ts build
step pnpm -C autobyteus-server-ts typecheck
step pnpm -C autobyteus-web typecheck
step pnpm -C autobyteus-web guard:web-boundary
step pnpm -C autobyteus-web guard:localization-boundary
step pnpm -C autobyteus-web audit:localization-literals
step pnpm check:contract-dist
# .github/workflows/release-desktop.yml, job `Build Linux x64`: a second fresh clone, the job's order up to packaging
# (`build:electron:linux:x64` without its last command, electron-builder, which needs the pinned Go toolchain).
desk="$clone-desktop"
git clone --no-local --quiet "$worktree" "$desk" || exit 1
cd "$desk" || exit 1
git checkout --quiet "$(git -C "$worktree" rev-parse HEAD)" || exit 1
echo; echo "second clone at $(git rev-parse --short=10 HEAD); untracked or modified: $(git status --porcelain | wc -l)"
step python3 scripts/check_repository_artifact_hygiene.py
step python3 scripts/check_licensing.py
step pnpm install --frozen-lockfile
export NODE_ENV=production AUTOBYTEUS_BUILD_FLAVOR=personal GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace
step pnpm -C autobyteus-web run guard:web-boundary
step pnpm -C autobyteus-web run guard:localization-boundary
step pnpm -C autobyteus-web run audit:localization-literals
step pnpm -C autobyteus-web run typecheck
step env AUTOBYTEUS_ELECTRON_LINUX_TARGET_ARCH=x64 pnpm -C autobyteus-web run prepare-server
step pnpm -C autobyteus-web run generate:electron
step pnpm -C autobyteus-web run transpile-electron
step pnpm -C autobyteus-web exec tsc -p build/tsconfig.json
echo
if [ -z "$failed" ]; then echo "fresh-start: every step passed"; else echo "fresh-start: FAILED:$failed"; exit 1; fi
