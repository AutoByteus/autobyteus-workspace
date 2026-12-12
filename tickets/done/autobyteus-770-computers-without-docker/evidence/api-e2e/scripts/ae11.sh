#!/bin/bash
# AE-11 fresh-start build: a fresh clone of the commit under test, the release jobs' install alone, then their build
# commands in their order (release-desktop.yml macOS ARM64 job; release-application-sdk.yml verify job), unsigned.
set -euo pipefail
COMMIT=59ea856b4c
run_desktop() {
  local F=/private/tmp/ab770f
  git clone --quiet --no-local /private/tmp/ab770w "$F"
  cd "$F" && git checkout --quiet --detach "$COMMIT" && git log -1 --format='commit %H'
  echo "== pnpm install --frozen-lockfile"; pnpm install --frozen-lockfile
  echo "== build:electron:mac -- --arm64 (unsigned: CSC_IDENTITY_AUTO_DISCOVERY=false, no Apple secrets)"
  cd autobyteus-web
  ulimit -n 65536 || ulimit -n 10240 || true
  GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS="darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x" \
    CSC_IDENTITY_AUTO_DISCOVERY=false pnpm build:electron:mac -- --arm64
  cd "$F"
  echo "== Verify bundled Prisma ARM64 engine target"
  ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"
  test -n "$ENGINES_DIR"; test -f "$ENGINES_DIR/schema-engine-darwin-arm64"
  CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"
  test -n "$CLIENT_DIR"; test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node"; echo "prisma ok"
  echo "== Verify packaged terminal runtime ARM64"
  node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64
  APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path '*/AutoByteus.app/Contents/Resources/server' -type d -print -quit)"
  test -n "$APP_SERVER_ROOT"
  node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64
  APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}"
  ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs \
    --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 --spawn-probe
  echo "== Verify macOS signing policy ARM64: not run (needs the Apple signing identity; unsigned local build)"
  ls -la autobyteus-web/electron-dist | head -20
}
run_sdk() {
  local G=/private/tmp/ab770g
  git clone --quiet --no-local /private/tmp/ab770w "$G"
  cd "$G" && git checkout --quiet --detach "$COMMIT" && git log -1 --format='commit %H'
  echo "== SDK verify: python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py (runner's npm only; the publish job's npm is not installed here)"
  python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v
  echo "== pnpm install --frozen-lockfile"; pnpm install --frozen-lockfile
  echo "== Build the four packages"
  pnpm -C autobyteus-application-sdk-contracts build; pnpm -C autobyteus-application-frontend-sdk build
  pnpm -C autobyteus-application-backend-sdk build; pnpm -C autobyteus-application-devkit build
  echo "== Test the four packages"
  pnpm -C autobyteus-application-sdk-contracts test; pnpm -C autobyteus-application-frontend-sdk test
  pnpm -C autobyteus-application-backend-sdk test; pnpm -C autobyteus-application-devkit test
  node --test scripts/application-sdk/application-sdk-release.test.mjs
  echo "== Check the versions"; pnpm application-sdk:verify
  echo "== Pack, inspect and install the packed packages from an empty folder"; pnpm application-sdk:verify-packed --keep /private/tmp/ab770g-tarballs
}
case "${1:-}" in desktop) run_desktop ;; sdk) run_sdk ;; *) echo "usage: ae11.sh desktop|sdk"; exit 2 ;; esac
echo "AE-11 ${1} done"
