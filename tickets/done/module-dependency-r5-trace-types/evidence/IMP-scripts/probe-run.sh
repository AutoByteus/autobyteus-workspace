#!/bin/sh
# Copy the probe in, run it, remove it; the output file holds the rendered bytes.
set -u
probe=autobyteus-server-ts/tests/agent-work-journal/zz-r5-journal-probe.test.ts
cp "$D/journal-probe.test.ts" "$probe"
rc=0
env PROBE_OUT="$OUT" pnpm -C autobyteus-server-ts exec vitest run tests/agent-work-journal/zz-r5-journal-probe.test.ts --no-watch || rc=$?
rm -f "$probe"
echo "probe file removed: $([ -e "$probe" ] && echo NO || echo yes)"
echo "output: $OUT ($(wc -c < "$OUT" 2>/dev/null || echo 0) bytes) sha256 $(sha256sum "$OUT" 2>/dev/null | cut -c1-64)"
exit $rc
