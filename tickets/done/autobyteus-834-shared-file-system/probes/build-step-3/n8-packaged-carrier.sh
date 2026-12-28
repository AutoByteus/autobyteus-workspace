#!/bin/sh
# N-8: the two-node channel test with both nodes run from the packaged desktop app, and a record of which program each
# node and carrier is. The app is an unsigned local build (pnpm prepare-server, generate:electron, build.js --mac).
# Usage: n8-packaged-carrier.sh <worktree> <AutoByteus.app> <log>
set -u
WORKTREE=$1; APP=$2; LOG=$3
BINARY="$APP/Contents/MacOS/AutoByteus"
SERVER="$APP/Contents/Resources/server"
TESTHOME=$(cd "$(mktemp -d)" && pwd -P)
: > "$LOG"
: > "$LOG.test"
echo "binary: $BINARY" >> "$LOG"
echo "server: $SERVER" >> "$LOG"
env -i PATH="$PATH" ELECTRON_RUN_AS_NODE=1 "$BINARY" -p "'node ' + process.version + ', electron ' + process.versions.electron + ', openssl ' + process.versions.openssl" >> "$LOG" 2>&1
ls "$SERVER/dist/remote-collaboration/channel/carrier-process/carrier-process.js" >> "$LOG" 2>&1
# The processes while the test runs, once a second, without their arguments beyond the program and the script.
: > "$LOG.processes"
( while :; do
    ps -A -o command= | grep -v grep | grep -F "$WORKTREE" | grep -E "carrier-process\.js|dist/app\.js" | awk '{ print $1, $2 }' >> "$LOG.processes"
    sleep 1
  done ) &
WATCHER=$!
# Also when the script is interrupted: the loop must not outlive it.
trap 'kill $WATCHER 2>/dev/null' EXIT
trap 'exit 130' INT TERM HUP
env -i PATH="$PATH" HOME="$TESTHOME" TMPDIR="$TMPDIR" AUTOBYTEUS_E2E_NODE_BINARY="$BINARY" AUTOBYTEUS_E2E_SERVER_ROOT="$SERVER" \
  pnpm -C "$WORKTREE/autobyteus-server-ts" exec vitest run tests/e2e/remote-collaboration/extension-channel-two-server.e2e.test.ts \
  --no-watch --reporter=verbose >> "$LOG.test" 2>&1
STATUS=$?
kill $WATCHER 2>/dev/null; wait $WATCHER 2>/dev/null
echo "test exit: $STATUS" >> "$LOG"
grep -E "✓|×|EC-0[25]:|Test Files |Tests  |Duration" "$LOG.test" | sed "s/$(printf '\033')\[[0-9;]*m//g" >> "$LOG"
echo "programs that ran app.js or carrier-process.js during the test (program, script):" >> "$LOG"
sort -u "$LOG.processes" >> "$LOG"
echo "carrier processes left after the test: $(ps -A -o command= | grep -v grep | grep -F "$WORKTREE" | grep -cE 'carrier-process\.js')" >> "$LOG"
