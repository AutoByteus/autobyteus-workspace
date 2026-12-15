import { afterEach, describe, expect, it, vi } from "vitest";
import { ContinueTurnCommand } from "../../../../../src/services/agent-streaming/continue-turn-command.js";
import { ServerMessageType } from "../../../../../src/services/agent-streaming/models.js";
import { agentInputTargetOf } from "../../../../../src/compositions/live-agent-root-of.js";
import { CONTINUE_TEXT } from "../../../../../src/agent-execution/domain/continue-notice-text.js";
import { agentRootDouble, continuationOverUnattachedRecorder, RunTraceFixture } from "../../../../helpers/turn-failure-fakes.js";

// autobyteus-83 DS-007, SR-014: the agent stream's CONTINUE_TURN.

// The run's root is resolved as a message resolves it (`inputRefusal`, then the manager's `resolveRoot`, which restores a
// stopped run's root); the composition's binder turns that root into the agent the continuation acts on.
const harness = (input: { refusal?: unknown; target?: unknown; outcome?: unknown } = {}) => {
  const target = { agentRunId: "run-1", memoryDir: "/memory/run-1", postNotice: vi.fn(), switchAgentRuntime: vi.fn() };
  const standaloneInputTarget = vi.fn(async (_agentRunId: string) => input.target === undefined ? target : input.target);
  const continueTurn = vi.fn(async (_input: unknown) => input.outcome ?? { outcome: "accepted" });
  const inputRefusal = vi.fn(async () => input.refusal ?? null);
  const command = new ContinueTurnCommand({ standaloneRuns: { inputRefusal } as never, standaloneInputTarget: standaloneInputTarget as never, continuation: { continueTurn } as never });
  return { command, target, standaloneInputTarget, continueTurn, inputRefusal };
};

