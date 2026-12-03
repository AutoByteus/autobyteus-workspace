# autobyteus-725 Round C, DEC-C2: TEMPORARY log-only diagnostics for RC-12's run (a delegated Team copy on beta that
# stays up). NEVER COMMITTED. Extends Round A's tickets/done/small-reds-725/evidence/A1-apply-diagnostics.py.
#
# What it logs (prefix "[725-RC12]", ISO time on every line):
#   - each Team event the Team idle schedule sees: member (agentRunId, address), event, status, task id and status,
#     and the running background-task count (per member and in total) as the schedule saw it;
#   - each ARM / CANCEL / FIRE / FIRE-RESULT of both idle owners (Team copy and agent copy), with the grace period;
#   - on a fire, the quiet chain: the root's skip reason, the Team manager's skip reason, which member answered not quiet,
#     and inside that member's AgentRun which guard refused: input-dispatch, interrupt, active-turn, pending-command,
#     running-tasks, admission (plus construction / readiness / activation / an attempt already in flight).
# The lines use console.warn: beta runs at LOG_LEVEL=WARN in the two-server file (its L290/L296; only alpha is INFO),
# so console.info lines never reach beta's log (found in R1, 2026-12-03).
# Behavior is unchanged: every edit only adds console.info, and the AgentRun guard keeps its order (admission is asked
# last, only when no other guard refused, as before).
#
# Usage:  python3 -I RC12-apply-diagnostics.py <autobyteus-server-ts dir>     (then build the server)
# Revert: git -C <autobyteus-server-ts dir> checkout -- <the PATHS printed below>  (none of them has other changes)
# Every anchor must match exactly once (count given), so a moved anchor fails loudly instead of patching the wrong place.
import sys

root = sys.argv[1]
NOW = "${new Date().toISOString()}"

def patch(rel, pairs):
    path = f"{root}/{rel}"
    s = open(path).read()
    for old, new, count in pairs:
        assert s.count(old) == count, (rel, s.count(old), old[:80])
        s = s.replace(old, new)
    open(path, "w").write(s)
    print("patched", rel)

# --- The Team copy's idle owner -------------------------------------------------------------------------------
patch("src/agent-team-execution/services/delegated-team-idle-shutdown.ts", [
    ("  private readonly reference: Readonly<{ teamRunId: string }>;\n",
     "  private readonly reference: Readonly<{ teamRunId: string }>;\n"
     "  private readonly diagRunning = new Map<string, Set<string>>();\n", 1),
    ("      onFire: () => { void options.shutDownIfQuiet().catch(",
     f"      onFire: () => {{ console.warn(`[725-RC12] {NOW} team ${{options.teamRunId}} FIRE`); void options.shutDownIfQuiet()"
     f".then((stopped) => console.warn(`[725-RC12] {NOW} team ${{options.teamRunId}} FIRE-RESULT stopped=${{stopped}}`)).catch(", 1),
    ("    if (event.eventSourceType !== TeamRunEventSourceType.AGENT) return;\n",
     "    if (event.eventSourceType !== TeamRunEventSourceType.AGENT) return;\n"
     "    if (event.payload.eventType === \"AGENT_STATUS\" || event.payload.eventType === \"BACKGROUND_TASK_UPDATED\") {\n"
     "      const d = event.payload.details as unknown as Record<string, unknown>;\n"
     "      const x = event.execution as unknown as Record<string, unknown>;\n"
     "      const member = String(x.agentRunId ?? \"?\");\n"
     "      if (event.payload.eventType === \"BACKGROUND_TASK_UPDATED\") {\n"
     "        const set = this.diagRunning.get(member) ?? new Set<string>();\n"
     "        if (d.status === \"running\") set.add(String(d.taskId)); else set.delete(String(d.taskId));\n"
     "        this.diagRunning.set(member, set);\n"
     "      }\n"
     "      const total = [...this.diagRunning.values()].reduce((n, s) => n + s.size, 0);\n"
     f"      console.warn(`[725-RC12] {NOW} team ${{this.options.teamRunId}} EVENT ${{event.payload.eventType}} member=${{member}} "
     "address=${String(x.memberAddress ?? \"?\")} status=${String(d.status)}"
     "${event.payload.eventType === \"BACKGROUND_TASK_UPDATED\" ? ` task=${String(d.taskId)}` : \"\"} "
     "running-tasks member=${this.diagRunning.get(member)?.size ?? 0} total=${total}`);\n"
     "    }\n", 1),
    ("      if (status === \"running\" || status === \"initializing\") this.schedule.cancel(this.reference);\n",
     f"      if (status === \"running\" || status === \"initializing\") {{ console.warn(`[725-RC12] {NOW} team ${{this.options.teamRunId}} CANCEL (${{status}})`); this.schedule.cancel(this.reference); }}\n", 1),
    ("  private arm(): void { this.schedule.arm(this.reference); }\n",
     f"  private arm(): void {{ console.warn(`[725-RC12] {NOW} team ${{this.options.teamRunId}} ARM grace=${{(this.options.gracePeriodMs ?? resolveTaskExecutionIdleShutdownGraceMs)()}}ms`); this.schedule.arm(this.reference); }}\n", 1),
])

