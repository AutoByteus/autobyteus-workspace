#!/bin/bash
# API-12: fresh-start build of the commit under test, as TESTING.md "Fresh-start build" and release-desktop.yml's macOS ARM64 job say.
W="$1"; WT=<worktree>; COMMIT="$2"
step() { echo; echo "=== STEP $* ($(date '+%H:%M:%S'))"; }
run() { echo "\$ $*"; "$@"; local rc=$?; echo "-> exit $rc"; [[ $rc == 0 ]] || { echo "STOPPED at: $*"; exit $rc; }; }
step clone
run git clone --quiet --no-local "$WT" "$W/fresh"
cd "$W/fresh" || exit 1
run git checkout --quiet "$COMMIT"
git log --oneline -1
step "gates of the release workflows, from the clone root"
run python3 scripts/check_repository_artifact_hygiene.py
run python3 scripts/check_licensing.py
step "frozen install alone"
run pnpm install --frozen-lockfile
step "Build Electron macOS ARM64 (unsigned)"
cd autobyteus-web || exit 1
ulimit -n 65536 || ulimit -n 10240 || true
run env NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64
cd .. || exit 1
step "Verify bundled Prisma ARM64 engine target"
ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"
run test -n "$ENGINES_DIR"
run test -f "$ENGINES_DIR/schema-engine-darwin-arm64"
CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"
run test -n "$CLIENT_DIR"
run test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node"
step "Verify packaged terminal runtime ARM64"
run node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64
APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path '*/AutoByteus.app/Contents/Resources/server' -type d -print -quit)"
run test -n "$APP_SERVER_ROOT"
run node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64
APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}"
run env ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 --spawn-probe
ls -1 autobyteus-web/electron-dist/*.dmg autobyteus-web/electron-dist/*.zip 2>/dev/null
echo "FRESH-START-OK ($(date '+%H:%M:%S'))"
