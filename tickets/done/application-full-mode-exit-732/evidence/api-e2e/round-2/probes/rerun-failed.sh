#!/bin/bash
# API/E2E temporary: rerun each failed server E2E file alone (sequential), on the clone named by $1, summary to $2.
root=$1; out=$2; list=$3
: > "$out"
while read -r f; do
  H=$(cd "$(mktemp -d /private/tmp/api732r2/hr-XXXX)" && pwd -P)
  log="$(dirname "$out")/rerun-$(echo "$f" | tr '/' '_' ).$(basename "$root").log"
  (cd "$root/autobyteus-server-ts" && env -i PATH="/private/tmp/api732r2/pnpm10bin:$PATH:/usr/sbin:/sbin" HOME="$H" TMPDIR="$TMPDIR" USER="$USER" pnpm exec vitest run "$f" --no-watch > "$log" 2>&1 < /dev/null)
  code=$?
  echo "$code $f $(sed 's/\x1b\[[0-9;]*m//g' "$log" | grep -E '^ +Tests +' | tail -1 | tr -s ' ')" >> "$out"
  rm -rf "$H"
done < "$list"
echo DONE >> "$out"
