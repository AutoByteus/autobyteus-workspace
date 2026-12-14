set -u
BASE=64ff07346de643917c4cc99997f19f278c03044e
ROOT=$(git rev-parse --show-toplevel)
P=autobyteus-server-ts/tests/unit/run-history/zz-api08-probe.test.ts
S=autobyteus-server-ts/src/agent-memory/domain/tool-result-interruption.ts
IN=$TMPDIR/api07
OUT=$TMPDIR/api08; rm -rf $OUT; mkdir -p $OUT
RUNS=$OUT/runs; mkdir -p $RUNS; cp -r $IN/keep-cand $RUNS/core-cand; cp -r $IN/keep-base $RUNS/core-base
cleanup() { cd "$ROOT"; rm -f "$ROOT/$P"; git checkout HEAD -- $S; echo "cleanup: probe file removed; tracked changes now: $(git status --porcelain --untracked-files=no | wc -l); staged: $(git diff --cached --name-only | wc -l); probe leftovers: $(git status --porcelain | grep -c zz-api08)"; }
trap cleanup EXIT
sed "s#__OUT__#$OUT#g" /tmp/api98r6/probes/replay-journal-probe.test.ts.txt > "$ROOT/$P"
run() { echo $1 > $OUT/current-name; ( cd $ROOT/autobyteus-server-ts && ./node_modules/.bin/vitest run tests/unit/run-history/zz-api08-probe.test.ts --no-watch > $OUT/$1.vitest.log 2>&1; echo "vitest[$1] exit $?: $(grep -E 'Tests  ' $OUT/$1.vitest.log | tr -s ' ')" ); }
show() { node -e '
const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));
for (const [variant, sc] of Object.entries(o)) for (const [name, r] of Object.entries(sc)) {
  console.log("  "+variant+" / "+name.slice(0,34).padEnd(34)+" replay "+JSON.stringify(r.replay)+"  journal lines "+r.journalLineCount);
  for (const l of r.journalToolLines) console.log("       journal: "+l.slice(0,150));
}' $1; }
echo "=== candidate server rule (HEAD $(git rev-parse --short=10 HEAD)), runs written by the candidate core and by the base core"
run cand; show $OUT/cand.json
echo "=== base server rule (tool-result-interruption.ts at 64ff07346d: the literal), the same four run folders"
git checkout $BASE -- $S; git diff --cached --stat | tail -2
run base; show $OUT/base.json > /dev/null
git checkout HEAD -- $S
echo "=== COMPARE: replay and journal of all four (core variant x server rule variant) combinations"
if cmp -s $OUT/cand.json $OUT/base.json; then echo "candidate rule vs base rule: output IDENTICAL ($(wc -c < $OUT/cand.json) bytes, sha256 $(sha256sum $OUT/cand.json | cut -c1-16))"; else echo "DIFFERENT"; diff <(node -e 'console.log(JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1])),null,1))' $OUT/cand.json) <(node -e 'console.log(JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1])),null,1))' $OUT/base.json) | head -30; exit 1; fi
node -e '
const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
console.log("runs written by candidate core vs base core read identically: "+Object.keys(o["core-cand"]).every(k=>same(o["core-cand"][k],o["core-base"][k])));' $OUT/cand.json
echo "=== CONTROL (mutation on the candidate rule: the core-owner entry replaced by a different literal; the stopped, never-started call must stop reading Stopped)"
sed -i 's/^  AGENT_TURN_INTERRUPTED_SOURCE_EVENT,$/  "AgentTurnInterruptedEventX",/' "$ROOT/$S"
if git diff --quiet -- "$S"; then echo "  MUTATION DID NOT APPLY"; else
  run mut >/dev/null
  if cmp -s $OUT/mut.json $OUT/cand.json; then echo "  [rule entry mutated] NOT DETECTED"; else echo "  [rule entry mutated] DETECTED:"; show $OUT/mut.json | grep "core-cand / A_"; fi
fi
git checkout HEAD -- $S
