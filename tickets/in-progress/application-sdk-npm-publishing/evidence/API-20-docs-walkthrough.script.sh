#!/usr/bin/env bash
# API-20 (AC-010, REQ-010): the docs read literally from an empty folder (scoped local registry for @autobyteus; everything else public npm).
# Part A: devkit README Quickstart with pnpm (default toolchain 10.28.2 + the pnpm 11 install step), Part B: the CI recipe with npm and a real release download, Part C: Import into AutoByteus.
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
export HOME=$W/final/home
NODE_DIR=$W/final/studio-node; URL=http://127.0.0.1:18990; CRED=$(cat $NODE_DIR/credential.secret)
gql() { curl -s -m 20 -X POST -H 'content-type: application/json' -H "authorization: Bearer $CRED" -d "$1" $URL/graphql; }
pnpm() { command pnpm "$@"; }   # the corepack shim in /root/.autobyteus-e2e/bin; default version below
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WALK=$W/final/walk; rm -rf $WALK; mkdir -p $WALK/a $WALK/b; cd $WALK/a
echo "toolchain: node $(node -v), npm $(npm -v), pnpm $(pnpm --version); registry for @autobyteus: $(sed -n 's/.*registry=//p' $HOME/.npmrc); AUTOBYTEUS_INSTALLATION='${AUTOBYTEUS_INSTALLATION:-}' (unset)"
echo "empty folder: $(ls -A $WALK/a | wc -l) entries"

echo; echo "################ PART A: devkit README Quickstart (pnpm) ################"
echo "\$ pnpm dlx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name \"My App\""
pnpm dlx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name "My App" 2>&1 | tail -5; echo "exit ${PIPESTATUS[0]}"
cd my-app
echo "\$ pnpm install"; pnpm install 2>&1 | tail -8; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm build   # doc: pack, no AutoByteus installation needed"; pnpm build 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm validate   # doc: runs the engine check in your AutoByteus installation  (none given yet)"; pnpm validate 2>&1 | tail -4 | cut -c1-400; echo "exit ${PIPESTATUS[0]}"
export AUTOBYTEUS_INSTALLATION=$BETA7
echo "\$ AUTOBYTEUS_INSTALLATION=<extracted AppImage squashfs-root> pnpm validate"; pnpm validate 2>&1 | tail -4 | cut -c1-300; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm validate --target package   # doc: only the devkit's checks, none needed"; env -u AUTOBYTEUS_INSTALLATION pnpm validate --target package 2>&1 | tail -3 | cut -c1-300; echo "exit ${PIPESTATUS[0]}"

run_host() { # name, command
  local name=$1 cmd=$2 LOG=$WALK/a/$1.log; rm -f $LOG $LOG.pid
  setsid bash -c "echo \$\$ > $LOG.pid; exec $cmd > $LOG 2>&1" &
  wait_for $LOG "Standalone application ready|Unable to launch|Failed|ELIFECYCLE" 90; sleep 1
  grep -vE '^\{|Platform|App root|App data|Config file|Loading env|Registered|Successfully|Overwriting|Prisma|^=|^[A-Z ]+DIRECTORY|PUBLIC URL|injected|Environment var|Server public|Logging|Starting' $LOG | cut -c1-260 | head -8
  local u; u=$(grep -oE 'Standalone application ready: https?://[^ ]+' $LOG | grep -oE 'https?://[^ ]+' | head -1)
  local PID PG; PID=$(cat $LOG.pid); PG=$(ps -o pgid= -p $PID 2>/dev/null | tr -d ' ')
  if [ -z "$u" ]; then echo "-- no ready line: command alive=$([ -n "$PG" ] && echo yes || echo no); engines left: $(engine_count)"; return; fi
  echo "-- URL printed: $u"
  echo "-- GET / -> $(curl -s -m 10 -o $WALK/$name.html -w '%{http_code}' "$u/")  (body $(wc -c < $WALK/$name.html) bytes)"
  echo "-- headless browser DOM: $(/usr/bin/chromium --headless=new --no-sandbox --disable-gpu --virtual-time-budget=10000 --dump-dom "$u/" 2>/dev/null | grep -oE '<h1>[^<]*</h1>|"ok":[a-z]+' | tr '\n' ' ')"
  echo "-- Ctrl-C (SIGINT to the group)"; kill -INT -- -$PG; for _ in $(seq 1 200); do [ "$(ps -eo pgid= | grep -cE "^ *$PG\$")" = 0 ] && break; sleep 0.1; done
  echo "-- processes left in the group: $(ps -eo pgid= | grep -cE "^ *$PG\$"); engines left: $(engine_count); port refused: $(http $u/)"
}
echo; echo "\$ pnpm dev   # doc: standalone host in the installation's engine, prints the URL, opens the browser (this machine has no Chrome/Edge window to open)"
run_host dev-literal "pnpm dev"
echo; echo "\$ pnpm dev -- --no-open   # the option the message above names; the host and the rebuild loop are the same"
run_host dev "pnpm dev -- --no-open"
echo; echo "\$ pnpm start   # doc: runs the existing build in the installation's engine"
run_host start "pnpm start"
unset AUTOBYTEUS_INSTALLATION

