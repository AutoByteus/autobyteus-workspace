#!/usr/bin/env bash
# Case: API-03 to API-08
# Command: run-probe.sh SCRIPT PART...
# Commit: 272d0f9ca7 (built dist); base = f32d3d37a1 src compiled into a copy of dist, bind-mounted over dist
# Environment: Linux aarch64, Node v22.23.5, uid 0, env -i with scratch HOME and TMPDIR under /var/tmp/api159
# Date: 2026-12-29T23:10Z (file written)
# usage: run-probe.sh SCRIPT PART...  — runs each part on the branch's dist and on the base dist (bind-mounted in a
# private mount namespace), side by side, then compares the two outputs after the "which code" line.
cd /var/tmp/api159/out
S=/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5/autobyteus-server-ts; B=$S/tests/.tmp/api159-base
script=$1; shift; name=${script%.mjs}
envi() { echo env -i HOME=/var/tmp/api159/home-$1 TMPDIR=/var/tmp/api159/tmp PATH=/usr/local/bin:/usr/bin:/bin; }
for part in "$@"; do
  START=$(date +%s)
  timeout 420 $(envi head) node ../scripts/$script head $part > $name-head-$part.jsonl 2> $name-head-$part.err & P1=$!
  timeout 420 unshare -Urm --propagation private bash -c "mount --bind $B/dist $S/dist && exec $(envi base) node ../scripts/$script base $part" > $name-base-$part.jsonl 2> $name-base-$part.err & P2=$!
  wait $P1; r1=$?; wait $P2; r2=$?
  diff <(tail -n +2 $name-head-$part.jsonl) <(tail -n +2 $name-base-$part.jsonl) > $name-diff-$part.txt; d=$?
  echo "== $name $part: head exit=$r1 base exit=$r2 $(( $(date +%s)-START ))s; lines head=$(wc -l < $name-head-$part.jsonl) base=$(wc -l < $name-base-$part.jsonl); diff=$([ $d = 0 ] && echo identical || grep -c '^[<>]' $name-diff-$part.txt)"
  for side in head base; do head -1 $name-$side-$part.jsonl; grep -h '"PROBE FAILED"' $name-$side-$part.jsonl | head -c 1200; head -c 400 $name-$side-$part.err; done
done