# --- The agent copy's idle owner (both owners get the DEC-C1 rules) ----------------------------------------------
patch("src/standalone-agent-run-root/services/delegated-run-idle-shutdown.ts", [
    ("      onFire: () => { void options.runInGate(() => this.shutDownIfQuiet()).catch(",
     f"      onFire: () => {{ console.warn(`[725-RC12] {NOW} agent ${{options.agentRunId}} FIRE`); void options.runInGate(() => this.shutDownIfQuiet()).catch(", 1),
    ("    this.unsubscribe = run.subscribeToEvents((event) => {\n",
     "    this.unsubscribe = run.subscribeToEvents((event) => {\n"
     "      if (event.eventType === AgentRunEventType.AGENT_STATUS || event.eventType === AgentRunEventType.BACKGROUND_TASK_UPDATED) {\n"
     "        const p = event.payload as Record<string, unknown>;\n"
     f"        console.warn(`[725-RC12] {NOW} agent ${{this.options.agentRunId}} EVENT ${{event.eventType}} status=${{String(p.status)}}"
     "${event.eventType === AgentRunEventType.BACKGROUND_TASK_UPDATED ? ` task=${String(p.task_id)}` : \"\"}`);\n"
     "      }\n", 1),
    ("this.schedule.cancel(this.reference);\n        else",
     f"{{ console.warn(`[725-RC12] {NOW} agent ${{this.options.agentRunId}} CANCEL (${{status}})`); this.schedule.cancel(this.reference); }}\n        else", 1),
    ("this.schedule.arm(this.reference);", "this.diagArm();", 3),
    ("  private get reference() {",
     f"  private diagArm(): void {{ console.warn(`[725-RC12] {NOW} agent ${{this.options.agentRunId}} ARM grace=${{(this.options.gracePeriodMs ?? resolveTaskExecutionIdleShutdownGraceMs)()}}ms`); this.schedule.arm(this.reference); }}\n\n"
     "  private get reference() {", 1),
    ("    if (!prepared) return;\n",
     f"    console.warn(`[725-RC12] {NOW} agent ${{this.options.agentRunId}} FIRE-RESULT prepared=${{Boolean(prepared)}}`);\n"
     "    if (!prepared) return;\n", 1),
    ("    if (!result.accepted) console.warn(",
     f"    console.warn(`[725-RC12] {NOW} agent ${{this.options.agentRunId}} FIRE-FINISH accepted=${{result.accepted}}`);\n"
     "    if (!result.accepted) console.warn(", 1),
])

# --- The quiet chain: root Team -> Team manager -> member handles -> AgentRunManager -> AgentRun guard -----------
patch("src/agent-team-execution/domain/root-team-run.ts", [
    ("    if (this.termination || !this.isAdmitting()) return false;\n    const quiet = await this.materializationGate.run(async () => {\n"
     "      const prepared = await this.options.rootRun.tryPrepareTerminationIfQuiescent();\n",
     f"    if (this.termination || !this.isAdmitting()) {{ console.warn(`[725-RC12] {NOW} team ${{this.teamRunId}} QUIET-CHECK skipped termination=${{Boolean(this.termination)}} admitting=${{this.isAdmitting()}}`); return false; }}\n"
     "    const quiet = await this.materializationGate.run(async () => {\n"
     "      const prepared = await this.options.rootRun.tryPrepareTerminationIfQuiescent();\n"
     f"      console.warn(`[725-RC12] {NOW} team ${{this.teamRunId}} QUIET-CHECK prepared=${{Boolean(prepared)}} leaves=${{JSON.stringify(this.getLeafAgentStatusSnapshots())}}`);\n", 1),
])

patch("src/agent-team-execution/local/flat-team-execution-manager.ts", [
    ("    if (this.preparingTermination || this.lifecycle !== \"active\") return null;\n    this.lifecycle = \"quiescing\";\n",
     f"    if (this.preparingTermination || this.lifecycle !== \"active\") {{ console.warn(`[725-RC12] {NOW} team-manager QUIET-CHECK skipped preparing=${{Boolean(this.preparingTermination)}} lifecycle=${{this.lifecycle}}`); return null; }}\n"
     "    this.lifecycle = \"quiescing\";\n", 1),
    ("        if (!local) return this.cancelDeferredPreparation(locals);\n        locals.push(local);\n",
     f"        if (!local) {{ console.warn(`[725-RC12] {NOW} team-manager QUIET-CHECK member=${{handle.context.agentRunId}} NOT QUIET`); return this.cancelDeferredPreparation(locals); }}\n"
     "        locals.push(local);\n", 1),
])

