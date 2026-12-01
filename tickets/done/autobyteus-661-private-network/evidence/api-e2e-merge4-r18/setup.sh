#!/bin/bash
# Round 18 (merge 4, CRR-049/050): fresh clone of 143bb50790; frozen install, server build, integration prerequisites,
# nuxi prepare, phone bundle. Sequential; env -i; build steps with this agent's HOME (tool caches), no server started.
set -u
R=/tmp/661-api/r18; WT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network
E() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$HOME" USER="$USER" TMPDIR="$TMPDIR" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@"; }
step() { name=$1; shift; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; ( "$@" ) > $R/logs/$name.log 2>&1; echo "$name exit $?"; }
rm -rf $R/clone && git clone -q --no-local $WT $R/clone && git -C $R/clone checkout -q 143bb50790 && git -C $R/clone log --oneline -1
C=$R/clone
step install bash -c "cd $C && $(declare -f E); E pnpm install --frozen-lockfile"
step server-build bash -c "cd $C/autobyteus-server-ts && $(declare -f E); E pnpm prepare:source && E pnpm build && E pnpm test:integration:prepare"
step web-prepare bash -c "cd $C/autobyteus-web && $(declare -f E); E pnpm exec nuxi prepare"
step mobile-bundle bash -c "cd $C/autobyteus-web && $(declare -f E); E pnpm build:mobile-web"
echo "## done $(date +%T)"
