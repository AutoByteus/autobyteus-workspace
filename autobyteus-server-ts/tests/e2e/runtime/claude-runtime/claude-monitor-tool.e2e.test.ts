/**
 * Live E2E (autobyteus-622): Claude's built-in Monitor and TaskStop in an AutoByteus run.
 *
 * Stack: real Claude CLI + Agent SDK -> ClaudeSession -> ClaudeAgentRunBackend -> AgentRun -> agent WebSocket, with
 * the session options AutoByteus builds (`ClaudeSdkClient`: the `tools` list).
 *
 * Cases (per installed CLI, haiku, a few cents each):
 *   MON-01 (AC-002, AC-004)  A monitor on a short script (three ticks): the Monitor call succeeds (no "No such tool
 *          available"); the run's background task shows running with the script as its command, and the run counts
 *          one running background task while the monitor runs; each event wakes the agent on a turn the CLI starts
 *          itself, and its replies show the ticks; the task ends completed and the count returns to 0.
 *   MON-02 (AC-003)  A monitor on an endless script, then TaskStop on it: the TaskStop call succeeds and the task shows
 *          stopped.
 *   MON-03 (AC-002 alternate, REQ-005)  Auto-execute off: a monitor on a script that writes a file asks for approval
 *          first, as Bash does, and nothing runs until it is approved; then the monitor runs. The Claude CLI's own
 *          permission rules let commands made only of read-only programs (`sleep`, `echo`) through without asking, for
 *          Bash and Monitor alike, so the script writes a file. TaskStop then stops it, through the same approval when
 *          the CLI asks for one, and the task shows stopped.
 * Monitor is gated by Anthropic (flag `tengu_amber_sentinel`): when the account does not get it, the CLI leaves it out
 * of the session's tools. Each case then fails and says so; it never passes without Monitor.
 *
 * Optional CLAUDE_MONITOR_E2E_EVIDENCE_DIR keeps per-case JSON (offered tools, tool calls, task snapshots, running
 * counts, notices, turn count).
 *
 * Gate: RUN_CLAUDE_E2E=1 and a signed-in `claude` CLI (the server's default auth). Run with a clean environment that
 * keeps the real HOME, USER and LOGNAME:
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" RUN_CLAUDE_E2E=1 \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/claude-runtime/claude-monitor-tool.e2e.test.ts --no-watch
 */
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClaudeSession } from "../../../../src/agent-execution/backends/claude/session/claude-session.js";
import { resolveClaudeCliExecutableCandidates } from "../../../helpers/claude-cli-executable-candidates.js";
import {
  LIVE_CLAUDE_TURN_TIMEOUT_MS,
  assistantTextSince,
  closeClaudeLiveAgentHarness,
  createClaudeLiveAgentHarness,
  findProcessIds,
  useStandaloneClaudeCli,
  waitForCondition,
  waitForStreamMessage,
  type ClaudeLiveAgentHarness,
  type StreamMessage,
} from "../../helpers/claude-live-agent-harness.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";

const cliCandidates = resolveClaudeCliExecutableCandidates();
const EVIDENCE_DIR = process.env.CLAUDE_MONITOR_E2E_EVIDENCE_DIR?.trim() || null;
const describeLiveClaudeRuntime =
  process.env.RUN_CLAUDE_E2E === "1" && cliCandidates.length > 0 ? describe : describe.skip;
const cases = cliCandidates.map((candidate) => [candidate.label, candidate] as const);

type BackgroundTaskSnapshot = {
  task_id: string;
  kind: string;
  command: string | null;
  status: string;
  end_reason: string | null;
};

const isType = (type: string) => (message: StreamMessage) => message.type === type;
const taskSnapshots = (harness: ClaudeLiveAgentHarness): BackgroundTaskSnapshot[] =>
  harness.messages.filter(isType("BACKGROUND_TASK_UPDATED")).map((message) => message.payload as unknown as BackgroundTaskSnapshot);
