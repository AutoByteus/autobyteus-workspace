#!/bin/bash
# API-42: the Linux ARM64 desktop release job's commands, in the job's order, on a fresh clone (no build output).
set -u
COMMIT=8001605b71
SRC=/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue
CLONE=/tmp/api83-fresh/clone
export HOME=/tmp/api83-fresh/home
mkdir -p "$HOME"
export CI=true
# the release runner sets GITHUB_REPOSITORY (release-desktop.yml checks it); a local-path clone has no GitHub origin
export GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace
export PATH=/tmp/api83-bin:/usr/local/bin:/usr/bin:/bin
unset NODE_ENV
step() { local name="$1"; shift; echo "=== STEP $name :: $*"; date -u +%T; "$@"; local rc=$?; echo "=== STEP $name exit=$rc"; date -u +%T; return 0; }
step clone git clone --no-local "$SRC" "$CLONE"
cd "$CLONE" && step checkout git checkout -q "$COMMIT" && git log --oneline -1
step submodules sh -c 'test -f .gitmodules && git submodule update --init --recursive || echo "no .gitmodules"'
step hygiene python3 scripts/check_repository_artifact_hygiene.py
step licensing python3 scripts/check_licensing.py
step install pnpm install --frozen-lockfile
step trust node scripts/desktop-package/prepare-build-trust.mjs build-only /tmp/api83-fresh/desktop-trust
step node-units sh -c 'node --test scripts/desktop-package/*.test.mjs'
step go-units sh -c 'cd autobyteus-web/linux-install && go test ./...'
cd "$CLONE/autobyteus-web" && AUTOBYTEUS_BUILD_FLAVOR=personal step build-electron-linux-arm64 pnpm build:electron:linux:arm64
echo "=== ALL STEPS DONE"
