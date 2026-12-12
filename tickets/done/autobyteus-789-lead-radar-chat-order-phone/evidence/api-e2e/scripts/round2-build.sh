#!/bin/bash
# API/E2E round 2 (autobyteus-789 IR-003): rebuild this worktree, pack the SDKs for Lead Radar, rebuild Lead Radar.
set -e
A=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e
R=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e
E=$A/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/evidence/api-e2e
"$E/scripts/setup-build.sh"
echo "[round2] pack SDKs $(date)"
rm -f "$R"/.local-sdk/*.tgz
cd "$A"
for p in autobyteus-application-sdk-contracts autobyteus-application-backend-sdk autobyteus-application-frontend-sdk autobyteus-application-devkit; do
  (cd "$p" && pnpm pack --pack-destination "$R/.local-sdk" >/dev/null && echo "packed $p")
done
echo "[round2] Lead Radar install (the tarballs changed; the lockfile's integrity lines are restored after) $(date)"
cd "$R"
env -i PATH="$PATH" HOME=/private/tmp/api789/lr/home TMPDIR=/private/tmp/api789/lr/tmp LANG=en_US.UTF-8 npm install --include=dev --no-audit --no-fund
git checkout -- package-lock.json
"$E/scripts/lead-radar-suites.sh" build
echo "[round2] done $(date) AB $(git -C "$A" rev-parse --short HEAD) LR $(git -C "$R" rev-parse --short HEAD)"
