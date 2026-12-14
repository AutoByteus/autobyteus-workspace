set -u
# The new helper cases against the BASE helper (old option name), the seam test and the whole named set at the base. Returns to HEAD on exit.
BASE=1100d70291c82896d3e051a2c9c9ba0439d86be2; HEADSHA=c99476756515eceb44732f53150971c1d4168a02
K=autobyteus-ts; T=$K/tests/unit
HT=$T/utils/gemini-helper.test.ts; ET=$T/llm/api/llm-endpoint-requests.test.ts; ST=$T/llm/api/gemini-llm-helper-transport.test.ts
back() { git checkout -q -- $K/tests 2>/dev/null; git clean -fdq -- $K/tests 2>/dev/null; git checkout -q --detach $HEADSHA; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
trap back EXIT
git checkout -q --detach $BASE; echo "detached at $(git rev-parse HEAD) (the base)"
NAMED="tests/unit/utils/gemini-helper.test.ts tests/unit/llm/api/llm-endpoint-requests.test.ts tests/unit/llm/api/gemini-llm.test.ts tests/unit/llm/api/compaction-single-attempt-transport.test.ts tests/unit/secrets/vault-module-graph.test.ts tests/unit/multimedia/audio/api/gemini-audio-client.test.ts tests/unit/multimedia/audio/audio-client-factory.test.ts tests/unit/multimedia/image/api/gemini-image-client.test.ts tests/unit/multimedia/image/image-client-factory.test.ts tests/unit/multimedia/video/api/gemini-video-client.test.ts tests/unit/multimedia/video/video-client-factory.test.ts"
echo "=== P1: the base's own tests, the 11 named files at the base (control: the base-side count to compare)"
pnpm -C $K exec vitest run $NAMED --no-watch --reporter=verbose > $TMPDIR/p1.out 2>&1; echo "exit $?"; grep -E "^\s*(Test Files|Tests)\s" $TMPDIR/p1.out
grep -E "^\s*(✓|×|↓) " $TMPDIR/p1.out | sed -E 's/ [0-9]+ms$//' | sort > $TMPDIR/names-base.txt; echo "test lines at base: $(wc -l < $TMPDIR/names-base.txt)"
echo "=== P2: HEAD's new helper cases against the BASE helper (old option 'endpoint'); the option name mapped, nothing else changed"
git show $HEADSHA:$HT > $HT; git show $HEADSHA:$ET > $ET
python3 - <<'PY'
import re
p='autobyteus-ts/tests/unit/utils/gemini-helper.test.ts'
s=open(p).read(); o=s
s=re.sub(r"^(\s+)\{ (singleAttempt: (?:true|false), )?baseUrl: (RELAY|undefined|'') \},$", lambda m: f"{m.group(1)}{{ {m.group(2) or ''}endpoint: " + ("undefined" if m.group(3)=="undefined" else "{ baseUrl: "+m.group(3)+" }") + " },", s, flags=re.M)
s=s.replace("resolver, { baseUrl: RELAY })","resolver, { endpoint: { baseUrl: RELAY } })").replace("resolver, { baseUrl: '' })","resolver, { endpoint: { baseUrl: '' } })")
open(p,'w').write(s)
import difflib
print("--- the mapping applied to HEAD's helper test (only the transport arguments change):")
for l in difflib.unified_diff(o.splitlines(), s.splitlines(), lineterm='', n=0):
    if l[:1] in '+-' and not l.startswith(('+++','---')): print(l)
PY
echo "remaining 'baseUrl:' on a transport argument line (must be 0): $(grep -c -E '^\s+\{ (singleAttempt: (true|false), )?baseUrl:' $HT)"
pnpm -C $K exec vitest run tests/unit/utils/gemini-helper.test.ts tests/unit/llm/api/llm-endpoint-requests.test.ts --no-watch --reporter=verbose > $TMPDIR/p2.out 2>&1; echo "exit $?"
grep -E "^\s*(Test Files|Tests)\s" $TMPDIR/p2.out
grep -E "(transport: a base URL|base URL|base ending in a slash|empty base)" $TMPDIR/p2.out | sed -E 's/ [0-9]+ms$//' | cut -c1-200
git checkout -q -- $K/tests
echo "=== P3: HEAD's seam test at the BASE (GeminiLLM passes 'endpoint' there, not 'baseUrl'): informational, expected to fail where it reads the address"
git show $HEADSHA:$ST > $ST
pnpm -C $K exec vitest run tests/unit/llm/api/gemini-llm-helper-transport.test.ts --no-watch --reporter=verbose > $TMPDIR/p3.out 2>&1; echo "exit $?"
grep -E "^\s*(Test Files|Tests)\s|^\s*(✓|×) " $TMPDIR/p3.out | sed -E 's/ [0-9]+ms$//' | cut -c1-200
rm -f $ST; git checkout -q -- $K/tests
cp $TMPDIR/names-base.txt /tmp/api105r10/gate/names-base.txt 2>/dev/null || true
