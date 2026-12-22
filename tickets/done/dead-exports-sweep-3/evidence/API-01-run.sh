#!/usr/bin/env bash
# API-01 | c7bf5cc295 | 2026-12-22 | script as run (/tmp/api150/run-control.sh): ./run-control.sh {candidate|base|mutant}
# run.sh <candidate|base> : private network (loopback only) and mount namespaces; "base" bind-mounts the base build over dist.
set -euo pipefail
label=$1
S=/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-3/autobyteus-server-ts
mkdir -p /tmp/api150/home /tmp/api150/tmp
unshare -Urnm --propagation private bash -c '
  set -euo pipefail
  ip link set lo up
  if [ "$1" != candidate ]; then mount --bind "$2/tests/.tmp/api150-build/$1-dist" "$2/dist"; fi
  cd /tmp/api150
  env -i PATH="/usr/local/bin:/usr/bin:/bin" HOME=/tmp/api150/home TMPDIR=/tmp/api150/tmp timeout 600 node /tmp/api150/probe.mjs "$1" "/tmp/api150/out-$1.json"
' _ "$label" "$S"
