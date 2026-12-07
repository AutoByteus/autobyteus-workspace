#!/bin/bash
# autobyteus-738 IMP-11: the throwaway node for the D-1 measurement on a real node (README stack,
# autobyteus-web/tests/e2e/native-video-node.mjs), under env -i with an allowlisted PATH, its own temp HOME and output
# (data) folder, at this Mac's LAN address; the pairing link goes only to a mode-600 secrets file outside the evidence.
# Usage: IMP-11-start-node.sh <worktree> <work dir from mktemp -d>   (stop: POST /stop on the printed control port)
set -euo pipefail
W="$1"; WORK="$2"
mkdir -p "$WORK/home" "$WORK/out"

cd "$W"
exec env -i PATH="/Users/normy/.local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin" HOME="$WORK/home" TMPDIR="$WORK" \
  node autobyteus-web/tests/e2e/native-video-node.mjs --output-dir="$WORK/out" \
  --origin-host="$(ipconfig getifaddr en0)" --listen-host="$(ipconfig getifaddr en0)" --secrets-file="$WORK/secrets.json"
