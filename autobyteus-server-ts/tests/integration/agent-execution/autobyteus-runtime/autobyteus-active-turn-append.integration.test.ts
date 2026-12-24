/**
 * autobyteus-90 DS-006 through the server: AgentRun appends a message posted while a native turn
 * runs; the turn takes it at its next request boundary, or refuses it when the turn ends first, and
 * AgentRun then starts the next turn with it (AC-008, AC-010) unless a root shutdown fenced the run
 * (AR-002). The model is scripted; no provider is called.
 *
 * autobyteus-925: messages sent while the turn runs a long shell command move it to the background, so the turn takes
 * them all in its next request, while the command goes on.
 */
import { NativeCommandProcessScope } from "autobyteus-ts";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentFactory, AgentInputUserMessage } from "autobyteus-ts";
import { BaseLLM } from "autobyteus-ts/llm/base.js";
import { LLMModel } from "autobyteus-ts/llm/models.js";
import { LLMProvider } from "autobyteus-ts/llm/providers.js";
import { LLMConfig } from "autobyteus-ts/llm/utils/llm-config.js";
import { buildFinish } from "autobyteus-ts/llm/utils/llm-response-finish.js";
import { CompleteResponse, ChunkResponse } from "autobyteus-ts/llm/utils/response-types.js";
import type { Message } from "autobyteus-ts/llm/utils/messages.js";
import { registerTools } from "autobyteus-ts/tools/register-tools.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { AgentDefinition } from "../../../../src/agent-definition/domain/models.js";
import { AutoByteusAgentRunBackendFactory } from "../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.js";
import type { AutoByteusAgentRunBackend } from "../../../../src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend.js";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRun } from "../../../../src/agent-execution/domain/agent-run.js";
import type { AgentRunInputLifecycle } from "../../../../src/agent-execution/input/agent-run-input-contract.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { registerMemoryTools } from "../../../../src/agent-tools/memory/memory-native-tools.js";
import { OFF_DISCOVERY } from "../../../helpers/explicit-host-collaborators.js";

type Step = () => AsyncGenerator<ChunkResponse, void, unknown>;

const finished = (reason: "stop" | "tool_calls") =>
  new ChunkResponse({ content: "", is_complete: true, finish: buildFinish(reason, reason) });
/** A read_file call: with autoExecuteTools off the turn waits for its approval. */
const readFileCall: Step = async function* () {
  yield new ChunkResponse({
    content: "",
    tool_calls: [{ index: 0, call_id: "call_read", name: "read_file", arguments_delta: '{"path":"notes.txt"}' }],
  });
  yield finished("tool_calls");
};
/** run_bash calls of one response; the turn runs them one after the other. */
const runBashCalls = (...commands: string[]): Step => async function* () {
  yield new ChunkResponse({
    content: "",
    tool_calls: commands.map((command, index) => (
      { index, call_id: `call_bash_${index}`, name: "run_bash", arguments_delta: JSON.stringify({ command }) })),
  });
  yield finished("tool_calls");
};
const answer: Step = async function* () {
  yield new ChunkResponse({ content: "done" });
  yield finished("stop");
};

class ScriptedLLM extends BaseLLM {
  readonly requests: string[][] = [];

  constructor(model: LLMModel, private readonly steps: Step[]) {
    super(model, new LLMConfig({ systemMessage: "test" }));
  }

  protected async _sendMessagesToLLM(): Promise<CompleteResponse> {
    return new CompleteResponse({ content: "unused" });
  }

  protected async *_streamMessagesToLLM(messages: Message[]): AsyncGenerator<ChunkResponse, void, unknown> {
    // A tool result has no content: its payload stands for it.
    this.requests.push(messages.map((message) => message.content ?? JSON.stringify(message.tool_payload)));
    const step = this.steps[Math.min(this.requests.length - 1, this.steps.length - 1)]!;
    yield* step();
  }
}

const waitFor = async (predicate: () => boolean, timeoutMs = 8000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`Condition not met within ${timeoutMs}ms.`);
};

