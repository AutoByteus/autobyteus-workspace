#!/bin/bash
# API/E2E temporary: run each server test file alone (sequential) in clone $1; summary line per file to $2; list in $3.
root=$1; out=$2; list=$3
: > "$out"
while read -r f; do
  [ -z "$f" ] && continue
  log="$(dirname "$out")/run-$(echo "$f" | tr '/' '_').$(basename "$root").log"
  (cd "$root/autobyteus-server-ts" && /private/tmp/api732r3/probes/envrun.sh pnpm exec vitest run "$f" --no-watch > "$log" 2>&1 < /dev/null)
  code=$?
  echo "$code $f $(sed 's/\x1b\[[0-9;]*m//g' "$log" | grep -E '^ +Tests +' | tail -1 | tr -s ' ')" >> "$out"
done < "$list"
echo DONE >> "$out"
