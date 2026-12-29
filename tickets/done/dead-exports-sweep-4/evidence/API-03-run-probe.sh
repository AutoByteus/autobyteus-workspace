# API-03-run-probe.sh: the script this ticket's API/E2E run used (commit c40c68caa1, 2026-12-29). Paths are those of this worktree and of /var/tmp/api152.
# Runs probe parts A and B on the branch's dist and on the base dist (bind-mounted in a private namespace), together.
cd /var/tmp/api152
S=/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-4/autobyteus-server-ts; B=$S/tests/.tmp/api152-base
ENVI() { echo env -i HOME=/var/tmp/api152/home-$1 TMPDIR=/var/tmp/api152/tmp PATH=/usr/local/bin:/usr/bin:/bin; }
START=$(date +%s); pids=()
for part in A B; do
  timeout 150 $(ENVI head) node scripts/probe.mjs head $part > probe-head-$part.jsonl 2> probe-head-$part.err & pids+=($!)
  timeout 150 unshare -Urm --propagation private bash -c "mount --bind $B/dist $S/dist && exec $(ENVI base) node scripts/probe.mjs base $part" > probe-base-$part.jsonl 2> probe-base-$part.err & pids+=($!)
done
for p in "${pids[@]}"; do wait $p; echo -n "exit=$? "; done; echo "after $(( $(date +%s)-START ))s"
for part in A B; do
  echo "== part $part: head $(wc -l < probe-head-$part.jsonl) lines, base $(wc -l < probe-base-$part.jsonl) lines"
  grep -h '"which code"' probe-head-$part.jsonl probe-base-$part.jsonl
  grep -h '"PROBE FAILED"' probe-head-$part.jsonl probe-base-$part.jsonl | head -c 1200
  diff <(tail -n +2 probe-head-$part.jsonl) <(tail -n +2 probe-base-$part.jsonl) > diff-$part.txt && echo "part $part: head and base identical after line 1 (which code)" || echo "part $part: DIFF lines $(grep -c '^<' diff-$part.txt)"
done
