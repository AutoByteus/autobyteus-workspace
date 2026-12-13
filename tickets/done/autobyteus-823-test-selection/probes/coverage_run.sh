#!/bin/bash
# usage: coverage_run.sh <worktree> <list> <outdir(absolute)> <covroot(absolute scratch)>
# Runs each listed server test file alone with istanbul-json coverage (v8 provider),
# under a clean environment; records load, duration and result per file.
W=$1; L=$2; OUT=$3; COV=$4
mkdir -p "$OUT" "$COV"
echo "load_at_start: $(uptime)" > "$OUT/load-at-start.txt"
printf "i\tfile\texit\tseconds\tload\n" > "$OUT/runs.tsv"
i=0
while read -r f; do
  [ -z "$f" ] && continue; i=$((i+1))
  H=$(mktemp -d); H=$(cd "$H" && pwd -P)
  s=$(date +%s); ld=$(uptime | sed 's/.*averages: //')
  (cd "$W/autobyteus-server-ts" && env -i PATH="$PATH" HOME="$H" TMPDIR=/private/tmp \
     pnpm exec vitest run "$f" --no-watch --coverage.enabled --coverage.provider=v8 \
     --coverage.reporter=json --coverage.reportsDirectory="$COV/$i") > "$OUT/run-$i.log" 2>&1
  rc=$?; e=$(( $(date +%s) - s ))
  rm -rf "$H"
  printf "%s\t%s\t%s\t%s\t%s\n" "$i" "$f" "$rc" "$e" "$ld" >> "$OUT/runs.tsv"
done < "$L"
echo done
