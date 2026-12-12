#!/bin/bash
# API-02: the desktop release job (release-desktop.yml, macOS ARM64) from the fresh clone, after API-01.
# Build command and variables from TESTING.md "Fresh-start build"; then the job's two verify steps from the clone root.
set -euo pipefail
C=/private/tmp/ab810-api/clone
cd "$C"
echo "# API-02 desktop build; commit $(git rev-parse --short HEAD); $(date); node $(node -v); pnpm $(pnpm -v)"
ulimit -n 65536 2>/dev/null || ulimit -n 10240 || true
( cd autobyteus-web && NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace CI=true pnpm build:electron:mac -- --arm64 )
echo "== Verify bundled Prisma ARM64 engine target"
ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"
test -n "$ENGINES_DIR"; echo "Prisma engines dir: $ENGINES_DIR"
test -f "$ENGINES_DIR/schema-engine-darwin-arm64"
CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"
test -n "$CLIENT_DIR"; echo "Prisma client dir: $CLIENT_DIR"
test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node"
echo "== Verify packaged terminal runtime ARM64"
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64
APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path '*/AutoByteus.app/Contents/Resources/server' -type d -print -quit)"
test -n "$APP_SERVER_ROOT"
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64
APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}"
ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 --spawn-probe
echo "App bundle: $APP_BUNDLE"
echo "== git status of the clone (tracked changes = stale committed output)"
git status --short | grep -v '^??' || echo "(no tracked change)"
echo "== API-02 ALL STEPS PASSED $(date)"