patch("src/agent-team-execution/local/flat-team-agent-execution-handle.ts", [
    ("  async tryPrepareTerminationIfQuiescent(): Promise<PreparedLocalExecutionTermination | null> {\n    if (this.construction) return null;\n",
     "  async tryPrepareTerminationIfQuiescent(): Promise<PreparedLocalExecutionTermination | null> {\n"
     f"    if (this.construction) {{ console.warn(`[725-RC12] {NOW} member ${{this.context.agentRunId}} QUIET-GUARD refused construction`); return null; }}\n", 1),
])

patch("src/agent-collaboration/execution/backends/configured-agent-execution-handle.ts", [
    ("    if (this.readinessAttempt && this.readinessAttempt !== this.settledReadiness) return null;\n    const run = this.agentRun;\n"
     "    if (!run) return this.activationOperation ? null : completedLocalTermination(() => this.dispose());\n",
     f"    if (this.readinessAttempt && this.readinessAttempt !== this.settledReadiness) {{ console.warn(`[725-RC12] {NOW} member ${{this.identity.agentRunId}} QUIET-GUARD refused readiness`); return null; }}\n"
     "    const run = this.agentRun;\n"
     f"    if (!run && this.activationOperation) console.warn(`[725-RC12] {NOW} member ${{this.identity.agentRunId}} QUIET-GUARD refused activation`);\n"
     "    if (!run) return this.activationOperation ? null : completedLocalTermination(() => this.dispose());\n", 1),
])

patch("src/agent-execution/services/agent-run-manager.ts", [
    ("    if (existing || this.quiescentTerminationAttempts.has(expectedRun)) return null;\n",
     f"    if (existing || this.quiescentTerminationAttempts.has(expectedRun)) {{ console.warn(`[725-RC12] {NOW} agent ${{expectedRun.runId}} QUIET-GUARD refused manager existing=${{Boolean(existing)}} attempt-in-flight=${{this.quiescentTerminationAttempts.has(expectedRun)}}`); return null; }}\n", 1),
])

patch("src/agent-execution/domain/agent-run-termination.ts", [
    ("    if (this.preparing) return Promise.resolve(null);\n    if (this.tryingQuiescent) return this.tryingQuiescent;\n",
     f"    if (this.preparing) {{ console.warn(`[725-RC12] {NOW} agent ${{this.options.runId}} QUIET-GUARD refused preparing`); return Promise.resolve(null); }}\n"
     "    if (this.tryingQuiescent) return this.tryingQuiescent;\n", 1),
    ("      if (this.options.inputDispatch.active() || this.options.interruptState.hasActiveReservation\n"
     "        || this.options.lifecycleState.activeTurn.kind !== \"NONE\" || this.options.lifecycleState.hasPendingCommand\n"
     "        // Idle shutdown only: a running background task is still work (DONE and root stop do not ask).\n"
     "        || runningBackgroundTaskCount(this.options.backend.backgroundTaskInspection) > 0\n"
     "        || !this.options.inputAdmissionState.tryQuiesceIfAlreadyQuiescent()) return null;\n",
     "      const diagReasons: string[] = [];\n"
     "      if (this.options.inputDispatch.active()) diagReasons.push(\"input-dispatch\");\n"
     "      if (this.options.interruptState.hasActiveReservation) diagReasons.push(\"interrupt\");\n"
     "      if (this.options.lifecycleState.activeTurn.kind !== \"NONE\") diagReasons.push(`active-turn:${this.options.lifecycleState.activeTurn.kind}`);\n"
     "      if (this.options.lifecycleState.hasPendingCommand) diagReasons.push(\"pending-command\");\n"
     "      // Idle shutdown only: a running background task is still work (DONE and root stop do not ask).\n"
     "      const diagRunningTasks = runningBackgroundTaskCount(this.options.backend.backgroundTaskInspection);\n"
     "      if (diagRunningTasks > 0) diagReasons.push(`running-tasks:${diagRunningTasks}`);\n"
     "      if (diagReasons.length === 0 && !this.options.inputAdmissionState.tryQuiesceIfAlreadyQuiescent()) diagReasons.push(\"admission\");\n"
     f"      console.warn(`[725-RC12] {NOW} agent ${{this.options.runId}} QUIET-GUARD ${{diagReasons.length ? `refused ${{diagReasons.join(\",\")}}` : \"quiet\"}}`);\n"
     "      if (diagReasons.length) return null;\n", 1),
])

print("PATHS: src/agent-team-execution/services/delegated-team-idle-shutdown.ts"
      " src/standalone-agent-run-root/services/delegated-run-idle-shutdown.ts"
      " src/agent-team-execution/domain/root-team-run.ts"
      " src/agent-team-execution/local/flat-team-execution-manager.ts"
      " src/agent-team-execution/local/flat-team-agent-execution-handle.ts"
      " src/agent-collaboration/execution/backends/configured-agent-execution-handle.ts"
      " src/agent-execution/services/agent-run-manager.ts"
      " src/agent-execution/domain/agent-run-termination.ts")
