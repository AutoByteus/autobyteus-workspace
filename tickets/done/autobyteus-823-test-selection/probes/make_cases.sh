#!/bin/bash
# Build replay cases from archived tickets.
# usage: make_cases.sh <repo> <list: "archive-commit ticket-name" per line> <out.tsv> <prefix>
# Keeps tickets that have a design spec, a base, and at least one modified or deleted test file.
repo=$1; list=$2; out=$3; prefix=$4
here=$(cd "$(dirname "$0")" && pwd)
cd "$repo" || exit 1
printf '# name\tdocs_commit\tdocs_dir\tbase\ttip\texpected\n' > "$out"
while read -r c t; do
  [ -z "$c" ] && continue
  d="tickets/done/$t"
  if ! git cat-file -e "$c:$d/design-spec.md" 2>/dev/null; then echo "skip $t (no design spec)"; continue; fi
  mb=$(bash "$here/ticket_base.sh" . "$c" 2026-11-20 2>/dev/null | awk '{print $2}')
  if [ -z "$mb" ]; then echo "skip $t (no base)"; continue; fi
  n=$(git diff --name-status --no-renames "$mb" "$c" | grep -E '^[MD]	' | grep -cE '\.(test|spec)\.|tests/e2e/[^/]*\.mjs')
  echo "$t tests=$n"
  if [ "$n" -gt 0 ]; then printf '%s\t%s\t%s\t%s\t%s\tdiff\n' "$prefix$t" "$c" "$d" "$mb" "$c" >> "$out"; fi
done < "$list"
