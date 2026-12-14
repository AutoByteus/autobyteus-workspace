#!/bin/sh
# Supplementary: do all three mapped SDK entries resolve (and what does reaching the other two cost)? Temporary file, removed afterwards.
f=autobyteus-server-ts/tests/unit/zz-sdk-entry-probe.ts
cat > "$f" <<'TS'
import type { ApplicationClient } from "@autobyteus/application-frontend-sdk";
import * as screen from "@autobyteus/application-frontend-sdk/computer-screen";
import * as chat from "@autobyteus/application-frontend-sdk/agent-chat";
export const probe = [screen, chat] as const;
export type ProbeClient = ApplicationClient;
TS
echo "--- temporary probe file (never committed):"; cat "$f"
cd autobyteus-server-ts || exit 2
raw="$D/entries.raw"
NODE_OPTIONS=--max-old-space-size=4096 pnpm exec tsc -p tsconfig.tests.json --listFilesOnly --traceResolution > "$raw" 2>&1
echo "--- resolution of the three entries (tsc exit $?):"
grep -E "Module name '@autobyteus/application-frontend-sdk(/[a-z-]+)?' was (successfully|not successfully) resolved" "$raw" | sed -E 's/^\s+//; s|/tmp/[^ ]*/fresh/|<clone>/|g' | sort | uniq -c
echo "--- full check of the tests project with the probe file (errors that name the probe file or the SDK sources):"
rc=0
NODE_OPTIONS=--max-old-space-size=4096 pnpm exec tsc -p tsconfig.tests.json --noEmit > "$D/entries.check" 2>&1 || rc=$?
echo "tsc exit: $rc; total error lines: $(grep -c 'error TS' "$D/entries.check")"
grep -E "zz-sdk-entry-probe|autobyteus-application-frontend-sdk/" "$D/entries.check" | cut -c1-300 | head -20
echo "(lines naming the probe or the SDK: $(grep -cE 'zz-sdk-entry-probe|autobyteus-application-frontend-sdk/' "$D/entries.check"))"
cd ..
rm -f "$f"
echo "--- probe removed:"; git status --porcelain --untracked-files=all -- autobyteus-server-ts/tests | head -3; echo "(empty above = tree clean for tests/)"
exit 0
