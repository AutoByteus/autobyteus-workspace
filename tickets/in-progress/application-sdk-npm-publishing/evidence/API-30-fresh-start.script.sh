#!/usr/bin/env bash
# API-30: the publish workflow's verify job up to its test step, from a fresh clone (the release failure delivery handed over).
# args: <source worktree> <commit> <clone dir>
set -uo pipefail
SRC=$1 COMMIT=$2 CLONE=$3
export PATH=/root/.autobyteus-e2e/bin:$PATH
unset NODE_ENV
step() { echo; echo "=== STEP: $1 ($(date -u +%H:%M:%S); load $(cut -d' ' -f1 /proc/loadavg))"; }
step "checkout (git clone --no-local, full history and tags like fetch-depth: 0)"
rm -rf "$CLONE"; git clone -q --no-local "$SRC" "$CLONE" || exit 1
cd "$CLONE"; git checkout -q "$COMMIT" || exit 1
echo "HEAD $(git rev-parse HEAD); v* tags: $(git tag -l 'v*' | wc -l); untracked build output: $(git status --porcelain | wc -l); node $(node -v); pnpm $(pnpm -v)"
step "Install dependencies: pnpm install --frozen-lockfile"
pnpm install --frozen-lockfile 2>&1 | tail -5; echo "exit ${PIPESTATUS[0]}"
step "Build the four packages"
for p in contracts frontend-sdk backend-sdk; do :; done
set -e
pnpm -C autobyteus-application-sdk-contracts build >/dev/null
pnpm -C autobyteus-application-frontend-sdk build >/dev/null
pnpm -C autobyteus-application-backend-sdk build >/dev/null
pnpm -C autobyteus-application-devkit build >/dev/null
echo "four packages built"
set +e
step "Test the four packages"
for c in "pnpm -C autobyteus-application-sdk-contracts test" "pnpm -C autobyteus-application-frontend-sdk test" "pnpm -C autobyteus-application-backend-sdk test" "pnpm -C autobyteus-application-devkit test" "node --test scripts/application-sdk/application-sdk-release.test.mjs"; do
  echo; echo "--- $c"; $c 2>&1 | grep -E "^not ok|^# (tests|pass|fail)|Timed out|ERR" ; echo "exit ${PIPESTATUS[0]}"
done
echo; echo "JOB STEPS DONE"
