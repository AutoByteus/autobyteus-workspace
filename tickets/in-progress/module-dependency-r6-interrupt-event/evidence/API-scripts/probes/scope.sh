set -u
BASE=64ff07346de643917c4cc99997f19f278c03044e
echo "=== files that differ from the base, outside tickets (name-status):"
git diff --name-status $BASE HEAD -- . ':!tickets'
echo "files in that diff: $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l)"
echo "=== diff"
git diff $BASE HEAD -- . ':!tickets' ':!autobyteus-server-ts/tests'
echo "=== the new test (added file, not shown above)"
git diff --stat $BASE HEAD -- autobyteus-server-ts/tests
echo "=== unchanged: existing tests, snapshots, package/tsconfig/scripts, workflows, web, frozen migrations, event class, status files (diff names must be empty except the one new test)"
echo "tests changed other than the new test: $(git diff --name-status $BASE HEAD -- 'autobyteus-ts/tests' 'autobyteus-server-ts/tests' test-support | grep -vc 'native-interrupted-tool-result-agreement.test.ts' || true)"
git diff --name-only $BASE HEAD -- '*.snap' '*package.json' '*tsconfig*.json' 'pnpm-lock.yaml' 'pnpm-workspace.yaml' '.github' 'scripts' 'autobyteus-web' 'autobyteus-server-ts/src/app-data-migrations' 'autobyteus-ts/src/agent/events' 'autobyteus-ts/src/agent/status' 'autobyteus-server-ts/src/run-history' 'autobyteus-server-ts/src/agent-work-journal' | sed 's/^/  CHANGED: /'; echo "  (end of the unchanged-files check)"
echo "=== the new core module: imports $(grep -c '^import' autobyteus-ts/src/memory/turn-interruption-trace.ts), exports $(grep -c '^export' autobyteus-ts/src/memory/turn-interruption-trace.ts), annotated const: $(grep -cE 'export const [A-Z_]+ *:' autobyteus-ts/src/memory/turn-interruption-trace.ts)"
echo "sibling for shape: $(grep -hE '^export const OPERATION_BOUNDARY_TRACE_TYPE' autobyteus-ts/src/memory/operation-boundary-trace.ts)"
echo "=== the new test spells no source-event value and imports no constant:"
T=autobyteus-server-ts/tests/unit/agent-memory/native-interrupted-tool-result-agreement.test.ts
echo "  quoted values: $(grep -cE "[\"']AgentTurnInterruptedEvent[\"']" $T)  imports of turn-interruption-trace: $(grep -c 'turn-interruption-trace' $T)  imports of AGENT_TURN_INTERRUPTED_SOURCE_EVENT: $(grep -c 'AGENT_TURN_INTERRUPTED_SOURCE_EVENT' $T)"
