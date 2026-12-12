#!/bin/bash
# API-42 continuation: the Linux ARM64 desktop job's steps after "Check native and signed-record units", in the job's order,
# in the same fresh clone. The runner passes the trust step's key-file paths to later steps through $GITHUB_ENV; this script sets them.
set -u
CLONE=/tmp/api83-fresh/clone
export HOME=/tmp/api83-fresh/home
export CI=true
export GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace
# emulate actions/setup-go (go-version 1.27.4): the toolchain the go-units step downloaded into this HOME
export PATH=/tmp/api83-fresh/home/go/pkg/mod/golang.org/toolchain@v0.0.1-go1.27.4.linux-arm64/bin:/tmp/api83-bin:/usr/local/bin:/usr/bin:/bin
export GOTOOLCHAIN=local
unset NODE_ENV
export AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE=/tmp/api83-fresh/desktop-trust/desktop-public.pem
export AUTOBYTEUS_DESKTOP_TEST_KEY_FILE=/tmp/api83-fresh/desktop-trust/desktop-test-private.pem
step() { local name="$1"; shift; echo "=== STEP $name :: $*"; date -u +%T; "$@"; local rc=$?; echo "=== STEP $name exit=$rc"; date -u +%T; return 0; }
cd "$CLONE/autobyteus-web" && AUTOBYTEUS_BUILD_FLAVOR=personal step build-electron-linux-arm64 pnpm build:electron:linux:arm64
cd "$CLONE"
VERSION="$(node -p "require('./autobyteus-web/package.json').version")"
IMAGE="autobyteus-web/electron-dist/AutoByteus_personal_linux-arm64-$VERSION.AppImage"
echo "VERSION=$VERSION IMAGE=$IMAGE"; ls -la autobyteus-web/electron-dist 2>&1 | head -20
step sign-build-only node scripts/desktop-package/sign-release.mjs "$IMAGE" "$VERSION" arm64 "$AUTOBYTEUS_DESKTOP_TEST_KEY_FILE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"
step verify-release node scripts/desktop-package/verify-release.mjs "$IMAGE" "$VERSION" arm64 "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"
APPIMAGE="$(find autobyteus-web/electron-dist -maxdepth 1 -type f -name '*linux-arm64*.AppImage' -print -quit)"
echo "APPIMAGE=$APPIMAGE"
step verify-layout node scripts/desktop-package/verify-layout.mjs "$APPIMAGE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"
step file-arch sh -c "file '$APPIMAGE'; file '$APPIMAGE' | grep -Eq 'ARM aarch64|aarch64|ARM64'"
step updater-metadata sh -c "test -f autobyteus-web/electron-dist/latest-linux-arm64.yml && python3 scripts/validate_linux_updater_metadata.py --metadata autobyteus-web/electron-dist/latest-linux-arm64.yml --arch-token linux-arm64 --image '$APPIMAGE'"
step prisma-engines sh -c '
ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path "*/@prisma/engines" | head -n1)"
test -n "$ENGINES_DIR" && echo "Prisma engines dir: $ENGINES_DIR"
test -f "$ENGINES_DIR/schema-engine-linux-arm64-openssl-3.0.x"
test -f "$ENGINES_DIR/libquery_engine-linux-arm64-openssl-3.0.x.so.node"
CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path "*/node_modules/.prisma/client" | head -n1)"
test -n "$CLIENT_DIR" && echo "Prisma client dir: $CLIENT_DIR"
test -f "$CLIENT_DIR/libquery_engine-linux-arm64-openssl-3.0.x.so.node"'
step packaged-server-startup sh -c '
APP_UNPACKED_DIR="autobyteus-web/electron-dist/linux-arm64-unpacked"
APP_SERVER_ROOT="$(find "$APP_UNPACKED_DIR" -path "*/resources/server" -type d -print -quit)"
test -n "$APP_SERVER_ROOT"
APP_EXECUTABLE="$APP_UNPACKED_DIR/autobyteus"
test -x "$APP_EXECUTABLE" && echo "Using Linux ARM64 runtime executable: $APP_EXECUTABLE"
node autobyteus-web/scripts/verify-packaged-server-startup.mjs --server-root "$APP_SERVER_ROOT" --runtime-executable "$APP_EXECUTABLE"'
echo "=== ALL STEPS DONE"
