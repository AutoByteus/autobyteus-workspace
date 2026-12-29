# usage: run-probe.sh PART...  — runs each part on the branch's dist and on the base dist (bind-mounted in a private
# mount namespace), head and base side by side.
cd /var/tmp/api158
S=/home/autobyteus/workspace/.codex/worktrees/refused-definition-saves/autobyteus-server-ts; B=$S/tests/.tmp/api158-base
ENVI() { echo env -i HOME=/var/tmp/api158/home-$1 TMPDIR=/var/tmp/api158/tmp PATH=/usr/local/bin:/usr/bin:/bin; }
for part in "$@"; do
  START=$(date +%s)
  timeout 420 $(ENVI head) node scripts/probe.mjs head $part > probe-head-$part.jsonl 2> probe-head-$part.err & P1=$!
  timeout 420 unshare -Urm --propagation private bash -c "mount --bind $B/dist $S/dist && exec $(ENVI base) node scripts/probe.mjs base $part" > probe-base-$part.jsonl 2> probe-base-$part.err & P2=$!
  wait $P1; r1=$?; wait $P2; r2=$?
  echo "== $part: head exit=$r1, base exit=$r2, $(( $(date +%s)-START ))s"
  for side in head base; do
    f=probe-$side-$part.jsonl
    echo "   $side: $(grep -c '"ok":true' $f) checks held, $(grep -c '"ok":false' $f) did not; $(grep -h '"which code"' $f | cut -c1-80)"
    grep -h '"PROBE FAILED"' $f | head -c 1500; head -c 300 probe-$side-$part.err
  done
done
