#!/bin/bash
# API-04: fresh-start desktop build (TESTING.md "Fresh-start build", macOS ARM64), under env -i.
# $1 = a fresh `git clone --no-local` of the commit under test (no build output). Steps follow
# .github/workflows/release-desktop.yml's macOS ARM64 job: frozen install, build:electron:mac -- --arm64
# (unsigned: CSC_IDENTITY_AUTO_DISCOVERY=false), "Verify bundled Prisma ARM64 engine target",
# "Verify packaged terminal runtime ARM64". Signing, notarization and the signing-policy step need the runner.
C=${1:?fresh clone dir}
R=${R:?scratch folder}/desktop-home; mkdir -p "$R/home" "$R/tmp"
cd "$C" || exit 1
echo "[api-04] $(date) dir $C commit $(git rev-parse --short HEAD); dist dirs before install: $(find . -maxdepth 2 -name dist -type d -not -path './node_modules/*' | wc -l | tr -d ' ')"
E() { env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" GOMAXPROCS=2 RAYON_NUM_THREADS=2 UV_THREADPOOL_SIZE=2 COREPACK_HOME="$HOME/.cache/node/corepack" LANG=en_US.UTF-8 "$@"; }
step() { echo "[api-04] == $1"; shift; E bash -c "$*" || { echo "[api-04] FAILED: $*"; exit 1; }; }
step "Release metadata: artifact hygiene" 'python3 scripts/check_repository_artifact_hygiene.py'
step "Release metadata: licensing" 'python3 scripts/check_licensing.py'
step "Install workspace dependencies" 'pnpm install --frozen-lockfile'
step "Build Electron macOS ARM64 (unsigned)" 'ulimit -n 65536 || ulimit -n 10240 || true; cd autobyteus-web && NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false CI=true GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64'
step "Verify bundled Prisma ARM64 engine target" '
ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path "*/@prisma/engines" | head -n1)"
test -n "$ENGINES_DIR" && echo "Prisma engines dir: $ENGINES_DIR" && test -f "$ENGINES_DIR/schema-engine-darwin-arm64" &&
CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path "*/node_modules/.prisma/client" | head -n1)" &&
test -n "$CLIENT_DIR" && echo "Prisma client dir: $CLIENT_DIR" && test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node"'
step "Verify packaged terminal runtime ARM64" '
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64 &&
APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path "*/AutoByteus.app/Contents/Resources/server" -type d -print -quit)" &&
test -n "$APP_SERVER_ROOT" &&
node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 &&
APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}" &&
ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 --spawn-probe'
ls -la autobyteus-web/electron-dist/*.dmg 2>/dev/null | awk '{print "[api-04] artifact", $5, $NF}'
echo "[api-04] exit 0 $(date)"
