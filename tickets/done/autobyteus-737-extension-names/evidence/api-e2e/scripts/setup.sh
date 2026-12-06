#!/bin/bash
set -euo pipefail
R=/tmp/737-api; WT=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names
E() { env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$HOME" USER="$USER" TMPDIR="$(cd "$TMPDIR" && pwd -P)/" LANG=en_US.UTF-8 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 "$@"; }
step() { local name=$1; shift; echo "## $name $(date +%T) load: $(uptime | sed 's/.*averages: //')"; "$@" > "$R/logs/$name.log" 2>&1; echo "$name exit 0"; }
rm -rf "$R/clone"; git clone -q --no-local "$WT" "$R/clone"; git -C "$R/clone" checkout -q 8ccff13255; git -C "$R/clone" log --oneline -1
C=$R/clone
step install bash -c "cd $C && $(declare -f E); E pnpm install --frozen-lockfile"
step server-build bash -c "cd $C/autobyteus-server-ts && $(declare -f E); E pnpm prepare:source && E pnpm build && E pnpm test:integration:prepare"

step web-prepare bash -c "cd $C/autobyteus-web && $(declare -f E); E pnpm exec nuxi prepare"
echo "## done $(date +%T)"
