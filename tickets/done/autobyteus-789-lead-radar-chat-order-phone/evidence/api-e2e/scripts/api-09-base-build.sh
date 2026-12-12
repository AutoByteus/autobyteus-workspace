#!/bin/bash
# API-09: the base node (a8d348cd22, before this ticket) for the upgrade from Lead Radar 1.1.0: install and build its server.
set -e
B=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e-base
cd "$B"
echo "[base] $(date) commit $(git rev-parse --short HEAD)"
CI=true pnpm install --frozen-lockfile
pnpm -C autobyteus-server-ts prebuild
pnpm -C autobyteus-server-ts build
echo "[base] done $(date)"
