set -u
BASE=64ff07346de643917c4cc99997f19f278c03044e
ROOT=$(git rev-parse --show-toplevel)
P=autobyteus-ts/tests/integration/agent/zz-api07-real-interrupt-probe.test.ts
R=autobyteus-ts/src/agent/loop/agent-turn-runner.ts
M=autobyteus-ts/src/memory/memory-manager.ts
O=autobyteus-ts/src/memory/operation-boundary-trace.ts
L=autobyteus-ts/src/memory/turn-interruption-trace.ts
OUT=$TMPDIR/api07; rm -rf $OUT; mkdir -p $OUT
cleanup() { cd "$ROOT"; rm -f "$ROOT/$P"; git checkout HEAD -- $R $M $O $L; echo "cleanup: probe file removed; tracked changes now: $(git status --porcelain --untracked-files=no | wc -l); staged: $(git diff --cached --name-only | wc -l); probe leftovers: $(git status --porcelain | grep -c zz-api07)"; }
trap cleanup EXIT
cp /tmp/api98r6/probes/real-interrupt-probe.test.ts.txt "$ROOT/$P"
run() { # NAME
  mkdir -p $OUT/keep-$1
  ( cd $ROOT/autobyteus-ts && PROBE_OUT=$OUT/$1.json PROBE_KEEP=$OUT/keep-$1 ./node_modules/.bin/vitest run tests/integration/agent/zz-api07-real-interrupt-probe.test.ts --no-watch > $OUT/$1.vitest.log 2>&1; echo "vitest[$1] exit $?: $(grep -E 'Tests  ' $OUT/$1.vitest.log | tr -s ' ')" )
}
summ() { node -e '
const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));
for (const [name, r] of Object.entries(o)) {
  const rec = r.records;
  const res = rec.filter(x=>x.trace_type==="tool_result").map(x=>`${x.tool_call_id}: source_event=${x.source_event} tool_error=${x.tool_error}`);
  const bnd = rec.filter(x=>x.trace_type==="operation_boundary").map(x=>`source_event=${x.source_event}`);
  const last = r.requests[r.requests.length-1] || [];
  const noteInNext = r.requests.length>1 ? last.filter(m=>/cancel|interrupt|stopp|boundary|operation/i.test(String(m.content))).length : "n/a (no next request)";
  console.log("  "+name+": "+rec.length+" stored records; tool_result "+JSON.stringify(res)+"; boundary "+JSON.stringify(bnd)+"; requests "+r.requests.length+"; note-like messages in the last request: "+noteInNext);
}' $1; }
echo "=== CANDIDATE (HEAD $(git rev-parse --short=10 HEAD))"; run cand; summ $OUT/cand.json
echo "--- the boundary note text and the next request's note message (candidate, scenario A):"
node -e 'const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); const a=o["A_interrupt_open_call_then_next_message"]; console.log("  stored boundary content:", JSON.stringify(a.records.find(x=>x.trace_type==="operation_boundary").content)); const last=a.requests[a.requests.length-1]; console.log("  last request messages:"); for (const m of last) console.log("   ", m.role, JSON.stringify(String(m.content)).slice(0,170));' $OUT/cand.json
echo "=== BASE (the three core files at 64ff07346d, the leaf file unused; same probe)"
git checkout $BASE -- $R $M $O
git diff --cached --stat | tail -4
run base; summ $OUT/base.json
git checkout HEAD -- $R $M $O
echo "=== COMPARE (stored lines, masked, and the requests of every scenario)"
if cmp -s $OUT/cand.json $OUT/base.json; then echo "candidate vs base: probe output IDENTICAL ($(wc -c < $OUT/cand.json) bytes, sha256 $(sha256sum $OUT/cand.json | cut -c1-16))"; else echo "candidate vs base: DIFFERENT"; diff <(node -e 'console.log(JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1])),null,1))' $OUT/cand.json) <(node -e 'console.log(JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1])),null,1))' $OUT/base.json) | head -40; exit 1; fi
echo "=== CONTROLS (mutations on the candidate; each marked as expected)"
mut() { # NAME FILE SED EXPECT(detected|undetected)
  sed -i "$3" "$ROOT/$2"; if git diff --quiet -- "$2"; then echo "  [$1] MUTATION DID NOT APPLY"; return; fi
  run $1 >/dev/null
  if cmp -s $OUT/$1.json $OUT/cand.json; then r=undetected; else r=detected; fi
  echo "  [$1] $r (expected: $4)"; [ $r = detected ] && { echo "      stored/next-request change, summary:"; summ $OUT/$1.json | sed 's/^/      /'; }
  git checkout HEAD -- "$2"
}
mut MA-reader-value $O "s/=== AGENT_TURN_INTERRUPTED_SOURCE_EVENT/=== 'AgentTurnInterruptedEventX'/" detected
mut MB-manager-default $M "s/options.source ?? AGENT_TURN_INTERRUPTED_SOURCE_EVENT/options.source ?? 'AgentTurnInterruptedEventX'/" "undetected here: the runner always passes its own source, so the default is not reached by a real run"
mut MC-runner-tool-result-source $R "s/source: AGENT_TURN_INTERRUPTED_SOURCE_EVENT,/source: 'AgentTurnInterruptedEventX',/" detected
mut MD-runner-boundary-source-event $R "s/sourceEvent: AGENT_TURN_INTERRUPTED_SOURCE_EVENT$/sourceEvent: 'AgentTurnInterruptedEventX'/" detected
mut ME-leaf-value $L "s/= 'AgentTurnInterruptedEvent'/= 'AgentTurnInterruptedEventX'/" detected
