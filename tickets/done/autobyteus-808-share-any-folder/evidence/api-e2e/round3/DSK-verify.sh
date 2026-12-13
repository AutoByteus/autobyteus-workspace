# DSK-verify.sh 2026-12-12 97c70c5a71 macOS arm64 workflow lines 194-201, 205-225 run from Z via bash
set -eu
ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"
test -n "$ENGINES_DIR"
echo "Prisma engines dir: $ENGINES_DIR"
test -f "$ENGINES_DIR/schema-engine-darwin-arm64"
CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"
test -n "$CLIENT_DIR"
echo "Prisma client dir: $CLIENT_DIR"
test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node"
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs \
  --server-root autobyteus-web/resources/server \
  --platform darwin \
  --arch arm64
APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path '*/AutoByteus.app/Contents/Resources/server' -type d -print -quit)"
test -n "$APP_SERVER_ROOT"
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs \
  --server-root "$APP_SERVER_ROOT" \
  --platform darwin \
  --arch arm64
if [ "$(node -p 'process.platform')" = "darwin" ] && [ "$(node -p 'process.arch')" = "arm64" ]; then
  APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}"
  ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" \
    autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs \
    --server-root "$APP_SERVER_ROOT" \
    --platform darwin \
    --arch arm64 \
    --spawn-probe
else
  echo "Skipping ARM64 Electron Node terminal spawn probe on host $(node -p 'process.platform + \"/\" + process.arch')"
fi
