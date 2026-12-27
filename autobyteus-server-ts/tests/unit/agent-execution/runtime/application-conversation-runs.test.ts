import { describe, expect, it, vi } from "vitest";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { createApplicationConversationRuns } from "../../../../src/agent-execution/runtime/application-conversation-runs.js";
import { RUNTIME_CHANGE_NOTICE_SENDER_ID } from "../../../../src/agent-execution/domain/system-task-notification-senders.js";

/** Whether a conversation's agent works, and the notice that tells a stopped one to go on (autobyteus-98). */
type Runs = ReturnType<typeof createApplicationConversationRuns>;

const runsWith = (parts: Partial<Readonly<{ agentRunManager: unknown; agentRuns: unknown; teamRuns: unknown }>>): Runs =>
  createApplicationConversationRuns({ claims: {} as never, metadata: {} as never, memoryLocations: {} as never,
    agentRuns: (parts.agentRuns ?? {}) as never, teamRuns: (parts.teamRuns ?? {}) as never,
    agentRunManager: (parts.agentRunManager ?? {}) as never });

/** A live run: its status, whether its stream reports a running task, and what it answers when asked for them. */
const liveRun = (status: string, reported = false, view: unknown = { kind: "event-stream", tasks: [] }) => ({
  getStatusSnapshot: () => ({ status }),
  hasRunningBackgroundTasks: () => reported,
  inspectBackgroundTasks: vi.fn(async () => view),
});

const workOf = async (run: ReturnType<typeof liveRun> | null,
  target: Parameters<Runs["workOf"]>[0] = { agentRunId: "run-1" }) => {
  const getActiveRun = vi.fn((_runId: string) => run);
  const answer = await runsWith({ agentRunManager: { getActiveRun } }).workOf(target);
  return { answer, asked: getActiveRun.mock.calls.map(([runId]) => runId) };
};

const snapshot = (...statuses: string[]) => ({ kind: "snapshot", tasks: statuses.map((status) => ({ taskId: status, status })) });

describe("application conversation runs: whether a conversation's agent works", () => {
  it.each(["running", "initializing"])("a %s run is in a turn, and is not asked for its tasks", async (status) => {
    const run = liveRun(status);

    await expect(workOf(run)).resolves.toMatchObject({ answer: { interruptedTurn: true } });
    expect(run.inspectBackgroundTasks).not.toHaveBeenCalled();
  });

  it.each([
    ["its stream reports a running task", true, undefined],
    ["a command runs, as its runtime says when asked (Codex)", false, snapshot("completed", "running")],
  ])("an idle run works when %s, in no turn", async (_name, reported, view) => {
    await expect(workOf(liveRun("idle", reported, view))).resolves.toMatchObject({ answer: { interruptedTurn: false } });
  });

  it.each([
    ["every command has ended", snapshot("completed", "failed")],
    ["no command", snapshot()],
    ["the runtime could not be asked", { kind: "unavailable", reason: "inspection_failed" }],
    ["a runtime that reports its tasks itself, none running", { kind: "event-stream", tasks: [] }],
    ["a runtime that can't be asked", { kind: "unsupported" }],
  ])("an idle run is at rest with %s", async (_name, view) => {
    await expect(workOf(liveRun("idle", false, view))).resolves.toMatchObject({ answer: null });
  });

  it("is at rest without a live run, and asks a Team member by its own run", async () => {
    await expect(workOf(null)).resolves.toEqual({ answer: null, asked: ["run-1"] });
    await expect(workOf(null, { teamRunId: "team-1", memberRunId: "member-1" }))
      .resolves.toEqual({ answer: null, asked: ["member-1"] });
  });
});

const NOTICE = [
  "[Platform notice — agent runtime or model change]",
  "",
  "You were stopped because your agent runtime or model was being changed, and now continue.",
  "Your previous turn did not finish; check the results of any tool calls that were running before you repeat them.",
  "If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.",
].join("\n");
const TASKS_ONLY_NOTICE = NOTICE.split("\n").filter((line) => !line.startsWith("Your previous turn")).join("\n");

describe("application conversation runs: telling a stopped agent to go on", () => {
  it("posts the notice to the agent's input-ready run, as a system notice with its own id", async () => {
    const postUserMessage = vi.fn(async (_message: AgentInputUserMessage, _options: unknown) => ({ accepted: true }));
    const resolveInputReadyAgentRun = vi.fn(async (_runId: string) => ({ postUserMessage }));
    const runs = runsWith({ agentRuns: { resolveInputReadyAgentRun } });

    await expect(runs.continueStopped({ agentRunId: "run-1" }, { interruptedTurn: true })).resolves.toEqual({ accepted: true });
    await runs.continueStopped({ agentRunId: "run-1" }, { interruptedTurn: false });

    expect(resolveInputReadyAgentRun).toHaveBeenCalledWith("run-1");
    const [first, second] = postUserMessage.mock.calls.map(([message]) => message);
    expect(first!.content).toBe(NOTICE);
    expect(second!.content).toBe(TASKS_ONLY_NOTICE);
    expect(first!.senderType).toBe("system");
    expect(first!.metadata).toMatchObject({ sender_id: RUNTIME_CHANGE_NOTICE_SENDER_ID });
    expect(first!.metadata!.present_as_notice).toBeTruthy();
    expect(first!.metadata!.message_id).not.toBe(second!.metadata!.message_id);
  });

  it("posts a member's notice through its Team run, and answers why it was not taken", async () => {
    const executeAgentCommand = vi.fn(async (_memberRunId: string, _command: unknown) =>
      ({ accepted: false, code: "AGENT_RUN_ACTIVATION_FAILED", message: "claude is not signed in" }));
    const runs = runsWith({ teamRuns: { resolveActiveTeamRun: async () => ({ executeAgentCommand }) } });

    await expect(runs.continueStopped({ teamRunId: "team-1", memberRunId: "member-1" }, { interruptedTurn: false }))
      .resolves.toEqual({ accepted: false, reason: "claude is not signed in" });
    expect(executeAgentCommand).toHaveBeenCalledExactlyOnceWith("member-1", expect.objectContaining({
      kind: "post_message", message: expect.objectContaining({ content: TASKS_ONLY_NOTICE }),
    }));
  });

  it("never rejects: a run that is not there, or a post that fails, is answered", async () => {
    const gone = runsWith({ teamRuns: { resolveActiveTeamRun: async () => null } });
    await expect(gone.continueStopped({ teamRunId: "team-1", memberRunId: "member-1" }, { interruptedTurn: true }))
      .resolves.toEqual({ accepted: false, reason: "its run is not available" });
    const broken = runsWith({ agentRuns: { resolveInputReadyAgentRun: async () => ({ postUserMessage: async () => { throw new Error("broken pipe"); } }) } });
    await expect(broken.continueStopped({ agentRunId: "run-1" }, { interruptedTurn: true }))
      .resolves.toEqual({ accepted: false, reason: "broken pipe" });
  });
});
