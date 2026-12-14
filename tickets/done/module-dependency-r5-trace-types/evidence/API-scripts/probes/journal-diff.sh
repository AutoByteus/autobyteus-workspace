set -u
SRV=autobyteus-server-ts
P=$SRV/tests/agent-work-journal/zz-api07-probe.test.ts
J=$SRV/src/agent-work-journal/rendering/non-tool-record-lines.ts
M=$SRV/src/agent-memory/domain/models.ts
C=autobyteus-ts/src/memory/llm-request-recovery-trace.ts
ROOT=$(git rev-parse --show-toplevel)
OUT=$TMPDIR/api07; mkdir -p $OUT
cleanup() { cd "$ROOT"; rm -f "$ROOT/$P"; git checkout -- $J $M $C; echo "cleanup: probe file removed; tracked changes now: $(git status --porcelain --untracked-files=no | wc -l); probe leftovers: $(git status --porcelain | grep -c zz-api07)"; }
trap cleanup EXIT
cp /tmp/api98r5/probes/journal-probe.test.ts.txt "$ROOT/$P"
run() { # run NAME
  ( cd $ROOT/$SRV && PROBE_OUT=$OUT/$1.json ./node_modules/.bin/vitest run tests/agent-work-journal/zz-api07-probe.test.ts --no-watch > $OUT/$1.vitest.log 2>&1; echo "vitest[$1] exit $?: $(grep -E 'Tests  ' $OUT/$1.vitest.log | tr -s ' ')" )
}
summ() { node -e '
const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));
for (const k of Object.keys(o).filter(k=>k!=="switch")) console.log("  ",k,"bytes",o[k].bytes,"sha256",o[k].sha256.slice(0,16),"rendered",o[k].rendered,"omitted",o[k].omitted,"total",o[k].total);
' $1; }
echo "=== CANDIDATE (HEAD $(git rev-parse --short=10 HEAD)) ==="; run cand; summ $OUT/cand.json
echo "=== BASE (journal switch and read-model type at a3492e07f0; same fixed memory) ==="
git checkout a3492e07f0 -- $J $M
git diff --cached --stat | tail -3
run base; summ $OUT/base.json
git checkout HEAD -- $J $M
echo "=== COMPARE ==="
if cmp -s $OUT/cand.json $OUT/base.json; then echo "candidate vs base: probe output IDENTICAL (journals for 3 runtimes and the per-type switch table)"; else echo "candidate vs base: DIFFERENT"; diff <(node -e 'console.log(JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1])),null,1))' $OUT/base.json) <(node -e 'console.log(JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1])),null,1))' $OUT/cand.json) | head -20; fi
echo "--- the switch table on the candidate:"; node -e 'const o=JSON.parse(require("fs").readFileSync(process.argv[1]));for(const [k,v] of Object.entries(o.switch)) console.log("  ",k.padEnd(32),JSON.stringify(v).slice(0,90))' $OUT/cand.json
echo "--- hidden text must not appear in any journal:"; for k in "SYSTEM PROMPT must never appear" "rolled back the request" "the answer was cut off"; do for f in cand base; do echo "   $f contains '$k': $(grep -c "$k" $OUT/$f.json)"; done; done
echo "=== CONTROLS (mutations on the candidate; each must change the probe output) ==="
mut() { # NAME FILE SED
  sed -i "$3" "$ROOT/$2"; if git diff --quiet -- "$2"; then echo "  [$1] MUTATION DID NOT APPLY"; return; fi
  run $1 >/dev/null; if cmp -s $OUT/$1.json $OUT/cand.json; then echo "  [$1] NOT DETECTED (output unchanged)"; else
    node -e 'const a=JSON.parse(require("fs").readFileSync(process.argv[1])),b=JSON.parse(require("fs").readFileSync(process.argv[2]));const k=Object.keys(a).filter(k=>k!=="switch")[0];console.log("  ['$1'] DETECTED: rendered",b[k].rendered,"->",a[k].rendered,", omitted",b[k].omitted,"->",a[k].omitted,", bytes",b[k].bytes,"->",a[k].bytes)' $OUT/$1.json $OUT/cand.json; fi
  git checkout -- "$2"
}
mut M1-recovery-label $J 's/case LLM_REQUEST_RECOVERY_TRACE_TYPE:/case "llm_request_recoveryX":/'
mut M2-output-limit-label-removed $J '/case OUTPUT_LIMIT_RECOVERY_TRACE_TYPE:/d'
mut M3-system-instruction-label $J 's/case SYSTEM_INSTRUCTION_TRACE_TYPE:/case "system_instructionX":/'
mut M4-core-constant-value $C "s/'llm_request_recovery'/'llm_request_recoveryX'/"
