set -euo pipefail
export PATH=/tmp/sm-bin:$PATH
export GOTOOLCHAIN=local
export PATH=$(go env GOMODCACHE 2>/dev/null || echo /root/go/pkg/mod)/golang.org/toolchain@v0.0.1-go1.27.4.linux-arm64/bin:$PATH
ROOT=/root/.autobyteus-e2e/ab45-api/job22
rm -rf $ROOT && mkdir -p $ROOT/runner-temp
git clone --no-local /home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing $ROOT/clone
cd $ROOT/clone && git checkout --quiet dad90d19e685c10e9ba532c7ddb20fb9a0bc1799 && git log --oneline -1
export RUNNER_TEMP=$ROOT/runner-temp GITHUB_ENV=$ROOT/github-env GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace
touch $GITHUB_ENV
mkdir -p /tmp/oc-libz && ln -sf /usr/lib/aarch64-linux-gnu/libz.so.1 /tmp/oc-libz/libz.so && export LD_LIBRARY_PATH=/tmp/oc-libz
echo '== SKIP (action, emulated): Checkout workspace + submodules'
echo '== SKIP (action, emulated): Setup pnpm'
echo '== SKIP (action, emulated): Setup Node'
echo '== SKIP (host package install): Install Linux build deps'
echo '== STEP: Install workspace dependencies'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone
pnpm install --frozen-lockfile
)
echo '== SKIP (action, emulated): Setup pinned native toolchain'
echo '== STEP: Prepare desktop public trust or disposable build-only identity'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone
export DESKTOP_RELEASE_PUBLIC_KEY=''
export DESKTOP_TRUST_MODE='build-only'
node scripts/desktop-package/prepare-build-trust.mjs "$DESKTOP_TRUST_MODE" "$RUNNER_TEMP/desktop-trust"
)
echo '== STEP: Check native and signed-record units'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone
node --test scripts/desktop-package/*.test.mjs
cd autobyteus-web/linux-install
go test ./...

) || { echo 'STEP FAILED (tolerated: root-limited (uid 0 refused)): Check native and signed-record units'; }
echo '== STEP: Build Electron Linux ARM64'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone/autobyteus-web
export AUTOBYTEUS_BUILD_FLAVOR='personal'
pnpm build:electron:linux:arm64
)
echo '== STEP: Sign build-only final bytes with disposable trust'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone
set -euo pipefail
VERSION="$(node -p "require('./autobyteus-web/package.json').version")"
IMAGE="autobyteus-web/electron-dist/AutoByteus_personal_linux-arm64-$VERSION.AppImage"
node scripts/desktop-package/sign-release.mjs "$IMAGE" "$VERSION" arm64 "$AUTOBYTEUS_DESKTOP_TEST_KEY_FILE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"
node scripts/desktop-package/verify-release.mjs "$IMAGE" "$VERSION" arm64 "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"

)
echo '== STEP: Verify Linux ARM64 AppImage and updater metadata'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone
APPIMAGE="$(find autobyteus-web/electron-dist -maxdepth 1 -type f -name '*linux-arm64*.AppImage' -print -quit)"
test -n "$APPIMAGE"
node scripts/desktop-package/verify-layout.mjs "$APPIMAGE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"
file "$APPIMAGE"
file "$APPIMAGE" | grep -Eq 'ARM aarch64|aarch64|ARM64'
test -f autobyteus-web/electron-dist/latest-linux-arm64.yml
python3 scripts/validate_linux_updater_metadata.py \
  --metadata autobyteus-web/electron-dist/latest-linux-arm64.yml \
  --arch-token linux-arm64 \
  --image "$APPIMAGE"

)
echo '== STEP: Verify Linux ARM64 AppImage runs in a clean Ubuntu image'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone
APPIMAGE="$(find autobyteus-web/electron-dist -maxdepth 1 -type f -name '*linux-arm64*.AppImage' -print -quit)"
test -n "$APPIMAGE"
node scripts/desktop-package/verify-clean-image-runtime.mjs "$APPIMAGE"

) || { echo 'STEP FAILED (tolerated: needs docker (not installed here)): Verify Linux ARM64 AppImage runs in a clean Ubuntu image'; }
echo '== STEP: Verify Linux ARM64 Prisma engines'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone
ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"
test -n "$ENGINES_DIR"
echo "Prisma engines dir: $ENGINES_DIR"
test -f "$ENGINES_DIR/schema-engine-linux-arm64-openssl-3.0.x"
test -f "$ENGINES_DIR/libquery_engine-linux-arm64-openssl-3.0.x.so.node"
CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"
test -n "$CLIENT_DIR"
echo "Prisma client dir: $CLIENT_DIR"
test -f "$CLIENT_DIR/libquery_engine-linux-arm64-openssl-3.0.x.so.node"

)
echo '== STEP: Verify Linux ARM64 packaged server startup'
( set -a; [ -s "$GITHUB_ENV" ] && . "$GITHUB_ENV"; set +a; cd $ROOT/clone
APP_UNPACKED_DIR="autobyteus-web/electron-dist/linux-arm64-unpacked"
APP_SERVER_ROOT="$(find "$APP_UNPACKED_DIR" -path '*/resources/server' -type d -print -quit)"
test -n "$APP_SERVER_ROOT"
APP_EXECUTABLE="$(node -e "const fs=require('fs'); const path=require('path'); const dir=process.argv[1]; const entry=fs.readdirSync(dir).find((name)=>name.toLowerCase()==='autobyteus' && fs.statSync(path.join(dir,name)).isFile() && (fs.statSync(path.join(dir,name)).mode & 0o111)); if (!entry) process.exit(1); console.log(path.join(dir, entry));" "$APP_UNPACKED_DIR")"
test -x "$APP_EXECUTABLE"
echo "Using Linux ARM64 runtime executable: $APP_EXECUTABLE"
node autobyteus-web/scripts/verify-packaged-server-startup.mjs \
  --server-root "$APP_SERVER_ROOT" \
  --runtime-executable "$APP_EXECUTABLE"

)
echo '== SKIP (action, emulated): Upload Linux ARM64 artifacts'
echo FRESH_START_JOB_DONE
