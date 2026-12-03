#!/usr/bin/env bash
# API-20e (AC-010; docs: "pnpm dev starts the host, opens a controlled Chrome or Edge window and keeps running until Ctrl-C"):
# the literal `pnpm dev` with a real, headed Chromium window on a virtual display that this run starts (Xvnc :87, loopback only, stopped at the end).
# The display :99 on this machine belongs to another agent and is not used.
set -uo pipefail
source /root/.autobyteus-e2e/ab45-api/scripts/lib.sh
export HOME=$W/final/home COREPACK_HOME=$W/final/corepack-fresh COREPACK_ENABLE_DOWNLOAD_PROMPT=0 AUTOBYTEUS_INSTALLATION=$BETA7
export AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE=/usr/bin/chromium   # the docs' variable, naming the machine's own Chromium (not a wrapper, not headless)
D=:87; export DISPLAY=$D
OUT=$W/api20e-artifacts; rm -rf $OUT; mkdir -p $OUT
echo "== start my own virtual display $D (Xvnc, loopback only)"
Xvnc $D -geometry 1280x800 -depth 24 -rfbport 5987 -interface 127.0.0.1 -SecurityTypes None >$OUT/xvnc.log 2>&1 &
XPID=$!; echo $XPID > $OUT/xvnc.pid
for _ in $(seq 1 50); do xdpyinfo -display $D >/dev/null 2>&1 && break; sleep 0.2; done
echo "display up: $(xdpyinfo -display $D >/dev/null 2>&1 && echo yes || echo NO); windows before: $(xwininfo -display $D -root -children 2>/dev/null | grep -c '0x')"
cd $W/final/walk2/a/my-app
LOG=$PWD/dev-headed.log; rm -f $LOG $LOG.pid
echo "== the literal 'pnpm dev' (DISPLAY=$D, AUTOBYTEUS_DEVELOPMENT_BROWSER_EXECUTABLE=/usr/bin/chromium, no --no-open)"
setsid bash -c "echo \$\$ > $LOG.pid; exec pnpm dev > $LOG 2>&1" &
wait_for $LOG "Standalone application ready|Unable to launch|ELIFECYCLE" 90; sleep 6
PID=$(cat $LOG.pid); PG=$(ps -o pgid= -p $PID | tr -d ' ')
grep -E "Standalone application ready|Unable|controlled|Opened" $LOG | cut -c1-220
echo "-- windows on $D now:"
xwininfo -display $D -root -tree 2>/dev/null | grep -E '"' | cut -c1-200
echo "-- window titles (xdotool):"; for w in $(xdotool search --onlyvisible --name '.' 2>/dev/null); do echo "  $w: $(xdotool getwindowname $w 2>/dev/null)  geometry: $(xdotool getwindowgeometry $w 2>/dev/null | tr '\n' ' ')"; done
scrot -o $OUT/api20e-headed-window.png 2>&1 | head -2; ls -la $OUT/api20e-headed-window.png | awk '{print "screenshot bytes: "$5}'
echo "-- served page (curl) while it runs:"; URL=$(grep -oE 'http://127\.0\.0\.1:[0-9]+' $LOG | head -1); echo "url: $URL"; echo "GET / -> $(http $URL/)"
descendants() { ps -eo pid=,ppid=,args= | awk -v root=$1 '{pp[$1]=$2; a[$1]=$0} END{for(p in pp){q=p; while(q in pp){if(q==root){print p; break}; q=pp[q]}}}' | sort -n; }
all=$(descendants $PID); br=$(for p in $all; do ps -o pid=,args= -p $p 2>/dev/null | grep -E 'chromium' | awk '{print $1}'; done)
echo "chromium processes under the devkit: $(echo $br | wc -w); headless flag among their arguments: $(for p in $br; do ps -o args= -p $p; done | grep -c -- '--headless')"
echo "-- Ctrl-C (SIGINT to the command's group)"; t0=$SECONDS; kill -INT -- -$PG
for _ in $(seq 1 200); do [ "$(ps -eo pgid= | grep -cE "^ *$PG\$")" = 0 ] && break; sleep 0.1; done
echo "group processes left: $(ps -eo pgid= | grep -cE "^ *$PG\$"); engines left: $(engine_count); port refused: $([ "$(http $URL/)" = 000 ] && echo yes || echo NO)"
for _ in $(seq 1 100); do l=""; for p in $br; do kill -0 $p 2>/dev/null && l="$l $p"; done; [ -z "$l" ] && break; sleep 0.1; done
echo "recorded chromium pids alive after up to 10 s:${l:- none} (waited $((SECONDS - t0)) s in total); windows left on $D: $(xwininfo -display $D -root -tree 2>/dev/null | grep -cE '"')"
for p in $l; do kill -9 $p 2>/dev/null; done
echo "== stop my display (pid $XPID)"; kill $XPID 2>/dev/null; sleep 1; kill -0 $XPID 2>/dev/null && echo "Xvnc still running" || echo "Xvnc stopped"
ls /tmp/.X11-unix 2>/dev/null | tr '\n' ' '; echo
