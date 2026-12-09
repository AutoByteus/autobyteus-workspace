#!/bin/bash
# autobyteus-752 API/E2E on one fresh --no-local clone of the reviewed commit (TESTING.md § Fresh-start build):
# - API-R02: the frozen install and the macOS ARM64 desktop job's build and verify steps (signing, notarization and the
#   signing-policy check need the runner's secrets: not tested);
# - API-R03: the application SDK workflow's `verify` job steps in order (rules 13/14), the runner's npm only;
# - API-R04: the in-repository applications' pack and validate, the new demo `applications/computer-desk` included.
# Usage: bash API-R02-R04-fresh-clone.sh <worktree> <work dir>   (stdout is the evidence log)
set -u
WT=$1
W=$2
COMMIT=$(git -C "$WT" rev-parse HEAD)
D=$W/clone
rm -rf "$W" && mkdir -p "$W"
echo "# autobyteus-752 fresh clone: API-R02, API-R03, API-R04"
echo "# commit: $COMMIT; Node $(node -v); pnpm $(pnpm -v); npm $(npm -v); date $(date -u +%FT%TZ)"; echo
git clone --no-local --quiet "$WT" "$D" && git -C "$D" checkout --quiet "$COMMIT" && echo "clone at $(git -C "$D" rev-parse --short HEAD)"
cd "$D" && echo "== pnpm install --frozen-lockfile" && pnpm install --frozen-lockfile 2>&1 | tail -3; echo "install exit ${PIPESTATUS[0]}"

echo; echo "######## API-R02 desktop build (macOS ARM64 job)"
cd "$D/autobyteus-web" && (ulimit -n 65536 2>/dev/null || ulimit -n 10240)
NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64 > "$W/build.log" 2>&1
B=$?; grep -E "\[typecheck\]|\[guard|Passed|error TS|ERR_|AUDIT" "$W/build.log" | tail -12; tail -4 "$W/build.log"; echo "build exit $B"
cd "$D" && echo "== Verify bundled Prisma ARM64 engine target" && (
  ENGINES_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 6 -type d -path '*/@prisma/engines' | head -n1)"; test -n "$ENGINES_DIR" && test -f "$ENGINES_DIR/schema-engine-darwin-arm64" &&
  CLIENT_DIR="$(find autobyteus-web/resources/server/node_modules -maxdepth 10 -type d -path '*/node_modules/.prisma/client' | head -n1)"; test -n "$CLIENT_DIR" && test -f "$CLIENT_DIR/libquery_engine-darwin-arm64.dylib.node" ); echo "prisma verify exit $?"
echo "== Verify packaged terminal runtime ARM64" && node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root autobyteus-web/resources/server --platform darwin --arch arm64 2>&1 | tail -1; echo "terminal verify (resources) exit ${PIPESTATUS[0]}"
APP_SERVER_ROOT="$(find autobyteus-web/electron-dist -path '*/AutoByteus.app/Contents/Resources/server' -type d -print -quit)"; node autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 2>&1 | tail -1; echo "terminal verify (app) exit ${PIPESTATUS[0]}"
APP_BUNDLE="${APP_SERVER_ROOT%/Contents/Resources/server}"; env -u ELECTRON_RUN_AS_NODE ELECTRON_RUN_AS_NODE=1 "$APP_BUNDLE/Contents/MacOS/AutoByteus" autobyteus-web/scripts/verify-packaged-terminal-runtime.mjs --server-root "$APP_SERVER_ROOT" --platform darwin --arch arm64 --spawn-probe 2>&1 | tail -1; echo "spawn probe exit ${PIPESTATUS[0]}"
echo "== This ticket's packaging: the packaged server has the application computers modules and the SDK contracts' computers"
for f in dist/application-computers/studio-application-computer-service.js dist/api/websocket/application-page-computer-desktop.js; do
  test -f "$APP_SERVER_ROOT/$f" && echo "present: $f" || echo "MISSING: $f"
done
grep -l "COMPUTERS_NEED_STUDIO" -r "$APP_SERVER_ROOT/node_modules/@autobyteus/application-sdk-contracts/dist" 2>/dev/null | head -1 | sed "s|$D/||" | sed 's/^/contracts with computers: /'
echo "app bundle: ${APP_BUNDLE#$D/}"

echo; echo "######## API-R03 application SDK workflow verify job (runner's npm)"
cd "$D"
echo "== python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py"; python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py 2>&1 | tail -3; echo "unittest exit ${PIPESTATUS[0]}"
for p in autobyteus-application-sdk-contracts autobyteus-application-frontend-sdk autobyteus-application-backend-sdk autobyteus-application-devkit; do
  pnpm -C $p build > "$W/build-$p.log" 2>&1; echo "build $p exit $?"
done
for p in autobyteus-application-sdk-contracts autobyteus-application-frontend-sdk autobyteus-application-backend-sdk autobyteus-application-devkit; do
  pnpm -C $p test > "$W/test-$p.log" 2>&1; R=$?; grep -E "^# (tests|pass|fail)|Tests |error TS" "$W/test-$p.log" | tail -4 | tr '\n' ' '; echo "test $p exit $R"
done
node --test scripts/application-sdk/application-sdk-release.test.mjs 2>&1 | grep -E "^# (tests|pass|fail)" | tr '\n' ' '; echo "release script test exit ${PIPESTATUS[0]}"
pnpm application-sdk:verify 2>&1 | tail -3; echo "application-sdk:verify exit ${PIPESTATUS[0]}"
pnpm application-sdk:verify-packed --keep "$W/tarballs" > "$W/verify-packed.log" 2>&1; R=$?; tail -5 "$W/verify-packed.log"; echo "verify-packed exit $R"
for tarball in "$W"/tarballs/*.tgz; do
  npm publish "${tarball}" --access public --dry-run > "$W/dry-run-$(basename "$tarball").log" 2>&1; echo "npm publish --dry-run $(basename "$tarball") exit $?"
done
tar -xzOf "$W"/tarballs/autobyteus-application-frontend-sdk-*.tgz package/package.json | node -e 'const p=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log("packed frontend sdk: version",p.version,"deps",JSON.stringify(p.dependencies),"exports",Object.keys(p.exports).join(","))'

echo; echo "######## API-R04 in-repository applications pack and validate"
pnpm -C autobyteus-server-ts build > "$W/server-build.log" 2>&1; echo "server build exit $?"
pnpm install --frozen-lockfile --offline 2>&1 | tail -1
for app in computer-desk brief-studio socratic-math-teacher; do
  pnpm -C applications/$app build > "$W/pack-$app.log" 2>&1; P=$?
  pnpm -C applications/$app validate > "$W/validate-$app.log" 2>&1; V=$?
  echo "$app: pack exit $P; validate exit $V; $(tail -1 "$W/validate-$app.log")"
done
pnpm -C applications/computer-desk typecheck > "$W/typecheck-computer-desk.log" 2>&1; echo "computer-desk typecheck exit $?"
echo "== done $(date -u +%FT%TZ)"
