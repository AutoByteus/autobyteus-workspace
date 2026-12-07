#!/bin/bash
# F-01: release-desktop.yml "Build macOS ARM64" from a fresh clone after `pnpm install --frozen-lockfile` only (signing secrets absent).
set -e
cd /private/tmp/api749/fresh-desktop/autobyteus-web
echo "start $(date -u +%FT%TZ) commit $(git rev-parse HEAD) node $(node -v) pnpm $(pnpm -v)"
ulimit -n 65536 || ulimit -n 10240 || true
NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64
cd /private/tmp/api749/fresh-desktop
echo "== Verify bundled Prisma ARM64 engine target"
ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"
test -n "$ENGINES_DIR"; echo "Prisma engines dir: $ENGINES_DIR"; test -f "$ENGINES_DIR/schema-engine-darwin-arm64"
CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"
test -n "$CLIENT_DIR"; echo "Prisma client dir: $CLIENT_DIR"; test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node"
echo "== Verify packaged terminal runtime ARM64"
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64
APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path '*/AutoByteus.app/Contents/Resources/server' -type d -print -quit)"
test -n "$APP_SERVER_ROOT"
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64
APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}"
ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 --spawn-probe
echo "F-01 PASS $(date -u +%FT%TZ)"