describe("ContinueTurnCommand", () => {
  afterEach(() => vi.restoreAllMocks());
  it("continues the agent of the run's restored root, answering the click's turn with the outcome", async () => {
    const h = harness();
    const message = await h.command.run("run-1", { turn_id: " turn-1 ", switch_to: null });
    expect(message.type).toBe(ServerMessageType.CONTINUE_TURN_RESULT);
    expect(message.payload).toEqual({ agent_run_id: "run-1", turn_id: "turn-1", outcome: "accepted", reason: null });
    expect(h.standaloneInputTarget).toHaveBeenCalledExactlyOnceWith("run-1");
    expect(h.continueTurn).toHaveBeenCalledExactlyOnceWith({ target: h.target, root: { kind: "agent", runId: "run-1" }, turnId: "turn-1", switchTo: null });
  });

  it("refuses a malformed settings object before a switch", async () => {
    const h = harness();
    const message = await h.command.run("run-1", { turn_id: "turn-1", switch_to: {
      runtime_kind: "claude_agent_sdk", llm_model_identifier: "sonnet-5", llm_config: ["bad"],
    } });
    expect(message.payload).toMatchObject({ outcome: "not_continuable" });
    expect(h.continueTurn).not.toHaveBeenCalled();
  });

  it("passes the picked model, and the node's words of a refused switch", async () => {
    const h = harness({ outcome: { outcome: "switch_refused", reason: "gpt-x can't run now" } });
    const message = await h.command.run("run-1", { turn_id: "turn-1", switch_to: { runtime_kind: "claude_agent_sdk", llm_model_identifier: "sonnet-5", llm_config: { effort: "high" } } });
    expect(h.continueTurn).toHaveBeenCalledWith(expect.objectContaining({ switchTo: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5", llmConfig: { effort: "high" } } }));
    expect(message.payload).toEqual({ agent_run_id: "run-1", turn_id: "turn-1", outcome: "switch_refused", reason: "gpt-x can't run now" });
  });

  it.each([
    ["a closed Task's run, refused as a message would be", { refusal: { code: "TASK_AGENT_RESOURCE_CLOSED", message: "closed" } }],
    ["a run that is not a standalone run with a root here, or has no memory directory", { target: null }],
  ])("%s is not continuable and nothing is continued", async (_label, input) => {
    const h = harness(input);
    const message = await h.command.run("run-1", { turn_id: "turn-1", switch_to: null });
    expect(message.payload).toMatchObject({ outcome: "not_continuable" });
    expect(h.continueTurn).not.toHaveBeenCalled();
  });

  it("a continuation that throws is still answered: nothing changed, try again", async () => {
    const h = harness();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    h.continueTurn.mockRejectedValueOnce(new Error("root gone"));
    expect((await h.command.run("run-1", { turn_id: "turn-1", switch_to: null })).payload).toEqual({ agent_run_id: "run-1", turn_id: "turn-1", outcome: "not_accepted", reason: null });
  });

  it("a refused run is not restored", async () => {
    const h = harness({ refusal: { code: "TASK_AGENT_RESOURCE_CLOSED", message: "closed" } });
    await h.command.run("run-1", { turn_id: "turn-1", switch_to: null });
    expect(h.standaloneInputTarget).not.toHaveBeenCalled();
  });

  it("a command with no turn, or a malformed picked model, is not continuable and restores nothing", async () => {
    const h = harness();
    expect((await h.command.run("run-1", { switch_to: null })).payload).toMatchObject({ turn_id: "unknown", outcome: "not_continuable" });
    expect((await h.command.run("run-1", { turn_id: "turn-1", switch_to: { runtime_kind: "x" } })).payload).toMatchObject({ outcome: "not_continuable" });
    expect(h.standaloneInputTarget).not.toHaveBeenCalled();
    expect(h.continueTurn).not.toHaveBeenCalled();
  });

  /**
   * SR-014: a stopped standalone run. The root the manager restored is a double at the root's own API; the binder, the
   * continuation and the claims are the real ones, over a recorder that attached nothing (the agent is not even ready yet).
   * The notice reaches the agent through that root's gate, so nothing looks up a live root.
   */
  describe("a stopped standalone run, through the real binder and continuation", () => {
    const stopped = (traces: RunTraceFixture) => {
      const root = agentRootDouble("run-1");
      const real = continuationOverUnattachedRecorder();
      const standaloneInputTarget = (agentRunId: string) => agentInputTargetOf({ kind: "agent", root: root as never }, agentRunId, async () => traces.dir, vi.fn());
      const command = new ContinueTurnCommand({ standaloneRuns: { inputRefusal: async () => null } as never, standaloneInputTarget, continuation: real.continuation });
      return { root, real, command };
    };

    it("Continue posts the continue notice to the restored root's agent, in its own folder; a second click is already continued", async () => {
      const traces = new RunTraceFixture("standalone-continue-");
      try {
        traces.user("turn-1").failure("turn-1");
        const { root, real, command } = stopped(traces);
        expect(real.recorder.memoryDirOf("run-1")).toBeNull();
        expect((await command.run("run-1", { turn_id: "turn-1", switch_to: null })).payload).toMatchObject({ agent_run_id: "run-1", turn_id: "turn-1", outcome: "accepted" });
        expect(root.postAgentUserMessage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: expect.objectContaining({ content: CONTINUE_TEXT }) }));
        expect((await command.run("run-1", { turn_id: "turn-1", switch_to: null })).payload).toMatchObject({ outcome: "already_continued" });
        expect(root.postAgentUserMessage).toHaveBeenCalledOnce();
      } finally {
        traces.cleanup();
      }
    });

    it("Switch and continue switches the restored root's agent with the failed turn's launch as `from`, then the root posts the notice", async () => {
      const traces = new RunTraceFixture("standalone-switch-");
      try {
        traces.user("turn-1").failure("turn-1");
        const { root, command } = stopped(traces);
        const switchTo = { runtime_kind: "claude_agent_sdk", llm_model_identifier: "sonnet-5" };
        expect((await command.run("run-1", { turn_id: "turn-1", switch_to: switchTo })).payload).toMatchObject({ outcome: "accepted" });
        expect(root.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith("run-1", expect.objectContaining({
          from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" },
          launch: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5", llmConfig: null }, cause: null,
          notice: expect.objectContaining({ content: CONTINUE_TEXT }) }));
        expect(root.postAgentUserMessage).not.toHaveBeenCalled();
      } finally {
        traces.cleanup();
      }
    });
  });
});
