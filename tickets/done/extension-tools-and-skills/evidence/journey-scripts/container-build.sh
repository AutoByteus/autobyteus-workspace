#!/bin/bash
# FRESH-01: the Linux x64 release job's install and build commands on a clean clone, in an Ubuntu 22.04 container.
set -u
export GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace  # the runner sets this
export GOPATH=/tmp/home/go GOCACHE=/tmp/home/gocache GOTOOLCHAIN=local
export HOME=/tmp/home PATH=/tmp/home/bin:/opt/node/bin:/opt/go/bin:$PATH COREPACK_HOME=/tmp/home/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0
mkdir -p /tmp/home/bin && printf '#!/bin/sh\nexec corepack pnpm "$@"\n' > /tmp/home/bin/pnpm && chmod +x /tmp/home/bin/pnpm
git config --global --add safe.directory '*'
step() { echo; echo "=== $(date '+%F %H:%M:%S') $*"; "$@"; local s=$?; echo "=== exit $s: $*"; [ $s -eq 0 ] || exit $s; }
cd /work
step git log --oneline -1
step git status --porcelain --ignored
step pnpm --version
step pnpm install --frozen-lockfile
step node scripts/desktop-package/prepare-build-trust.mjs build-only /tmp/home/trust
export AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE=/tmp/home/trust/desktop-public.pem AUTOBYTEUS_DESKTOP_TEST_KEY_FILE=/tmp/home/trust/desktop-test-private.pem
step node --test scripts/desktop-package/*.test.mjs
step bash -c "cd autobyteus-web/linux-install && go test ./..."
cd autobyteus-web
step env AUTOBYTEUS_BUILD_FLAVOR=personal pnpm build:electron:linux:x64
step ls -la electron-dist
cd /work
VERSION="$(node -p "require('./autobyteus-web/package.json').version")"
IMAGE="autobyteus-web/electron-dist/AutoByteus_personal_linux-x64-$VERSION.AppImage"
step node scripts/desktop-package/sign-release.mjs "$IMAGE" "$VERSION" x64 "$AUTOBYTEUS_DESKTOP_TEST_KEY_FILE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"
step node scripts/desktop-package/verify-release.mjs "$IMAGE" "$VERSION" x64 "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"
step node scripts/desktop-package/verify-layout.mjs "$IMAGE" "$AUTOBYTEUS_DESKTOP_PUBLIC_KEY_FILE"
step bash -c "file $IMAGE | grep -E 'x86-64|x86_64'"
step python3 scripts/validate_linux_updater_metadata.py --metadata autobyteus-web/electron-dist/latest-linux.yml --arch-token linux-x64 --image "$IMAGE"
step bash -c 'd=$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path "*/@prisma/engines" | head -n1); c=$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path "*/node_modules/.prisma/client" | head -n1); for f in $d/schema-engine-debian-openssl-1.1.x $d/libquery_engine-debian-openssl-1.1.x.so.node $d/schema-engine-debian-openssl-3.0.x $d/libquery_engine-debian-openssl-3.0.x.so.node $c/libquery_engine-debian-openssl-1.1.x.so.node $c/libquery_engine-debian-openssl-3.0.x.so.node; do test -f $f || { echo missing $f; exit 1; }; done; echo engines ok'
step bash -c 'r=$(find autobyteus-web/electron-dist/linux-unpacked -path "*/resources/server" -type d -print -quit); node autobyteus-web/scripts/verify-packaged-server-startup.mjs --server-root "$r" --runtime-executable autobyteus-web/electron-dist/linux-unpacked/autobyteus'
echo "=== FRESH-01 DONE"
