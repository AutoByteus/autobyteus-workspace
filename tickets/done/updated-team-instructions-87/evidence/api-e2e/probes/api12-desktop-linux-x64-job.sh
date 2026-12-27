#!/usr/bin/env bash
# API-12 (autobyteus-87): the "Build Linux x64" job of .github/workflows/release-desktop.yml on a fresh clone, its run steps
# in its order, each under env -i. Setup actions are given as the job gives them: node 22, pnpm 10.28.2 (corepack), Go 1.27.4.
# Usage: api12-desktop.sh <fresh-dir> <container|host>
# "container": inside a disposable ubuntu:22.04 runner (this host has no C toolchain for node-gyp);
# "host": the two steps that need Docker or the built Electron binary on the host.
set -uo pipefail
d="$1"; phase="$2"
# The runner's TMPDIR is /tmp: a Go unit binds a Unix socket under it, and a socket path may not pass 108 bytes.
tmp="$d/desktop-tmp"; [[ "$phase" == container* ]] && tmp=/tmp
[[ "$phase" == host ]] && { tmp=$(mktemp -d /tmp/abt87h-XXXXXX); trap 'case "$tmp" in /tmp/abt87h-??????) rm -rf -- "$tmp";; esac' EXIT; }
run() {
  echo; echo "### STEP: $1"; shift
  local extra=(); while IFS= read -r line; do [[ -n "$line" ]] && extra+=("$line"); done < "$d/desktop-github-env"
  env -i PATH="$d/bin:$d/go-root/go/bin:/home/ryan-ai/.nvm/versions/node/v22.23.2/bin:/usr/local/bin:/usr/bin:/bin" \
    HOME="$d/desktop-home" TMPDIR="$tmp" RUNNER_TEMP="$d/desktop-runner" GITHUB_ENV="$d/desktop-github-env" CI=true \
    GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace COREPACK_HOME="$d/corepack" COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    GOTOOLCHAIN=local LANG=C.UTF-8 "${extra[@]}" bash -c "set -euo pipefail; $*"
  local status=$?; echo "### EXIT $status"; [[ $status == 0 ]] || exit $status
}
cd "$d/desktop" || exit 1
if [[ "$phase" == container* ]]; then
  echo "commit $(git rev-parse HEAD) | tree changes: $(git status --porcelain | wc -l) | build output present: $(ls -d autobyteus-web/electron-dist autobyteus-web/.output autobyteus-server-ts/dist autobyteus-application-*/dist 2>/dev/null | wc -l)"
  if [[ "$phase" == container ]]; then
  run "versions" 'node --version; pnpm --version; go version'
  run "Resolve Release Metadata job checks" 'python3 scripts/check_repository_artifact_hygiene.py; python3 scripts/check_licensing.py'
  run "Install workspace dependencies" 'pnpm install --frozen-lockfile'
  run "Prepare desktop public trust or disposable build-only identity" 'node scripts/desktop-package/prepare-build-trust.mjs build-only "$RUNNER_TEMP/desktop-trust"'
  fi
  run "Check native and signed-record units" 'node --test scripts/desktop-package/*.test.mjs; cd autobyteus-web/linux-install; go test ./...'
  run "Build Electron Linux x64" 'cd autobyteus-web; AUTOBYTEUS_BUILD_FLAVOR=personal pnpm build:electron:linux:x64'
  run "Sign build-only final bytes with disposable trust" 'VERSION="$(node -p "require(\"./autobyteus-web/package.json\").version")"; IMAGE="autobyteus-web/electron-dist/AutoByteus_personal_linux-x64-$VERSION.AppImage"; node scripts/desktop-package/sign-release.mjs "$IMAGE" "$VERSION" x64 "$AUTOBYTEUS_DESKTOP_TEST_KEY_FILE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"; node scripts/desktop-package/verify-release.mjs "$IMAGE" "$VERSION" x64 "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"'
  run "Verify Linux x64 AppImage and updater metadata" 'APPIMAGE="$(find autobyteus-web/electron-dist -maxdepth 1 -type f -name "*linux-x64*.AppImage" -print -quit)"; test -n "$APPIMAGE"; node scripts/desktop-package/verify-layout.mjs "$APPIMAGE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"; file "$APPIMAGE"; file "$APPIMAGE" | grep -Eq "x86-64|x86_64"; test -f autobyteus-web/electron-dist/latest-linux.yml; python3 scripts/validate_linux_updater_metadata.py --metadata autobyteus-web/electron-dist/latest-linux.yml --arch-token linux-x64 --image "$APPIMAGE"'
  run "Verify Linux x64 Prisma engines" 'ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path "*/@prisma/engines" | head -n1)"; test -n "$ENGINES_DIR"; for f in schema-engine-debian-openssl-1.1.x libquery_engine-debian-openssl-1.1.x.so.node schema-engine-debian-openssl-3.0.x libquery_engine-debian-openssl-3.0.x.so.node; do test -f "$ENGINES_DIR/$f"; done; CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path "*/node_modules/.prisma/client" | head -n1)"; test -n "$CLIENT_DIR"; test -f "$CLIENT_DIR/libquery_engine-debian-openssl-1.1.x.so.node"; test -f "$CLIENT_DIR/libquery_engine-debian-openssl-3.0.x.so.node"; echo engines ok'
else
  run "Verify Linux x64 AppImage runs in a clean Ubuntu image" 'APPIMAGE="$(find autobyteus-web/electron-dist -maxdepth 1 -type f -name "*linux-x64*.AppImage" -print -quit)"; test -n "$APPIMAGE"; node scripts/desktop-package/verify-clean-image-runtime.mjs "$APPIMAGE"'
  run "Verify Linux x64 packaged server startup" 'APP_UNPACKED_DIR="autobyteus-web/electron-dist/linux-unpacked"; APP_SERVER_ROOT="$(find "$APP_UNPACKED_DIR" -path "*/resources/server" -type d -print -quit)"; test -n "$APP_SERVER_ROOT"; APP_EXECUTABLE="$APP_UNPACKED_DIR/autobyteus"; test -x "$APP_EXECUTABLE"; node autobyteus-web/scripts/verify-packaged-server-startup.mjs --server-root "$APP_SERVER_ROOT" --runtime-executable "$APP_EXECUTABLE"'
fi
echo "### DONE $phase"
