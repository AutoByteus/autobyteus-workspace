#!/bin/sh
# UC-002: how the tests project resolves the SDK package names when the SDK dist exists.
cd autobyteus-server-ts || exit 2
raw="$D/trace.raw"
NODE_OPTIONS=--max-old-space-size=4096 pnpm exec tsc -p tsconfig.tests.json --listFilesOnly --traceResolution > "$raw" 2>&1
echo "tsc exit: $?  (raw output $(wc -l < "$raw") lines, not kept)"
echo "SDK dist present: $(ls -d ../autobyteus-application-frontend-sdk/dist 2>&1)"
echo "--- resolution of the SDK package names (all lines naming the SDK package, resolved results only):"
grep -E "Module name '@autobyteus/application-frontend-sdk(/[a-z-]+)?' was (successfully|not successfully) resolved" "$raw" | sed -E 's/^\s+//' | sort | uniq -c
echo "--- files of the program under the SDK:"
echo "src files: $(grep -c '/autobyteus-application-frontend-sdk/src/' "$raw")"
echo "dist files: $(grep -c '/autobyteus-application-frontend-sdk/dist/' "$raw")"
grep -E '^/.*/autobyteus-application-frontend-sdk/(src|dist)/(index|computer-screen)\.' "$raw" | sed "s|$PWD/..|<repo>|" | sort -u
