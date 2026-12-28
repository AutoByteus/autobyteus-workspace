#!/bin/bash
# The extensions checks of the implementation: forced delays (before and after), broken behaviours, the late look.
# usage: implementation-checks.sh <extensions worktree> <new empty work folder> <forced|broken|look> [one case's name]
# Every case runs in its own copy of a commit (git archive): the worktree is only read. Full logs stay in the work folder.
set -u
repo=$1; work=$2; part=$3; only=${4:-}
base=ae4dba9
head=$(git -C "$repo" rev-parse HEAD)
probes=$(cd "$(dirname "$0")" && pwd)

tree() { # <commit> <name>: a fresh copy
  rm -rf "${work:?}/$2"; mkdir -p "$work/$2"
  git -C "$repo" archive "$1" | tar -x -C "$work/$2"
}
run() { # <name> <test file> <name pattern>: one line with what passed, failed and was cancelled
  local log="$work/$1.log"
  (cd "$work/$1" && node --test --test-timeout=60000 --test-name-pattern="$3" "$2") > "$log" 2>&1 < /dev/null
  local code=$?
  echo "$1: exit $code, $(grep -E '^# (pass|fail|cancelled) ' "$log" | tr '\n' ' ')"
  grep -E '^ *not ok ' "$log" | sed 's/^/    /' | cut -c1-200
  grep -m2 -E "^ +error: |did not happen|timed out waiting" "$log" | cut -c1-200 | sed 's/^ */    /'
}

forced_cases='engine-sleep-late|tests/computer-engine.test.mjs|a stop during a start cancels it
engine-slow-list|tests/computer-engine.test.mjs|second host check
tailscale-read-late|tests/private-network-tailscale.test.mjs|a stop during start
sfs-exit-late|tests/shared-file-system.test.mjs|a disk macOS refuses is said at the form
sfs-record-late|tests/shared-file-system.test.mjs|a refused folder is unmounted before|neither way takes away|Dismiss removes the row
sfs-record-very-late|tests/shared-file-system.test.mjs|a refused folder is unmounted before
sfs-disk-service-late|tests/shared-file-system.test.mjs|a disk service still at work
vpn-answers-late|tests/private-network-own-vpn.test.mjs|the page:
voice-choice-late|tests/voice-input.test.mjs|stop aborts start before listening'

broken_cases='engine-stop-kills-nothing|tests/computer-engine.test.mjs|a stop during a start cancels it
engine-stop-at-host-check-ignored|tests/computer-engine.test.mjs|second host check
tailscale-stopped-start-keeps-program|tests/private-network-tailscale.test.mjs|a stop during start
sfs-record-never-written|tests/shared-file-system.test.mjs|a refused folder is unmounted before|neither way takes away|Dismiss removes the row
sfs-refused-share-kept|tests/shared-file-system.test.mjs|a disk macOS refuses is said at the form
sfs-unmount-takes-any-mount|tests/shared-file-system.test.mjs|a disk service still at work
vpn-page-stops-asking|tests/private-network-own-vpn.test.mjs|the page:
voice-cut-off-start-leaves-server|tests/voice-input.test.mjs|stop aborts start before listening'

echo "change $head, base $base, node $(node -v), $(uname -sm), $(date '+%Y-%m-%d %H:%M'), load $(uptime | sed 's/.*averages*: //')"
case $part in
  forced)
    while IFS= read -r line; do
      IFS='|' read -r case file pattern <<< "$line"
      [ -z "$only" ] || [ "$case" = "$only" ] || continue
      for side in base change; do
        commit=$head; [ "$side" = base ] && commit=$base
        tree "$commit" "$case-$side"
        python3 -I "$probes/implementation-changes.py" "$case" "$work/$case-$side" || exit 1
        run "$case-$side" "$file" "$pattern"
      done
    done <<< "$forced_cases" ;;
  broken)
    while IFS= read -r line; do
      IFS='|' read -r case file pattern <<< "$line"
      [ -z "$only" ] || [ "$case" = "$only" ] || continue
      tree "$head" "$case"
      python3 -I "$probes/implementation-changes.py" "$case" "$work/$case" || exit 1
      run "$case" "$file" "$pattern"
    done <<< "$broken_cases"
    # The new test without the repair it proves: the server part of the base under the tests of the change.
    tree "$head" engine-one-kill-without-repair
    git -C "$repo" show "$base:computer-engine/server/index.mjs" > "$work/engine-one-kill-without-repair/computer-engine/server/index.mjs"
    run engine-one-kill-without-repair tests/computer-engine.test.mjs 'one kill of the group misses' ;;
  look)
    tree "$head" look-repaired
    tree "$head" look-unrepaired
    git -C "$repo" show "$base:shared-file-system/server/index.mjs" > "$work/look-unrepaired/shared-file-system/server/index.mjs"
    for side in look-unrepaired look-repaired; do
      for late in 50 100 125 150 175 200 225 250 300 350; do
        failed=0
        for n in 1 2 3; do
          (cd "$work/$side" && LATE_LOOK=$late NODE_OPTIONS="--import $probes/late-look.mjs" node --test --test-timeout=60000 \
            --test-name-pattern='neither way takes away' tests/shared-file-system.test.mjs) > "$work/$side-$late-$n.log" 2>&1 < /dev/null \
            || failed=$((failed + 1))
        done
        echo "$side, cut-off look reported $late ms late: $failed of 3 failed"
      done
    done ;;
  *) echo "unknown part: $part"; exit 2 ;;
esac
