#!/bin/bash
# Lead Radar's gated real-node suites against this ticket's AutoByteus build (autobyteus-789 API/E2E).
# Usage: lead-radar-suites.sh build            -> npm run build && npm run package:release (Lead Radar 1.2.0 release file)
#        lead-radar-suites.sh <test file> [vitest -t filter]
# API-09 (upgrade-from-1.1.0) also gets the base node (a8d348cd22, scripts/api-09-base-build.sh) and the published
# lead-radar-1.1.0.tar.gz (sha256 743d710e…, the v1.1.0 release asset). RELEASE_FILE=<file> passes the 1.2.0 file to
# install (API-09 uses the same dist/importable-package packed with COPYFILE_DISABLE=1: the macOS-packed one holds
# AppleDouble entries the node refuses, logs/API-09-release-file-appledouble.log).
# Every run starts under env -i with an allowlist: a throwaway HOME and TMPDIR, no provider key, no ~/.autobyteus data.
set -euo pipefail
LR=${LR_COPY:-/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e}
AB=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
RUN=/private/tmp/api789/lr
mkdir -p "$RUN/home" "$RUN/tmp"
BASE=(env -i PATH="$PATH" HOME="$RUN/home" TMPDIR="$RUN/tmp" LANG=en_US.UTF-8)
cd "$LR"
if [ "$1" = build ]; then
  "${BASE[@]}" npm run build
  "${BASE[@]}" npm run package:release
  exit 0
fi
FILE="$1"; shift
"${BASE[@]}" RUN_LEAD_RADAR_E2E=1 \
  AUTOBYTEUS_SERVER_DIR="$AB/autobyteus-server-ts" \
  AUTOBYTEUS_WEB_DIR="$AB/autobyteus-web" \
  LEAD_RADAR_E2E_CODEX_AUTH=/Users/normy/.codex/auth.json \
  PLAYWRIGHT_BROWSERS_PATH=/Users/normy/Library/Caches/ms-playwright \
  LEAD_RADAR_E2E_SHOTS="${SHOTS:-}" LEAD_RADAR_E2E_KEEP="${KEEP:-}" \
  AUTOBYTEUS_BASE_SERVER_DIR=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e-base/autobyteus-server-ts \
  LEAD_RADAR_110_RELEASE_FILE=/private/tmp/api789/lr110-download/lead-radar-1.1.0.tar.gz \
  ${RELEASE_FILE:+LEAD_RADAR_RELEASE_FILE="$RELEASE_FILE"} \
  npx vitest run "$FILE" --no-watch --no-file-parallelism "$@"
