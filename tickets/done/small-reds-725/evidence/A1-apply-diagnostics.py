# autobyteus-725 A1: TEMPORARY log-only diagnostics for RC-12 (beta's remote Team idle schedule). Never committed.
# Apply before the A1 build; revert with `git checkout -- <the two paths>` (neither file has other changes).
# Usage: python3 -I apply-a1-diagnostics.py <autobyteus-server-ts dir>
import sys

root = sys.argv[1]

def patch(rel, pairs):
    path = f"{root}/{rel}"
    s = open(path).read()
    for old, new in pairs:
        assert s.count(old) == 1, (rel, old[:60])
        s = s.replace(old, new)
    open(path, "w").write(s)
    print("patched", rel)

patch("src/agent-team-execution/services/delegated-team-idle-shutdown.ts", [
    ("      onFire: () => { void options.shutDownIfQuiet().catch(",
     "      onFire: () => { console.info(`[725-DIAG] team ${options.teamRunId} FIRE at ${Date.now()}`); void options.shutDownIfQuiet()"
     ".then((stopped) => console.info(`[725-DIAG] team ${options.teamRunId} FIRE-RESULT stopped=${stopped} at ${Date.now()}`)).catch("),
    ("    if (event.eventSourceType !== TeamRunEventSourceType.AGENT) return;\n",
     "    if (event.eventSourceType !== TeamRunEventSourceType.AGENT) return;\n"
     "    if (event.payload.eventType === \"AGENT_STATUS\" || event.payload.eventType === \"BACKGROUND_TASK_UPDATED\") {\n"
     "      const p = event.payload as unknown as Record<string, unknown>;\n"
     "      console.info(`[725-DIAG] team ${this.options.teamRunId} EVENT ${p.eventType} agent=${String(p.agentRunId ?? p.memberRunId ?? \"?\")} "
     "details=${JSON.stringify(p.details)} at ${Date.now()}`);\n"
     "    }\n"),
])

patch("src/agent-team-execution/domain/root-team-run.ts", [
    ("    if (this.termination || !this.isAdmitting()) return false;\n    const quiet = await this.materializationGate.run(async () => {\n"
     "      const prepared = await this.options.rootRun.tryPrepareTerminationIfQuiescent();\n",
     "    if (this.termination || !this.isAdmitting()) { console.info(`[725-DIAG] team ${this.teamRunId} QUIET-CHECK skipped termination=${Boolean(this.termination)} admitting=${this.isAdmitting()}`); return false; }\n"
     "    const quiet = await this.materializationGate.run(async () => {\n"
     "      const prepared = await this.options.rootRun.tryPrepareTerminationIfQuiescent();\n"
     "      console.info(`[725-DIAG] team ${this.teamRunId} QUIET-CHECK prepared=${Boolean(prepared)} leaves=${JSON.stringify(this.getLeafAgentStatusSnapshots())}`);\n"),
])
