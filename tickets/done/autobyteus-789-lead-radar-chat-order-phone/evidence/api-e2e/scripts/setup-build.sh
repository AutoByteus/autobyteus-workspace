#!/bin/bash
# API/E2E autobyteus-789: install and build the API/E2E worktree (commit 92f82e1872, code = c7bb93bcc9).
set -e
A=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
cd "$A"
echo "[setup] $(date) commit $(git rev-parse HEAD) node $(node -v)"
CI=true pnpm install --frozen-lockfile
pnpm -C autobyteus-server-ts prebuild
pnpm -C autobyteus-server-ts build
pnpm -C autobyteus-server-ts test:integration:prepare
(cd autobyteus-web && pnpm exec nuxi prepare)
echo "[setup] done $(date)"
