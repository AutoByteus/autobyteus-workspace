#!/bin/bash
set -euo pipefail
R=/tmp/730-api; WT=/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.15-beta.9
E() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$HOME" USER="$USER" TMPDIR="$(cd "$TMPDIR" && pwd -P)/" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@"; }
step() { local name=$1; shift; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; "$@" > "$R/logs/pre688-$name.log" 2>&1; echo "$name exit 0"; }
rm -rf "$R/pre688"; git clone -q --no-local "$WT" "$R/pre688"; git -C "$R/pre688" checkout -q 464bda0e9b; git -C "$R/pre688" log --oneline -1
C=$R/pre688
step install bash -c "cd $C && $(declare -f E); E pnpm install --frozen-lockfile"
step server-build bash -c "cd $C/autobyteus-server-ts && $(declare -f E); E pnpm prepare:source && E pnpm build && E pnpm test:integration:prepare"
echo "## done $(date +%T)"
