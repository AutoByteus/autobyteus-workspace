#!/bin/bash
# run.sh <label> <serverDir> <webDir> <mode>: one journey in a clean environment on scratch data only.
set -u
label=$1; server=$2; web=$3; mode=$4
B=/private/tmp/del830/nodes
R=$B/$label
mkdir -p "$R/home" "$R/tmp" "$B/shots"
port=$(cat "$R/port" 2>/dev/null || echo 0)
env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" LANG=en_US.UTF-8 \
  COREPACK_HOME=/Users/normy/.cache/node/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright \
  MODEL_PORT="$port" CODE="$B/code" SERVER="$server" WEB="$web" ROOT="$R" SHOTS="$B/shots" LABEL="$label" \
  ASSET_URL="${ASSET_URL:-}" ASSET_SHA="${ASSET_SHA:-}" ASSET_FILE="${ASSET_FILE:-}" \
  node "$B/journey.mjs" "$mode"
