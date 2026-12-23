#!/bin/bash
# Usage: run-log.sh <evidence file name> "<what ran>" -- <command...>   Writes a header and the output to the evidence folder.
here="$(cd "$(dirname "$0")" && pwd)"
file="$here/../$1"; what="$2"; shift 3
{
  echo "# Case file: $(basename "$file")"
  echo "# Step: $what"
  echo "# Commit: $(git -C "$here" log --format='%h %s' -1)"
  echo "# Env: macOS $(sw_vers -productVersion) arm64; VM: Ubuntu 24.04 arm64 bridged on the same Wi-Fi; $(date -u +%FT%TZ)"
  "$@" 2>&1
  echo "exit=$?"
} | tee "$file"
