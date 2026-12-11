#!/bin/bash
# API-02 Fresh-start build proof: frozen install, then release-desktop.yml macOS ARM64 build and verify steps.
set -eo pipefail
cd /private/tmp/a779/repo
echo "== commit $(git rev-parse HEAD)"; echo "== node $(node -v) pnpm $(pnpm -v)"; date
echo "== built outputs before install:"; ls -d autobyteus-server-ts/dist autobyteus-ts/dist autobyteus-web/electron-dist autobyteus-web/.nuxt 2>&1 || true
pnpm install --frozen-lockfile
echo "== install done"; date
cd autobyteus-web
ulimit -n 65536 || ulimit -n 10240 || true
NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64
echo "== build done"; date
cd ..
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
echo "== marker in package:"; cat "$APP_BUNDLE/Contents/Resources/isolated-launch.json"
echo "== FRESH-START BUILD PASS"; date
