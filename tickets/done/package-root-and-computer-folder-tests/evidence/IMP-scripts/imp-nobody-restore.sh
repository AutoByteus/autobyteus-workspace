#!/usr/bin/env bash
set -eu
source "$D/lib"; cd "$W/autobyteus-server-ts"
for p in tests/.tmp node_modules/.vite; do [ -e "$p" ] && chown -R 0:0 "$p" && chmod -R go-w "$p" && echo "ownership and modes back: $p"; done
git -C "$W" status --short | grep -v '/dist/$' || echo "tree clean (apart from untracked dist/)"
