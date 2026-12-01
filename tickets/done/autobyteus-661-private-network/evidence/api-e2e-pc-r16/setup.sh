#!/bin/bash
# autobyteus-661 API/E2E round 16 (CRR-043): fresh clone of 426d1b06e8 and a v1.5.15-beta.4 base (released build before 677 and 661).
# Safety rule (PM, 2026-12-01): everything under env -i with an allowlist; no DATABASE_URL / ENABLE_* / *_API_KEY.
set -u
R=/tmp/661-api/r16; WT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network
E() { env -i PATH="/usr/local/bin:/opt/homebrew/bin:$PATH:/usr/sbin:/sbin" HOME="$HOME" USER="$USER" TMPDIR="$TMPDIR" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@"; }
cd $R && rm -rf clone base
git clone -q --no-local $WT clone && git -C clone checkout -q 426d1b06e8 && git -C clone log --oneline -1
git clone -q --no-local $WT base && git -C base checkout -q v1.5.15-beta.4 && git -C base log --oneline -1
echo "## head setup $(date +%T)"; ( cd $R/clone && E pnpm install --frozen-lockfile && cd autobyteus-server-ts && E pnpm prepare:source && E pnpm build && E pnpm test:integration:prepare ) > $R/setup-head.log 2>&1; echo "head setup exit $?"
echo "## base setup $(date +%T)"; ( cd $R/base && E pnpm install --frozen-lockfile && cd autobyteus-server-ts && E pnpm prepare:source && E pnpm build ) > $R/setup-base.log 2>&1; echo "base setup exit $?"
ls -l $R/clone/autobyteus-server-ts/dist/app.js $R/base/autobyteus-server-ts/dist/app.js
echo "## done $(date +%T)"
