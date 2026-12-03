#!/usr/bin/env bash
# API-20 round 2 (AC-010, REQ-010): the docs as merged (IR-003), read literally from an empty folder, scoped registry for @autobyteus (publication time: just now).
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
export HOME=$W/final/home COREPACK_HOME=$W/final/corepack-fresh COREPACK_ENABLE_DOWNLOAD_PROMPT=0 COREPACK_ENABLE_AUTO_PIN=0
WALK=$W/final/walk2; rm -rf $WALK; mkdir -p $WALK/a $WALK/a2 $WALK/b; cd $WALK/a
echo "toolchain: node $(node -v), npm $(npm -v), pnpm $(pnpm --version) (the default a new corepack picks; COREPACK_HOME is empty at the start); registry for @autobyteus: $(sed -n 's/.*registry=//p' $HOME/.npmrc); AUTOBYTEUS_INSTALLATION='${AUTOBYTEUS_INSTALLATION:-}' (unset); DISPLAY='${DISPLAY:-}'; empty folder: $(ls -A $WALK/a | wc -l) entries"

run_host() { # name, command  (the command runs in the current directory)
  local name=$1 cmd=$2 LOG=$PWD/$1.log; rm -f $LOG $LOG.pid
  setsid bash -c "echo \$\$ > $LOG.pid; exec $cmd > $LOG 2>&1" &
  wait_for $LOG "Standalone application ready|Unable to launch|Failed|ELIFECYCLE" 90; sleep 1
  grep -E "Using AutoByteus|Standalone application ready|Unable to launch|ELIFECYCLE|Application " $LOG | cut -c1-300 | head -6
  local u; u=$(grep -oE 'Standalone application ready: https?://[^ ]+' $LOG | grep -oE 'https?://[^ ]+' | head -1)
  local PID PG; PID=$(cat $LOG.pid); PG=$(ps -o pgid= -p $PID 2>/dev/null | tr -d ' ')
  if [ -z "$PG" ]; then echo "-- the command has already ended (log: $LOG)"; echo "-- engine processes left: $(engine_count)"; return; fi
  echo "-- URL printed: ${u:-none}; command still running: yes"
  if [ -n "$u" ]; then
    echo "-- GET / -> $(curl -s -m 10 -o $WALK/$name.html -w '%{http_code}' "$u/")"
    echo "-- headless browser DOM: $(/usr/bin/chromium --headless=new --no-sandbox --disable-gpu --virtual-time-budget=10000 --dump-dom "$u/" 2>/dev/null | grep -oE '<h1>[^<]*</h1>|"ok":[a-z]+' | tr '\n' ' ')"
    echo "-- browser processes started by this devkit (descendants of the command, any process group): $(ps -eo pid=,ppid=,args= | awk -v root=$PID '{pp[$1]=$2; a[$1]=$0} END{for(p in pp){q=p; while(q in pp){if(q==root){print a[p]; break}; q=pp[q]}}}' | grep -c 'chromium.*--remote-debugging-pipe')"
  fi
  echo "-- Ctrl-C (SIGINT to the group)"; kill -INT -- -$PG; for _ in $(seq 1 200); do [ "$(ps -eo pgid= | grep -cE "^ *$PG\$")" = 0 ] && break; sleep 0.1; done
  echo "-- processes left in the group: $(ps -eo pgid= | grep -cE "^ *$PG\$"); engines left: $(engine_count); port refused: $(http ${u:-http://127.0.0.1:9}/)"
}

