#!/bin/bash
set -euo pipefail
W=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-810-applications-typescript
C=/private/tmp/ab810-api/clone
echo "# H1 fresh clone of $W at b3dd5ccecd; $(date)"
git clone --no-local "$W" "$C"
cd "$C"
git checkout --detach b3dd5ccecd
git log --oneline -1
node -v; pnpm -v
CI=true pnpm install --frozen-lockfile
echo "== H1 done $(date)"
