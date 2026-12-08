#!/bin/bash
# API-R08 fresh-start desktop build (TESTING.md § Fresh-start build): a fresh --no-local clone, the frozen install, the
# macOS ARM64 desktop job's build and verify steps (signing, notarization and the signing-policy check need the runner's
# secrets: not tested), plus the packaging this ticket changed: docker/system-level.json in the staged and packaged server.
set -u
WT=/Users/normy/autobyteus_org/autobyteus-worktrees/computers-739
COMMIT=$(git -C $WT rev-parse HEAD)
D=/tmp/cmp739api/fresh/clone
rm -rf /tmp/cmp739api/fresh && mkdir -p /tmp/cmp739api/fresh
echo "# API-R08 fresh-start desktop build"; echo "# commit: $COMMIT (code e180c02607); Node $(node -v); date $(date -u +%FT%TZ)"; echo
git clone --no-local --quiet $WT $D && git -C $D checkout --quiet $COMMIT && echo "clone at $(git -C $D rev-parse --short HEAD)"
cd $D && echo "== pnpm install --frozen-lockfile" && pnpm install --frozen-lockfile 2>&1 | tail -3; echo "install exit ${PIPESTATUS[0]}"
cd $D/autobyteus-web && echo "== build:electron:mac -- --arm64" && (ulimit -n 65536 2>/dev/null || ulimit -n 10240)
NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64 > /tmp/cmp739api/fresh/build.log 2>&1
B=$?; grep -E "\[typecheck\]|\[guard|Passed|error TS|ERR_|AUDIT" /tmp/cmp739api/fresh/build.log | tail -12; tail -4 /tmp/cmp739api/fresh/build.log; echo "build exit $B"
cd $D && echo "== Verify bundled Prisma ARM64 engine target" && (
  ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"; test -n "$ENGINES_DIR" && test -f "$ENGINES_DIR/schema-engine-darwin-arm64" &&
  CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"; test -n "$CLIENT_DIR" && test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node" ); echo "prisma verify exit $?"
echo "== Verify packaged terminal runtime ARM64" && node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64 2>&1 | tail -1; echo "terminal verify (resources) exit ${PIPESTATUS[0]}"
APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path '*/AutoByteus.app/Contents/Resources/server' -type d -print -quit)"; node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 2>&1 | tail -1; echo "terminal verify (app) exit ${PIPESTATUS[0]}"
APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}"; env -u ELECTRON_RUN_AS_NODE ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 --spawn-probe 2>&1 | tail -1; echo "spawn probe exit ${PIPESTATUS[0]}"
echo "== This ticket's packaging: docker/system-level.json (server package.json files)"
for f in autobyteus-web/resources/server/docker/system-level.json "$APP_SERVER_ROOT/docker/system-level.json"; do
  if cmp -s "$f" autobyteus-server-ts/docker/system-level.json; then echo "present and equal to the source: ${f#$D/}"; else echo "MISSING or different: ${f#$D/}"; fi
done
echo "app bundle: $APP_BUNDLE"