echo; echo "################ PART A: devkit README Quickstart (pnpm, the default corepack pnpm) ################"
echo "\$ pnpm dlx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name \"My App\""
pnpm dlx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name "My App" 2>&1 | tail -4; echo "exit ${PIPESTATUS[0]}"
cd my-app
echo "starter files: $(ls -A | tr '\n' ' ')"
echo "\$ pnpm install"; pnpm install 2>&1 | tail -6; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm build   # doc: pack, no AutoByteus installation needed"; pnpm build 2>&1 | tail -3; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm validate   # doc: runs the engine check in your AutoByteus installation  (none given yet)"; pnpm validate 2>&1 | tail -3 | cut -c1-260; echo "exit ${PIPESTATUS[0]}"
export AUTOBYTEUS_INSTALLATION=$BETA7
echo "\$ AUTOBYTEUS_INSTALLATION=<extracted AppImage squashfs-root> pnpm validate"; pnpm validate 2>&1 | tail -3 | cut -c1-260; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm validate --target package"; env -u AUTOBYTEUS_INSTALLATION pnpm validate --target package 2>&1 | tail -2 | cut -c1-260; echo "exit ${PIPESTATUS[0]}"
echo; echo "\$ pnpm dev   # doc: on a machine without Chrome or Edge 'a literal pnpm dev there starts the host and then exits with code 1'"
run_host dev-literal "pnpm dev"; echo "-- exit code recorded by the shell wrapper: see the [ELIFECYCLE] line above"
echo; echo "\$ pnpm dev --no-open   # doc: 'it starts the same host, prints the URL and keeps running until Ctrl-C'"
run_host dev-no-open "pnpm dev --no-open"
echo; echo "\$ AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE=<a Chromium run headless> pnpm dev   # doc: 'Set AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE to use a Chrome or Edge in a non-standard place'"
AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE=$W/scripts/chromium-headless-wrapper.sh run_host dev-controlled "pnpm dev"
echo; echo "\$ pnpm start   # doc: runs the existing build in the installation's engine"
run_host start "pnpm start"
unset AUTOBYTEUS_INSTALLATION

echo; echo "################ PART A2: the same lines with pnpm 10.28.2 ################"
cd $WALK/a2
corepack pnpm@10.28.2 dlx --package @autobyteus/application-devkit autobyteus-app create my-app --id my-app --name "My App" 2>&1 | tail -2; cd my-app
echo "\$ pnpm install   (pnpm $(corepack pnpm@10.28.2 --version))"; corepack pnpm@10.28.2 install 2>&1 | grep -v "^Progress\|^Packages\|^+" | sed '/^$/d' | tail -5 | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm build"; corepack pnpm@10.28.2 build 2>&1 | tail -2 | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
export AUTOBYTEUS_INSTALLATION=$BETA7
echo "\$ pnpm validate (installation via the variable)"; corepack pnpm@10.28.2 validate 2>&1 | tail -2 | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
echo "\$ pnpm dev --no-open   (pnpm 10.28.2: does the option reach the script?)"
run_host dev-no-open-p10 "corepack pnpm@10.28.2 dev --no-open"
unset AUTOBYTEUS_INSTALLATION

echo; echo "################ PART B: CI recipe (npm) ################"
cd $WALK/b
npx --yes --package @autobyteus/application-devkit autobyteus-app create ci-app --id ci-app --name "CI App" 2>&1 | grep -v "^npm notice" | tail -2
cd ci-app && npm install --no-audit --no-fund 2>&1 | tail -1
echo "\$ npm ci"; npm ci --no-audit --no-fund 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
echo "\$ npm run build"; npm run build 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
echo "\$ gh release download v1.5.15-beta.7 --repo AutoByteus/autobyteus-workspace --pattern '*linux-arm64*.AppImage'   # the doc's line with the arm64 pattern; without a token: (HOME is the registry home)"
gh release download v1.5.15-beta.7 --repo AutoByteus/autobyteus-workspace --pattern '*linux-arm64*.AppImage' 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"
echo "\$ same line with the machine's own gh login (the stand-in for the workflow token): env HOME=/root gh release download …"
env HOME=/root gh release download v1.5.15-beta.7 --repo AutoByteus/autobyteus-workspace --pattern '*linux-arm64*.AppImage' 2>&1 | tail -2; echo "exit ${PIPESTATUS[0]}"; ls -1 *.AppImage
echo "\$ chmod +x ./*.AppImage && ./*.AppImage --appimage-extract"; chmod +x ./*.AppImage && ./*.AppImage --appimage-extract > /dev/null 2>&1; echo "exit $?; squashfs-root present: $([ -d squashfs-root ] && echo yes || echo no)"
echo "\$ npx autobyteus-app validate --package-root dist/importable-package --autobyteus squashfs-root"
npx autobyteus-app validate --package-root dist/importable-package --autobyteus squashfs-root 2>&1 | tail -3 | cut -c1-260; echo "exit ${PIPESTATUS[0]}"
echo "sha256 of the downloaded AppImage: $(sha256sum ./*.AppImage | cut -c1-64) (release.json: 27072464bcf54ab896d32adcaf247e2a102b4eb35df3a0a7f8af004252642118)"
echo; echo "leftover: engines=$(engine_count) devkit=$(devkit_procs | wc -l) chromium=$(ps -eo args | grep -c '[r]emote-debugging-pipe')"
