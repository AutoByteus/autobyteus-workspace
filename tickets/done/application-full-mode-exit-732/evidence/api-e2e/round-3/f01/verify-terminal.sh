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

