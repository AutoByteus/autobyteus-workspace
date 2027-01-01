#!/bin/bash
# TESTING.md "Fresh-start build", desktop macOS ARM64, on a fresh clone: the job's commands in the job's order
# (.github/workflows/release-desktop.yml). usage: fresh-start.sh <clone>
set -e
cd "$1"
python3 scripts/check_repository_artifact_hygiene.py
python3 scripts/check_licensing.py
pnpm install --frozen-lockfile

cd autobyteus-web
NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x \
  CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64
cd ..

echo "== Verify bundled Prisma ARM64 engine target"
ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"
test -n "$ENGINES_DIR"
test -f "$ENGINES_DIR/schema-engine-darwin-arm64"
CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"
test -n "$CLIENT_DIR"
test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node"
echo "bundled Prisma: ok"

echo "== Verify packaged terminal runtime ARM64"
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64
APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path '*/AutoByteus.app/Contents/Resources/server' -type d -print -quit)"
test -n "$APP_SERVER_ROOT"
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64
APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}"
ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs \
  --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 --spawn-probe
echo "packaged terminal runtime: ok"

echo "== autobyteus-1050: the stand-in commands are in the packaged server"
ls "$APP_SERVER_ROOT/dist/evaluation-instances/macos-commands"
for name in ps pgrep top; do
  cmp "$APP_SERVER_ROOT/dist/evaluation-instances/macos-commands/$name" "autobyteus-server-ts/src/evaluation-instances/macos-commands/$name"
done
echo "the packaged commands equal the sources"
echo "app: $APP_BUNDLE"
