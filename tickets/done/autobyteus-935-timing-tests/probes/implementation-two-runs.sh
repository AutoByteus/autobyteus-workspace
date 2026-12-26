#!/bin/bash
# AC-008: two runs of tests/computer-engine.test.mjs at the same time, in one copy per commit.
# usage: implementation-two-runs.sh <extensions worktree> <new empty work folder> <change pairs> <base pairs>
set -u
repo=$1; work=$2
base=ae4dba9
head=$(git -C "$repo" rev-parse HEAD)
echo "change $head, base $base, node $(node -v), $(uname -sm), $(date '+%Y-%m-%d %H:%M'), load $(uptime | sed 's/.*averages*: //')"
for side in change:$head:$3 base:$base:$4; do
  IFS=: read -r name commit pairs <<< "$side"
  rm -rf "${work:?}/two-$name"; mkdir -p "$work/two-$name"
  git -C "$repo" archive "$commit" | tar -x -C "$work/two-$name"
  pair=1
  while [ "$pair" -le "$pairs" ]; do
    for n in 1 2; do
      (cd "$work/two-$name" && node --test --test-timeout=180000 tests/computer-engine.test.mjs < /dev/null > "$work/two-$name-$pair-$n.log" 2>&1
        echo "exit $?" >> "$work/two-$name-$pair-$n.log") &
    done
    wait
    for n in 1 2; do
      log="$work/two-$name-$pair-$n.log"
      echo "$name pair $pair run $n: $(tail -1 "$log"), $(grep -E '^# (tests|pass|fail|cancelled) ' "$log" | tr '\n' ' ')"
      grep -E '^not ok ' "$log" | sed 's/^/    /' | cut -c1-160
    done
    pair=$((pair + 1))
  done
done
echo "end, $(date '+%H:%M'), load $(uptime | sed 's/.*averages*: //')"
