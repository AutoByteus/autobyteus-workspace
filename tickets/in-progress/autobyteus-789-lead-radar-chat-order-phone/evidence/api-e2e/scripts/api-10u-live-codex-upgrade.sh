#!/bin/bash
# API-10u (AC-011 on Codex): the founder's upgrade on the real Codex model. The base node (a8d348cd22) installs the
# published 1.1.0 file and searches on the package default (Codex); this ticket's node starts on the same data, 1.2.0
# replaces 1.1.0 from a file, and the founder chats with the 1.1.0 search. Codex login: a read-only link in a throwaway
# CODEX_HOME. Tavily: the local stand-in (DEC-015).
LR=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e
AB=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
BASE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e-base
RUN=/private/tmp/api789/live-upgrade; mkdir -p "$RUN/home" "$RUN/tmp"
cd "$LR"
env -i PATH="$PATH" HOME="$RUN/home" TMPDIR="$RUN/tmp" LANG=en_US.UTF-8 \
  AUTOBYTEUS_BASE_SERVER_DIR="$BASE/autobyteus-server-ts" AUTOBYTEUS_SERVER_DIR="$AB/autobyteus-server-ts" \
  LEAD_RADAR_110_RELEASE_FILE=/private/tmp/api789/lr110-download/lead-radar-1.1.0.tar.gz \
  LEAD_RADAR_RELEASE_FILE=/private/tmp/api789/lr120-nometa/lead-radar-1.2.0.tar.gz \
  LEAD_RADAR_E2E_CODEX_AUTH=/Users/normy/.codex/auth.json \
  LIVE_RUN_SERVER_LOG="$RUN/server.log" \
  npx vite-node tests/e2e/live/live-upgrade-run.ts "${WAIT:-900}"