echo; echo "################ PART A2: the same Quickstart lines with pnpm 10.28.2 ################"
cd $WALK && mkdir -p a2 && cd a2
corepack pnpm@10.28.2 dlx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name "My App" 2>&1 | tail -3; cd my-app
echo "\$ pnpm install   (pnpm $(corepack pnpm@10.28.2 --version))"; corepack pnpm@10.28.2 install 2>&1 | grep -v "^Progress\|^Packages\|^+" | sed '/^$/d' | tail -6 | cut -c1-250; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm build"; corepack pnpm@10.28.2 build 2>&1 | tail -2 | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
echo; echo "################ PART B: CI recipe (npm) ################"
cd $WALK/b
echo "\$ npx --package @autobyteus/application-devkit autobyteus-app create ci-app --id ci-app --name \"CI App\""
npx --yes --package @autobyteus/application-devkit autobyteus-app create ci-app --id ci-app --name "CI App" 2>&1 | grep -v "^npm notice" | tail -3
cd ci-app && npm install --no-audit --no-fund 2>&1 | tail -1
echo "\$ npm ci"; npm ci --no-audit --no-fund 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
echo "\$ npm run build"; npm run build 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
echo "\$ env HOME=/root gh release download v1.5.15-beta.7 --repo AutoByteus/autobyteus-workspace --pattern '*linux-arm64*.AppImage'   # the doc's line with the arm64 pattern for this arm64 machine"
env HOME=/root gh release download v1.5.15-beta.7 --repo AutoByteus/autobyteus-workspace --pattern '*linux-arm64*.AppImage' 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"; ls -1 *.AppImage
echo "\$ chmod +x ./*.AppImage && ./*.AppImage --appimage-extract"
chmod +x ./*.AppImage && ./*.AppImage --appimage-extract > /dev/null 2>&1; echo "exit $?; squashfs-root present: $([ -d squashfs-root ] && echo yes || echo no)"
echo "\$ npx autobyteus-app validate --package-root dist/importable-package --autobyteus squashfs-root"
npx autobyteus-app validate --package-root dist/importable-package --autobyteus squashfs-root 2>&1 | tail -4 | cut -c1-300; echo "exit ${PIPESTATUS[0]}"
echo "(doc: 'Skip the last three lines to check only the devkit's rules') \$ npx autobyteus-app validate --package-root dist/importable-package --target package"
npx autobyteus-app validate --package-root dist/importable-package --target package 2>&1 | tail -2 | cut -c1-300; echo "exit ${PIPESTATUS[0]}"
sha256sum ./*.AppImage | cut -c1-16; echo "release.json says: $(env HOME=/root gh release view v1.5.15-beta.7 --repo AutoByteus/autobyteus-workspace --json assets -q '.assets[]|select(.name|test("linux-arm64.*AppImage.release.json$"))|.name' 2>/dev/null | head -1)"

echo; echo "################ PART C: Import into AutoByteus (the same public GraphQL call the Settings → Application Packages → Import Package dialog makes), test-owned node ################"
PKG=$WALK/b/ci-app/dist/importable-package
echo "absolute path entered: $PKG"
gql "{\"query\":\"mutation(\$input: ImportApplicationPackageInput!){ importApplicationPackage(input:\$input){ packageId } }\",\"variables\":{\"input\":{\"sourceKind\":\"LOCAL_PATH\",\"source\":\"$PKG\"}}}" | cut -c1-300
echo "-- the node lists the package and the application:"
gql '{"query":"{ applicationPackages { packageId } listApplications { id localApplicationId packageId } }"}' | cut -c1-500
echo "-- importing the source project root instead (doc: never import it):"
gql "{\"query\":\"mutation(\$input: ImportApplicationPackageInput!){ importApplicationPackage(input:\$input){ packageId } }\",\"variables\":{\"input\":{\"sourceKind\":\"LOCAL_PATH\",\"source\":\"$WALK/b/ci-app\"}}}" | cut -c1-400
echo; echo "leftover: engines=$(engine_count) devkit=$(devkit_procs | wc -l)"