describe("AutoByteus active-turn append through AgentRun (autobyteus-90 DS-006)", () => {
  const toolRegistrySnapshot = defaultToolRegistry.snapshot();
  let memoryDir = "";
  let workspaceDir = "";
  let previousMemoryDir: string | undefined;
  let agentFactory: AgentFactory;
  let llm: ScriptedLLM;
  let steps: Step[];

  beforeEach(async () => {
    defaultToolRegistry.clear();
    registerTools();
    registerMemoryTools();
    previousMemoryDir = process.env.AUTOBYTEUS_MEMORY_DIR;
    memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-append-memory-"));
    workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-append-workspace-"));
    process.env.AUTOBYTEUS_MEMORY_DIR = memoryDir;
    agentFactory = new AgentFactory();
    steps = [];
  });

  afterEach(async () => {
    await Promise.all(agentFactory.listActiveAgentIds().map((id) => agentFactory.removeAgent(id).catch(() => false)));
    await fs.rm(memoryDir, { recursive: true, force: true });
    await fs.rm(workspaceDir, { recursive: true, force: true });
    if (previousMemoryDir === undefined) delete process.env.AUTOBYTEUS_MEMORY_DIR;
    else process.env.AUTOBYTEUS_MEMORY_DIR = previousMemoryDir;
    defaultToolRegistry.restore(toolRegistrySnapshot);
  });

  const startRun = async (options: { autoExecuteTools?: boolean; toolNames?: string[] } = {}) => {
    const model = new LLMModel({ name: "scripted", value: "scripted", canonicalName: "scripted", provider: LLMProvider.OPENAI });
    llm = new ScriptedLLM(model, steps);
    const definition = new AgentDefinition({
      id: "def-append", name: "AppendAgent", role: "Tester", description: "append test",
      instructions: "Respond briefly.", toolNames: options.toolNames ?? [],
    });
    const factory = new AutoByteusAgentRunBackendFactory({
      peerDiscovery: OFF_DISCOVERY,
      nativeCommandProcessScope: new NativeCommandProcessScope(),
      agentFactory: agentFactory as any,
      agentDefinitionService: { getAgentDefinitionById: async () => definition } as any,
      createLLM: async () => llm,
      workspaceManager: {
        getWorkspaceById: () => null,
        getOrCreateTempWorkspace: async () => ({
          workspaceId: "temp_ws_append", getName: () => "Temp Workspace", getBasePath: () => workspaceDir,
        }),
      } as any,
      skillService: { getSkill: () => null, hasEffectiveSkills: () => false } as any,
    });
    const runId = "autobyteus_append_agent_22222222222222222222222222222222";
    const config = new AgentRunConfig({
      agentDefinitionId: "def-append", llmModelIdentifier: "scripted", autoExecuteTools: options.autoExecuteTools ?? false,
      memoryDir: path.join(memoryDir, "agents", runId), runtimeKind: RuntimeKind.AUTOBYTEUS,
    });
    const backend = await factory.beginPreparation({ kind: "new", runId, config }).prepare() as AutoByteusAgentRunBackend;
    const run = new AgentRun({
      executionProfileKind: "general",
      providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
      context: backend.getContext(),
      backend,
    });
    const agent = agentFactory.getAgent(runId)!;
    const facts = new Map<string, AgentRunInputLifecycle[]>();
    const post = async (content: string) => {
      const log: AgentRunInputLifecycle[] = [];
      facts.set(content.split(":")[0]!, log); // keyed by its label, "A" or "B"
      expect((await run.postUserMessage(new AgentInputUserMessage(content), { lifecycleObserver: (fact) => log.push(fact) })).accepted)
        .toBe(true);
    };
    const kinds = (content: string) => facts.get(content)!.map((fact) => fact.kind);
    const currentTurnId = () => {
      const turn = backend.getLifecycleSnapshot().currentTurn;
      return turn.kind === "IDENTIFIED" ? turn.turnId : null;
    };
    const awaitingApproval = async () => {
      await waitFor(() => Object.keys(agent.context.state.pendingToolApprovals).length === 1);
      return currentTurnId()!;
    };
    const idle = () => waitFor(() => agent.context.state.activeTurn === null && backend.getLifecycleSnapshot().phase === "idle");
    return { run, backend, agent, facts, post, kinds, awaitingApproval, idle };
  };

  it("a message posted while the turn waits on a tool is taken into that turn's next request (AC-008)", async () => {
    steps.push(readFileCall, answer);
    const { run, agent, facts, post, kinds, awaitingApproval, idle } = await startRun();
    await post("A: read my notes.");
    const turnA = await awaitingApproval();

    await post("B: and summarize them.");
    await run.approveToolInvocation(Object.keys(agent.context.state.pendingToolApprovals)[0]!, true, null);
    await idle();
    await waitFor(() => kinds("B").includes("completed"));

    expect(llm.requests).toHaveLength(2);
    expect(llm.requests[1]!.some((content) => content.includes("B: and summarize them."))).toBe(true);
    expect(facts.get("B")).toEqual([
      { kind: "admitted" },
      { kind: "forwarded", dispatchKind: "append_to_active_turn", turnId: turnA, acceptedAt: expect.any(String) },
      { kind: "turn_associated", turnId: turnA },
      { kind: "completed", turnId: turnA },
    ]);
    await run.terminate();
  });

  it("messages sent while a command runs move it, and both are in the turn's next request (autobyteus-925)", async () => {
    const exists = (name: string) => fs.access(path.join(workspaceDir, name)).then(() => true, () => false);
    steps.push(runBashCalls("touch started; sleep 6; echo built; touch finished", "touch second"), answer);
    const { run, post, kinds, facts, idle } = await startRun({ autoExecuteTools: true, toolNames: ["run_bash"] });
    await post("A: build it.");
    await waitFor(() => llm.requests.length === 1);
    await vi.waitFor(async () => expect(await exists("started")).toBe(true));
    const sentAt = Date.now();

    await post("B: are you there?");
    await post("C: and one more thing.");
    await waitFor(() => llm.requests.length === 2);
    const waited = Date.now() - sentAt;

    expect(waited).toBeGreaterThanOrEqual(2_900);
    expect(waited).toBeLessThan(5_500);
    expect(await exists("finished")).toBe(false); // the command still runs
    const request = llm.requests[1]!.join("\n");
    for (const part of ["B: are you there?", "C: and one more thing.", "This command is still running in the background",
      "Not started: a new message has arrived for you"]) expect(request).toContain(part);
    await idle();
    await waitFor(() => kinds("B").includes("completed") && kinds("C").includes("completed"));
    expect(await exists("second")).toBe(false);
    for (const label of ["B", "C"]) {
      expect(facts.get(label)!.find((fact) => fact.kind === "forwarded")).toMatchObject({ dispatchKind: "append_to_active_turn" });
    }
    await vi.waitFor(async () => expect(await exists("finished")).toBe(true), { timeout: 8_000 }); // and goes on to its end
    await run.terminate();
  }, 30_000);

  it("a message the turn refused because a Stop ended it starts the next turn (AC-010)", async () => {
    steps.push(readFileCall, answer);
    const { run, post, kinds, facts, awaitingApproval, idle } = await startRun();
    await post("A: read my notes.");
    const turnA = await awaitingApproval();

    await post("B: after the stop.");
    await run.interrupt(turnA);
    await waitFor(() => kinds("B").includes("completed"));
    await idle();

    expect(llm.requests).toHaveLength(2);
    expect(llm.requests[0]!.some((content) => content.includes("B: after the stop."))).toBe(false);
    expect(llm.requests[1]!.some((content) => content.includes("B: after the stop."))).toBe(true);
    const forwarded = facts.get("B")!.find((fact) => fact.kind === "forwarded");
    expect(forwarded).toMatchObject({ dispatchKind: "start_turn" });
    const associated = facts.get("B")!.find((fact) => fact.kind === "turn_associated");
    expect(associated).toMatchObject({ kind: "turn_associated" });
    expect((associated as { turnId: string }).turnId).not.toBe(turnA);
    expect(kinds("B").filter((kind) => kind === "forwarded")).toHaveLength(1);
    await run.terminate();
  });

  it("a root shutdown with a message offered cancels it; no next turn starts (AR-002, UC-016)", async () => {
    steps.push(readFileCall, answer);
    const { run, backend, post, facts, awaitingApproval } = await startRun();
    await post("A: read my notes.");
    await awaitingApproval();

    await post("B: during shutdown.");
    expect((await run.fenceInputAndInterruptForRootShutdown()).accepted).toBe(true);
    await waitFor(() => facts.get("B")!.some((fact) => fact.kind === "cancelled"));
    expect((await run.terminate()).accepted).toBe(true);

    expect(facts.get("B")).toEqual([
      { kind: "admitted" },
      { kind: "cancelled", code: "AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD" },
    ]);
    expect(llm.requests).toHaveLength(1);
    expect(backend.isActive()).toBe(false);
  });
});
