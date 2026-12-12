#!/bin/bash
# API-10: a live Lead Radar run on this ticket's node with the package default runtime (Codex, the real model through a
# throwaway CODEX_HOME holding only a read-only link to the Codex login) and the Tavily stand-in (DEC-015: no Tavily key
# for testing). A sentence request, then chat messages: another order (AC-007), a shorter rewrite (AC-003), find more.
LR=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e
AB=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
RUN=/private/tmp/api789/live; mkdir -p "$RUN/home" "$RUN/tmp"
cd "$LR"
env -i PATH="$PATH" HOME="$RUN/home" TMPDIR="$RUN/tmp" LANG=en_US.UTF-8 \
  AUTOBYTEUS_SERVER_DIR="$AB/autobyteus-server-ts" \
  LEAD_RADAR_RELEASE_FILE=/private/tmp/api789/lr120-nometa/lead-radar-1.2.0.tar.gz \
  LEAD_RADAR_E2E_CODEX_AUTH=/Users/normy/.codex/auth.json \
  LIVE_RUN_SERVER_LOG="$RUN/server.log" \
  LIVE_RUN_CHAT="${CHAT:-Show the newest posts first, please.|Rewrite the draft for the top lead shorter, two sentences at most.|Find 2 more leads from the last month.}" \
  npx vite-node tests/e2e/live/live-full-run.ts - codex-default "${REQUEST:-cal.com: people who run small agencies and lose calls to double booking}" "${WAIT:-900}" stub
