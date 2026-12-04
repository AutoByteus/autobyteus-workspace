#!/usr/bin/env bash
# API-13 (autobyteus-22): the release workflow's "Build Linux x64" job (.github/workflows/release-desktop.yml) from a fresh
# clone of the commit under test, its steps in its order, in a clean environment (env -i) whose HOME, TMPDIR and RUNNER_TEMP
# are new folders. Toolchain as the job's setup steps give it: node 22, pnpm 10.28.2 (corepack), Go 1.27.4 on PATH.
# Usage: API-13-fresh-start-linux.sh <fresh-clone> <scratch> <phase>
#   phase "container": install .. Prisma engines, inside the disposable ubuntu:22.04 runner container (the host has no C
#   toolchain for node-gyp); phase "host": the two steps that need Docker or the display-free Electron binary on the host.
set -uo pipefail
R="$1"; S="$2"; PHASE="$3"
mkdir -p "$S/fresh-home" "$S/fresh-tmp" "$S/fresh-runner-temp"; [[ "$3" == "container" && "${RESUME_AT_BUILD:-0}" != 1 ]] && : > "$S/fresh-github-env"
run() {  # one job step, in the clean environment plus what earlier steps wrote to GITHUB_ENV
  echo; echo "### STEP: $1"; shift
  local extra=(); while IFS= read -r line; do [[ -n "$line" ]] && extra+=("$line"); done < "$S/fresh-github-env"
  env -i PATH="$S/go/bin:/tmp/ab22-bin:$HOME_REAL/.nvm/versions/node/v22.23.2/bin:/usr/local/bin:/usr/bin:/bin" HOME="$S/fresh-home" \
    TMPDIR="$S/fresh-tmp" RUNNER_TEMP="$S/fresh-runner-temp" GITHUB_ENV="$S/fresh-github-env" CI=true GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 COREPACK_HOME="$HOME_REAL/.cache/node/corepack" CLEAN_IMAGE_CHECK="$CLEAN_IMAGE_CHECK_TEXT" "${extra[@]}" bash -c "$*"
  local status=$?; echo "### EXIT $status"; return $status
}
HOME_REAL=/home/ryan-ai
CLEAN_IMAGE_CHECK_TEXT="$(cat "$(dirname "$0")/clean-image-check.txt")"
cd "$R" || exit 1
if [[ "$PHASE" == "container" ]]; then
echo "commit $(git rev-parse HEAD) | clean tree: $(git status --porcelain | wc -l) changes | build output present: $(ls -d autobyteus-web/electron-dist autobyteus-web/.output autobyteus-server-ts/dist 2>/dev/null | wc -l)"
run "versions" 'node --version; pnpm --version; go version; command -v bsdtar || echo "bsdtar: not installed (job installs libarchive-tools)"' || exit 1
[[ "${RESUME_AT_BUILD:-0}" == 1 ]] || {
run "Install workspace dependencies" 'pnpm install --frozen-lockfile' || exit 1
run "Prepare build-only trust" 'node scripts/desktop-package/prepare-build-trust.mjs build-only "$RUNNER_TEMP/desktop-trust"' || exit 1
run "Check native and signed-record units" 'node --test scripts/desktop-package/*.test.mjs && cd autobyteus-web/linux-install && go test ./...' || exit 1
}
run "Build Electron Linux x64" 'cd autobyteus-web && AUTOBYTEUS_BUILD_FLAVOR=personal pnpm build:electron:linux:x64' || exit 1
run "Sign build-only final bytes" 'set -e; VERSION="$(node -p "require(\"./autobyteus-web/package.json\").version")"; IMAGE="autobyteus-web/electron-dist/AutoByteus_personal_linux-x64-$VERSION.AppImage"; node scripts/desktop-package/sign-release.mjs "$IMAGE" "$VERSION" x64 "$AUTOBYTEUS_DESKTOP_TEST_KEY_FILE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"; node scripts/desktop-package/verify-release.mjs "$IMAGE" "$VERSION" x64 "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"'
run "Verify AppImage and updater metadata" 'set -e; APPIMAGE="$(find autobyteus-web/electron-dist -maxdepth 1 -type f -name "*linux-x64*.AppImage" -print -quit)"; test -n "$APPIMAGE"; node scripts/desktop-package/verify-layout.mjs "$APPIMAGE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"; file "$APPIMAGE"; file "$APPIMAGE" | grep -Eq "x86-64|x86_64"; test -f autobyteus-web/electron-dist/latest-linux.yml; python3 scripts/validate_linux_updater_metadata.py --metadata autobyteus-web/electron-dist/latest-linux.yml --arch-token linux-x64 --image "$APPIMAGE"'
run "Verify Prisma engines" 'set -e; ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path "*/@prisma/engines" | head -n1)"; test -n "$ENGINES_DIR"; for f in schema-engine-debian-openssl-1.1.x libquery_engine-debian-openssl-1.1.x.so.node schema-engine-debian-openssl-3.0.x libquery_engine-debian-openssl-3.0.x.so.node; do test -f "$ENGINES_DIR/$f"; done; CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path "*/node_modules/.prisma/client" | head -n1)"; test -n "$CLIENT_DIR"; test -f "$CLIENT_DIR/libquery_engine-debian-openssl-1.1.x.so.node"; test -f "$CLIENT_DIR/libquery_engine-debian-openssl-3.0.x.so.node"; echo engines ok'
fi
if [[ "$PHASE" == "host" ]]; then
# The job's verify-clean-image-runtime.mjs step, with the same image, mount and check, under a test-owned container name
# (this run names every container ab22-api-*); --rm removes it.
run "Verify AppImage runs in a clean Ubuntu image (named ab22-api-clean-image)" 'set -e; APPIMAGE="$(find autobyteus-web/electron-dist -maxdepth 1 -type f -name "*linux-x64*.AppImage" -print -quit)"; test -n "$APPIMAGE"; docker run --rm --name ab22-api-clean-image --network none --mount "type=bind,source=$(realpath "$APPIMAGE"),target=/autobyteus.AppImage,readonly" ubuntu:24.04 sh -ec "$CLEAN_IMAGE_CHECK"; echo "Verified the AppImage runtime loads and extracts AppRun in a clean ubuntu:24.04 image without libz.so"' 
run "Verify packaged server startup" 'set -e; APP_UNPACKED_DIR="autobyteus-web/electron-dist/linux-unpacked"; APP_SERVER_ROOT="$(find "$APP_UNPACKED_DIR" -path "*/resources/server" -type d -print -quit)"; test -n "$APP_SERVER_ROOT"; APP_EXECUTABLE="$APP_UNPACKED_DIR/autobyteus"; test -x "$APP_EXECUTABLE"; node autobyteus-web/scripts/verify-packaged-server-startup.mjs --server-root "$APP_SERVER_ROOT" --runtime-executable "$APP_EXECUTABLE"'
fi
echo "### DONE $PHASE"
