set -u
# usage: real-journeys.sh <label> ; runs all journeys against the checkout's current devkit build; JSON lines go to stdout and to $TMPDIR/journeys-<label>.jsonl
L=${1:-head}; R=$PWD; D=/tmp/api103r9/probes; S=$TMPDIR/starter-real/sample-app
: > $TMPDIR/journeys-$L.jsonl
i=0
for j in start-default start-default-no-build start-overrides dev config-dev-refusal; do
  i=$((i+1))
  echo "--- journey $j ($L)"
  node $D/real-journeys.mjs $R $S $j $((47400+i)) $TMPDIR/journey-$L-$j | tee -a $TMPDIR/journeys-$L.jsonl
done
