set -u
p=autobyteus-server-ts/tests/zz-api07-probe.ts
trap 'rm -f "$p"; echo "probe removed; untracked probe files: $(git status --porcelain | grep -c zz-api07)"' EXIT
cat > "$p" <<'TS'
import type { ApplicationClient } from "@autobyteus/application-frontend-sdk";
import type * as computerScreen from "@autobyteus/application-frontend-sdk/computer-screen";
import type * as agentChat from "@autobyteus/application-frontend-sdk/agent-chat";
export type Api07Probe = [ApplicationClient, typeof computerScreen, typeof agentChat];
TS
echo "SDK dist present: $(find autobyteus-application-frontend-sdk/dist -type f | wc -l) files"
out=$TMPDIR/api07-trace.txt
cd autobyteus-server-ts
NODE_OPTIONS=--max-old-space-size=4096 pnpm exec tsc -p tsconfig.tests.json --traceResolution --listFiles 2>&1 | grep -E "application-frontend-sdk|zz-api07|error TS" > "$out"
echo "tsc pipeline status: ${PIPESTATUS[0]}"
echo "--- the three module names as resolved (trace lines for the probe file):"
grep -E "Module name '@autobyteus/application-frontend-sdk[^']*' was successfully resolved to" "$out" | sort | uniq -c | sort -rn | head -12
echo "--- files of the SDK in the program (from --listFiles): under src: $(grep -E '^/.*/autobyteus-application-frontend-sdk/src/.*\.ts$' "$out" | wc -l); under dist: $(grep -E '^/.*/autobyteus-application-frontend-sdk/dist/' "$out" | wc -l)"
echo "--- SDK src files in the program that the probe entries reach:"
grep -E '^/.*/autobyteus-application-frontend-sdk/src/(index|computer-screen|novnc|agent-chat/index)\.(d\.)?ts$' "$out"
echo "--- any resolution to a dist path:"; grep -cE "resolved to '[^']*autobyteus-application-frontend-sdk/dist" "$out" || true
echo "--- errors mentioning the SDK, the probe or the client (all other errors are the 848 baseline test-file errors):"
grep -E "error TS" "$out" | grep -E "zz-api07|application-frontend-sdk|graphql-client" | cut -c1-260
