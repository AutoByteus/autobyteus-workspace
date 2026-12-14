set -eu
cd autobyteus-server-ts
cp /tmp/api98r4/probes/built-probe.mjs /tmp/api98r4/probes/sentinel-register.mjs /tmp/api98r4/probes/sentinel-hooks.mjs .
CTL=dist/agent-memory/store/external-runtime-memory-writer.base-control.js
trap 'rm -f built-probe.mjs sentinel-register.mjs sentinel-hooks.mjs "$CTL"' EXIT
python3 -I - <<'PY'
# a control copy of the BUILT writer that builds the id the way the base writer did: its own template and node:crypto
src = open('dist/agent-memory/store/external-runtime-memory-writer.js').read()
assert 'id: input.id ?? createRawTraceId()' in src
ctl = src.replace('id: input.id ?? createRawTraceId()', 'id: input.id ?? `rt_${Date.now()}_${randomUUID()}`')
ctl = 'import { randomUUID } from "node:crypto";\n' + ctl
open('dist/agent-memory/store/external-runtime-memory-writer.base-control.js', 'w').write(ctl)
print('control writer written: base-style template + node:crypto randomUUID')
PY
echo "--- sentinel probe on the CONTROL writer: it must FAIL (the id does not come from the owner's export)"
rc=0; WRITER_FILE="$CTL" SENTINEL=1 node --import ./sentinel-register.mjs built-probe.mjs || rc=$?
echo "control probe exit $rc"
test "$rc" != 0 && echo "CONTROL OK: the sentinel probe tells a writer with its own template from the candidate"
echo "--- the same probe on the CANDIDATE writer: it must PASS"
SENTINEL=1 node --import ./sentinel-register.mjs built-probe.mjs
echo "--- normal-mode behavior checks 2-6 on the CONTROL writer (compiled-text check skipped): a black-box check does not tell it from the candidate"
WRITER_FILE="$CTL" SKIP_TEXT=1 node built-probe.mjs
