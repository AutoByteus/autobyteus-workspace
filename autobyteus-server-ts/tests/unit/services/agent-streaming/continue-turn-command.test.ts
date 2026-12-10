import { afterEach, describe, expect, it, vi } from "vitest";
import { ContinueTurnCommand } from "../../../../src/services/agent-streaming/continue-turn-command.js";
import { ServerMessageType } from "../../../../src/services/agent-streaming/models.js";

// autobyteus-83 DS-007: the agent stream's CONTINUE_TURN.

const harness = (input: { refusal?: unknown; resolved?: unknown; memoryDir?: string | null; outcome?: unknown } = {}) => {
  const run = { config: { memoryDir: input.memoryDir === undefined ? "/memory/run-1" : input.memoryDir } };
  const ensureAgentReady = vi.fn(async () => run);
  const resolveOrRestore = vi.fn(async () => input.resolved === undefined ? { kind: "agent", root: { ensureAgentReady } } : input.resolved);
  const continueTurn = vi.fn(async () => input.outcome ?? { outcome: "accepted" });
  const inputRefusal = vi.fn(async () => input.refusal ?? null);
  const command = new ContinueTurnCommand({ standaloneRuns: { inputRefusal } as never, rootResolver: { resolveOrRestore } as never, continuation: { continueTurn } as never });
  return { command, resolveOrRestore, ensureAgentReady, continueTurn, inputRefusal };
};

describe("ContinueTurnCommand", () => {
  afterEach(() => vi.restoreAllMocks());
  it("restores the run's root, readies its agent and continues, answering the click's turn with the outcome", async () => {
    const h = harness();
    const message = await h.command.run("run-1", { turn_id: " turn-1 ", switch_to: null });
    expect(message.type).toBe(ServerMessageType.CONTINUE_TURN_RESULT);
    expect(message.payload).toEqual({ agent_run_id: "run-1", turn_id: "turn-1", outcome: "accepted", reason: null });
    expect(h.resolveOrRestore).toHaveBeenCalledWith({ rootSubjectKind: "agent", rootRunId: "run-1" });
    expect(h.continueTurn).toHaveBeenCalledExactlyOnceWith({ agentRunId: "run-1", memoryDir: "/memory/run-1", turnId: "turn-1", switchTo: null });
  });

  it("passes the picked model, and the node's words of a refused switch", async () => {
    const h = harness({ outcome: { outcome: "switch_refused", reason: "gpt-x can't run now" } });
    const message = await h.command.run("run-1", { turn_id: "turn-1", switch_to: { runtime_kind: "claude_agent_sdk", llm_model_identifier: "sonnet-5" } });
    expect(h.continueTurn).toHaveBeenCalledWith(expect.objectContaining({ switchTo: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5" } }));
    expect(message.payload).toEqual({ agent_run_id: "run-1", turn_id: "turn-1", outcome: "switch_refused", reason: "gpt-x can't run now" });
  });

  it.each([
    ["a closed Task's run, refused as a message would be", { refusal: { code: "TASK_AGENT_RESOURCE_CLOSED", message: "closed" } }],
    ["a run with no root here", { resolved: null }],
    ["a root that is not an agent root", { resolved: { kind: "agent_team", root: {} } }],
    ["a run with no memory directory", { memoryDir: null }],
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
    expect(h.resolveOrRestore).not.toHaveBeenCalled();
  });

  it("a command with no turn, or a malformed picked model, is not continuable and restores nothing", async () => {
    const h = harness();
    expect((await h.command.run("run-1", { switch_to: null })).payload).toMatchObject({ turn_id: "unknown", outcome: "not_continuable" });
    expect((await h.command.run("run-1", { turn_id: "turn-1", switch_to: { runtime_kind: "x" } })).payload).toMatchObject({ outcome: "not_continuable" });
    expect(h.resolveOrRestore).not.toHaveBeenCalled();
    expect(h.continueTurn).not.toHaveBeenCalled();
  });
});
