#!/bin/bash
# The lifecycle stop test with and without its wait for the started program, all cases at once (each in its own copy).
# usage: implementation-lifecycle-stop.sh <extensions worktree> <new empty work folder> <commit without the wait> <commit with it>
set -u
repo=$1; work=$2
probes=$(cd "$(dirname "$0")" && pwd)
echo "without $3, with $4, node $(node -v), $(date '+%Y-%m-%d %H:%M'), load $(uptime | sed 's/.*averages*: //')"
for side in without-wait:$3 with-wait:$4; do
  for case in engine-lifecycle-stop-kills-nothing engine-lifecycle-late-sleep-kills-nothing engine-lifecycle-late-sleep; do
    dir="$work/$case-${side%%:*}"
    rm -rf "${dir:?}"; mkdir -p "$dir"
    git -C "$repo" archive "${side##*:}" | tar -x -C "$dir"
    python3 -I "$probes/implementation-changes.py" "$case" "$dir" || exit 1
    (cd "$dir" && node --test --test-timeout=60000 --test-name-pattern='the lifecycle stop during a start' \
      tests/computer-engine.test.mjs < /dev/null > "$dir.log" 2>&1; echo "exit $?" >> "$dir.log") &
  done
done
wait
for log in "$work"/engine-lifecycle-*-wait.log; do
  name=$(basename "$log" .log)
  echo "$name: $(tail -1 "$log"), $(grep -E '^# (pass|fail) ' "$log" | tr '\n' ' ')$(grep -m1 -E 'timed out waiting' "$log" | sed 's/^ *error: */ /')"
done
