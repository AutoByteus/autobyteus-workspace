#!/bin/bash
# API-PC-10: the packaged desktop from 426d1b06e8 in its own clone (build only; no server started here).
set -u
R=/tmp/661-api/r16; A=$R/app-clone; WT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network
E() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$HOME" USER="$USER" TMPDIR="$TMPDIR" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@"; }
rm -rf $A && git clone -q --no-local $WT $A && git -C $A checkout -q 426d1b06e8 && git -C $A log --oneline -1
echo "## install+server $(date +%T)"; ( cd $A && E pnpm install --frozen-lockfile && cd autobyteus-server-ts && E pnpm prepare:source && E pnpm build ) > $R/logs/pc10-app-install.log 2>&1; echo "exit $?"
echo "## electron mac $(date +%T)"; ( cd $A/autobyteus-web && E AUTOBYTEUS_UPDATER_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac ) > $R/logs/pc10-app-build.log 2>&1; echo "exit $?"
echo "## done $(date +%T)"