const snapshotsOf = (harness: ClaudeLiveAgentHarness, taskId: string) =>
  taskSnapshots(harness).filter((snapshot) => snapshot.task_id === taskId);
const statusPath = (snapshots: readonly BackgroundTaskSnapshot[]): string[] =>
  snapshots.map((snapshot) => snapshot.status).filter((status, index, all) => index === 0 || all[index - 1] !== status);
/** The run's running background task counts, from every AGENT_STATUS since `fromIndex`. */
const runningCounts = (harness: ClaudeLiveAgentHarness, fromIndex = 0): number[] =>
  harness.messages.slice(fromIndex).filter(isType("AGENT_STATUS"))
    .map((message) => Number(message.payload?.background_tasks_running));
const toolCalls = (harness: ClaudeLiveAgentHarness, toolName: string) =>
  harness.messages.filter((message) => message.type === "TOOL_EXECUTION_STARTED" && message.payload?.tool_name === toolName);

/** What a case saw, kept as evidence when CLAUDE_MONITOR_E2E_EVIDENCE_DIR is set. */
const keepEvidence = async (name: string, harness: ClaudeLiveAgentHarness, offeredTools: readonly string[][]) => {
  if (!EVIDENCE_DIR) return;
  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  const facts = {
    offeredTools: offeredTools.at(-1) ?? null,
    toolCalls: harness.messages.filter(isType("TOOL_EXECUTION_STARTED"))
      .map((message) => ({ tool: message.payload?.tool_name, arguments: message.payload?.arguments })),
    taskSnapshots: taskSnapshots(harness),
    runningCounts: runningCounts(harness),
    notices: harness.messages.filter(isType("SYSTEM_TASK_NOTIFICATION"))
      .map((message) => ({ sender: message.payload?.sender_id, content: message.payload?.content })),
    turnsCompleted: harness.messages.filter(isType("TURN_COMPLETED")).length,
    toolFailures: harness.messages.filter(isType("TOOL_EXECUTION_FAILED")).map((message) => message.payload),
    assistantText: assistantTextSince(harness),
  };
  await fs.writeFile(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(facts, null, 2)}\n`);
};

describeLiveClaudeRuntime("Claude runtime Monitor and TaskStop (live E2E)", () => {
  const cleanups: Array<() => Promise<void>> = [];
  /** The `tools` of every CLI `system/init` frame the sessions received: what Claude offers the model. */
  const offeredTools: string[][] = [];

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    offeredTools.length = 0;
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup().catch(() => undefined);
  });

  const startHarness = async (label: string, autoExecuteTools = true) => {
    const handleFrame = (ClaudeSession.prototype as unknown as { handleFrame: (frame: unknown) => Promise<void> }).handleFrame;
    vi.spyOn(ClaudeSession.prototype as unknown as { handleFrame: (frame: unknown) => Promise<void> }, "handleFrame")
      .mockImplementation(function (this: ClaudeSession, frame: unknown) {
        const record = frame as { type?: unknown; subtype?: unknown; tools?: unknown } | null;
        if (record?.type === "system" && record.subtype === "init" && Array.isArray(record.tools)) {
          offeredTools.push(record.tools.map(String));
        }
        return handleFrame.call(this, frame);
      });
    const workspaceRoot = await fs.mkdtemp(path.join(os.tmpdir(), `claude-monitor-${label}-`));
    cleanups.push(() => fs.rm(workspaceRoot, { recursive: true, force: true }));
    const harness = await createClaudeLiveAgentHarness({ runId: `claude-monitor-${label}-${randomUUID()}`, workspaceRoot, autoExecuteTools });
    cleanups.push(() => closeClaudeLiveAgentHarness(harness));
    return harness;
  };

  /** RSK-001: a case never passes without Monitor; it says why it fails instead. */
  const expectMonitorOffered = async () => {
    await waitForCondition(() => offeredTools.length > 0, "the Claude CLI's init frame", 60_000);
    const tools = offeredTools.at(-1)!;
    expect(tools, `Monitor is not among this Claude session's tools (${tools.join(", ")}): either AutoByteus does not `
      + "offer it, or Anthropic's flag tengu_amber_sentinel is off for this account. The case cannot run.").toContain("Monitor");
    expect(tools, "TaskStop is among this Claude session's tools").toContain("TaskStop");
  };

  it.each(cases)(
    "MON-01: a monitor's events wake the agent, its task runs with its command and is counted, then completes (%s)",
    async (_label, candidate) => {
      useStandaloneClaudeCli(candidate);
      const harness = await startHarness("events");
      const tag = `MON01_${randomUUID().slice(0, 8)}`;
      const script = `for i in 1 2 3; do echo ${tag} tick $i; sleep 3; done`;
      cleanups.push(async () => { for (const pid of findProcessIds(tag)) process.kill(pid, "SIGTERM"); });

      sendE2eSendMessageCommand(harness.socket, {
        content: [
          "Use the Monitor tool (not Bash) to watch the output of this exact command:",
          script,
          "Give it the description \"tick counter\". After it has started, reply only STARTED and end your turn.",
          "Each time you are notified of a new output line, reply with that line only.",
        ].join("\n"),
      });
      await expectMonitorOffered();
      const firstCompleted = await waitForStreamMessage(harness, isType("TURN_COMPLETED"), "the first TURN_COMPLETED");

      const monitorCall = toolCalls(harness, "Monitor")[0];
      expect(monitorCall, "the agent called Monitor").toBeDefined();
      const monitorCommand = String((monitorCall!.payload?.arguments as Record<string, unknown> | undefined)?.command ?? "");
      expect(monitorCommand).toContain(tag);
      expect(JSON.stringify(harness.messages)).not.toContain("No such tool available");
      expect(harness.messages.some((message) => message.type === "TOOL_EXECUTION_FAILED")).toBe(false);

      // REQ-002: the monitor is a background task of the run, with the monitored command.
      const running = taskSnapshots(harness).find((snapshot) => snapshot.status === "running");
      expect(running, "the monitor is listed as a running background task").toBeDefined();
      expect(running!.kind).toBe("shell");
      await waitForCondition(() => snapshotsOf(harness, running!.task_id).at(-1)?.command === monitorCommand,
        "the task with the monitored command", 15_000);
      // AC-004: while it runs, the run counts it.
      await waitForCondition(() => runningCounts(harness).some((count) => count >= 1), "AGENT_STATUS counting the monitor", 30_000);

      // REQ-003: the events wake the agent on turns the CLI starts itself; its replies show the ticks.
      await waitForCondition(() => harness.messages.slice(firstCompleted + 1).filter(isType("TURN_COMPLETED")).length >= 1,
        "a turn the CLI started for an event", LIVE_CLAUDE_TURN_TIMEOUT_MS);
      const completedIndex = await waitForStreamMessage(harness, (message) => message.type === "BACKGROUND_TASK_UPDATED"
        && message.payload?.task_id === running!.task_id && message.payload?.status === "completed",
        "the monitor task completed", { timeoutMs: LIVE_CLAUDE_TURN_TIMEOUT_MS });
      await waitForCondition(() => /tick 3/u.test(assistantTextSince(harness, firstCompleted)),
        "the agent's reply to the last event", LIVE_CLAUDE_TURN_TIMEOUT_MS);
      expect(assistantTextSince(harness, firstCompleted)).toMatch(/tick 1/u);
      // The stream's end also wakes the agent; that turn ends too.
      await waitForStreamMessage(harness, isType("TURN_COMPLETED"), "the turn after the stream ended",
        { fromIndex: completedIndex, timeoutMs: LIVE_CLAUDE_TURN_TIMEOUT_MS });
      const providerNotices = harness.messages.filter((message) => message.type === "SYSTEM_TASK_NOTIFICATION");
      expect(providerNotices.length, "the CLI-started turns are announced").toBeGreaterThan(0);

      expect(statusPath(snapshotsOf(harness, running!.task_id))).toEqual(["running", "completed"]);
      await waitForCondition(() => runningCounts(harness).at(-1) === 0, "the count back to 0", 30_000);
      expect(new Set(taskSnapshots(harness).map((snapshot) => snapshot.task_id))).toEqual(new Set([running!.task_id]));
      await keepEvidence(`MON-01-${_label}`, harness, offeredTools);
    },
    LIVE_CLAUDE_TURN_TIMEOUT_MS * 3,
  );

  it.each(cases)(
    "MON-02: TaskStop stops a running monitor, and the task shows stopped (%s)",
    async (_label, candidate) => {
      useStandaloneClaudeCli(candidate);
      const harness = await startHarness("taskstop");
      const tag = `MON02_${randomUUID().slice(0, 8)}`;
      // The first line comes after 60 s, so no event turn interleaves with the stop.
      const script = `while true; do sleep 60; echo ${tag} beat; done`;
      cleanups.push(async () => { for (const pid of findProcessIds(tag)) process.kill(pid, "SIGTERM"); });

      const startIndex = harness.messages.length;
      sendE2eSendMessageCommand(harness.socket, {
        content: [
          "Use the Monitor tool (not Bash) to watch the output of this exact command:",
          script,
          "Give it the description \"heartbeat\" and the longest timeout it allows. After it has started, reply only STARTED and end your turn.",
        ].join("\n"),
      });
      await expectMonitorOffered();
      await waitForStreamMessage(harness, isType("TURN_COMPLETED"), "the Monitor turn", { fromIndex: startIndex });
      const running = taskSnapshots(harness).find((snapshot) => snapshot.status === "running");
      expect(running, "the monitor is listed as a running background task").toBeDefined();

      const stopIndex = harness.messages.length;
      sendE2eSendMessageCommand(harness.socket, {
        content: "Use the TaskStop tool to stop the monitor you started. Then reply only STOPPED and end your turn.",
      });
      await waitForStreamMessage(harness, isType("TURN_COMPLETED"), "the TaskStop turn", { fromIndex: stopIndex });
      expect(toolCalls(harness, "TaskStop").length, "the agent called TaskStop").toBeGreaterThan(0);
      expect(JSON.stringify(harness.messages)).not.toContain("No such tool available");

      await waitForStreamMessage(harness, (message) => message.type === "BACKGROUND_TASK_UPDATED"
        && message.payload?.task_id === running!.task_id && message.payload?.status === "stopped",
        "the monitor task stopped", { timeoutMs: 30_000 });
      expect(statusPath(snapshotsOf(harness, running!.task_id))).toEqual(["running", "stopped"]);
      await waitForCondition(() => runningCounts(harness).at(-1) === 0, "the count back to 0", 30_000);
      await keepEvidence(`MON-02-${_label}`, harness, offeredTools);
    },
    LIVE_CLAUDE_TURN_TIMEOUT_MS * 2,
  );

  it.each(cases)(
    "MON-03: with auto-execute off, Monitor asks for approval first, as Bash does, and runs only when approved; TaskStop then stops it (%s)",
    async (_label, candidate) => {
      useStandaloneClaudeCli(candidate);
      const harness = await startHarness("approval", false);
      const tag = `MON03_${randomUUID().slice(0, 8)}`;
      const beats = path.join(await fs.realpath(os.tmpdir()), `${tag}.beats`);
      cleanups.push(() => fs.rm(beats, { force: true }));
      // Writes a file, so the CLI does not treat it as read-only: the call reaches the AutoByteus approval.
      const script = `while true; do date >> ${beats}; sleep 60; done`;
      cleanups.push(async () => { for (const pid of findProcessIds(tag)) process.kill(pid, "SIGTERM"); });
      const approvalFor = (toolName: string, fromIndex: number) => waitForStreamMessage(harness, (message) =>
        message.type === "TOOL_APPROVAL_REQUESTED" && message.payload?.tool_name === toolName, `the approval request for ${toolName}`,
        { fromIndex, timeoutMs: LIVE_CLAUDE_TURN_TIMEOUT_MS });
      const approve = (index: number) => harness.socket.send(JSON.stringify({ type: "APPROVE_TOOL",
        payload: { invocation_id: harness.messages[index]!.payload?.invocation_id, reason: "approved by e2e" } }));

      const startIndex = harness.messages.length;
      sendE2eSendMessageCommand(harness.socket, {
        content: [
          "Use the Monitor tool (not Bash) to watch the output of this exact command:",
          script,
          "Give it the description \"heartbeat\" and the longest timeout it allows. After it has started, reply only STARTED and end your turn.",
        ].join("\n"),
      });
      await expectMonitorOffered();
      const monitorApproval = await approvalFor("Monitor", startIndex);
      // Asked, not run: no task and nothing written until the user approves.
      await new Promise((resolve) => setTimeout(resolve, 3_000));
      expect(taskSnapshots(harness), "no background task before the approval").toEqual([]);
      await expect(fs.access(beats), "the monitored command does not run before the approval").rejects.toThrow();
      approve(monitorApproval);
      await waitForStreamMessage(harness, isType("TURN_COMPLETED"), "the Monitor turn", { fromIndex: monitorApproval });
      const running = taskSnapshots(harness).find((snapshot) => snapshot.status === "running");
      expect(running, "after the approval, the monitor is a running background task").toBeDefined();
      await waitForCondition(() => existsSync(beats), "the monitored command running after the approval", 30_000);

      const stopIndex = harness.messages.length;
      sendE2eSendMessageCommand(harness.socket, {
        content: "Use the TaskStop tool to stop the monitor you started. Then reply only STOPPED and end your turn.",
      });
      // TaskStop goes through the same path: when the CLI asks, AutoByteus asks the user, and it waits until approved.
      const stopped = await waitForStreamMessage(harness, (message) => (message.type === "TOOL_APPROVAL_REQUESTED" && message.payload?.tool_name === "TaskStop")
        || (message.type === "BACKGROUND_TASK_UPDATED" && message.payload?.task_id === running!.task_id && message.payload?.status === "stopped"),
        "TaskStop's approval request or the stop", { fromIndex: stopIndex, timeoutMs: LIVE_CLAUDE_TURN_TIMEOUT_MS });
      const taskStopAsked = harness.messages[stopped]!.type === "TOOL_APPROVAL_REQUESTED";
      if (taskStopAsked) {
        expect(snapshotsOf(harness, running!.task_id).at(-1)?.status, "still running while TaskStop waits for approval").toBe("running");
        approve(stopped);
      }
      await waitForStreamMessage(harness, (message) => message.type === "BACKGROUND_TASK_UPDATED"
        && message.payload?.task_id === running!.task_id && message.payload?.status === "stopped",
        "the monitor task stopped", { fromIndex: stopIndex, timeoutMs: 60_000 });
      expect(JSON.stringify(harness.messages)).not.toContain("No such tool available");
      await keepEvidence(`MON-03-${_label}`, harness, offeredTools);
      if (EVIDENCE_DIR) {
        const approvals = harness.messages.filter((message) => /^TOOL_(APPROVAL_REQUESTED|APPROVED|DENIED)$/u.test(String(message.type)))
          .map((message) => ({ type: message.type, tool: message.payload?.tool_name ?? null, invocation: message.payload?.invocation_id ?? null }));
        await fs.writeFile(path.join(EVIDENCE_DIR, `MON-03-${_label}-approvals.json`), `${JSON.stringify({ taskStopAsked, approvals }, null, 2)}\n`);
      }
    },
    LIVE_CLAUDE_TURN_TIMEOUT_MS * 2,
  );
});
