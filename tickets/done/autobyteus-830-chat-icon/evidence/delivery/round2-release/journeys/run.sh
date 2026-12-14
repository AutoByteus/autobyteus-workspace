#!/bin/bash
# run.sh <mode>: one journey in a clean environment on scratch data only (released v1.5.16 server, web from tag v1.5.16).
set -u
S=/private/tmp/del830r2
B=$S/nodes
R=$B/s1516
mkdir -p "$R/home" "$R/tmp"
port=$(cat "$R/port" 2>/dev/null || echo 0)
env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" LANG=en_US.UTF-8 \
  COREPACK_HOME=/Users/normy/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright \
  MODEL_PORT="$port" CODE="$B/code" SERVER="$S/app/AutoByteus.app/Contents/Resources/server" WEB="$S/ab1516/autobyteus-web" ROOT="$R" SHOTS="$B/shots" \
  node "$B/journey.mjs" "$1"
