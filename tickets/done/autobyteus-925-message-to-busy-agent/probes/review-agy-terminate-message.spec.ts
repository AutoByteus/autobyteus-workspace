// Reviewer probe, CRR-007 (TR-001): what the waiting message is told when the user ends the agent while its conversation reopens.
// Copy into autobyteus-server-ts/tests/unit/agent-execution/backends/antigravity/ and run with vitest. Setup as in review-agy-stop-fence.spec.ts.
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../../../src/agent-execution/backends/antigravity/stream/agy-native-tool-arguments-reader.js", () => ({
  readAgyNativeToolArguments: vi.fn().mockResolvedValue(null),
}));
vi.mock("../../../../../src/agent-execution/backends/antigravity/stream/agy-task-exit-message-reader.js", () => ({
  scanAgyTaskExitMessages: () => ({ settledFiles: [], exits: [], problem: null }),
}));

import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { AgyAgentRunBackend, type AgyProgramOpener } from "../../../../../src/agent-execution/backends/antigravity/backend/agy-agent-run-backend.js";
import { AgyStartupRefusedError } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-startup-refused-error.js";
import type { AgyStreamMessage } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-message.js";
import { runningBackgroundTaskCount } from "../../../../../src/agent-execution/domain/agent-background-task-count.js";
import { AgentRun } from "../../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, isAgentRunEvent, type AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { RuntimeNotSignedInStartError } from "../../../../../src/agent-execution/domain/runtime-not-signed-in-error.js";
import { SavedRuntimeSessionMissingError } from "../../../../../src/agent-execution/errors.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { stubAgyAgentTools } from "../../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { stubAgyCapsuleSkills } from "../../../../fixtures/run-workspace-skills-fixtures.js";

const conversationId = "3d5ce362-1127-4d6b-8259-4a2c04d7d876";
const FIXED_FAILURE = "Antigravity could not accept this message.";

const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
};
const waitFor = async (condition: () => boolean, what: string) => {
  for (let i = 0; i < 300; i += 1) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`not reached: ${what}`);
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

/** A scripted `agy` program: it runs from its spawn until `stop()` proves its end. */
class FakeProgram {
  spawned = false;
  alive = true;
  stopFails = false;
  readonly sent: string[] = [];
  private listeners: Array<(message: AgyStreamMessage) => void> = [];
  private closeListeners: Array<(error: Error) => void> = [];
  private end: Promise<void> = Promise.resolve();
  private stopping: Promise<void> | null = null;

  subscribe(listener: (message: AgyStreamMessage) => void) { this.listeners.push(listener); return () => undefined; }
  onClose(listener: (error: Error) => void) { this.closeListeners.push(listener); return () => undefined; }
  async sendUserMessage(content: string) {
    if (!this.alive || this.stopping) throw new Error("AGY_PROCESS_NOT_READY");
    this.sent.push(content);
  }
  /** The next stop proves the end only once the returned function is called. */
  holdEnd() { const held = deferred(); this.end = held.promise; return held.resolve; }
  stop(): Promise<void> {
    if (!this.alive) return Promise.resolve();
    return this.stopping ??= this.end.then(() => {
      this.stopping = null;
      if (this.stopFails) throw new Error("AGY_EXACT_STOP_UNCONFIRMED");
      this.alive = false;
    });
  }
  emit(message: AgyStreamMessage) { this.listeners.forEach((listener) => listener(message)); }
  close() { this.alive = false; this.closeListeners.forEach((listener) => listener(new Error("private stderr marker"))); }
  answer() { this.emit({ event: "result", result: { conversation_id: conversationId, status: "SUCCESS", response: "ok" } }); }
  daemon(stepIndex: number) {
    this.emit({ event: "step_update", step_update: { conversation_id: conversationId, step_index: stepIndex, step_type: "tool",
      state: "ACTIVE", tool_name: "run_command", tool_info: { parameters: { CommandLine: `serve ${stepIndex}` } } } });
  }
}

const setup = () => {
  const programs = [new FakeProgram()];
  programs[0]!.spawned = true;
  /** Where a test holds an opening (before or after the spawn) or makes it fail. */
  const opening = { beforeSpawn: Promise.resolve(), afterSpawn: Promise.resolve(), error: null as Error | null, calls: 0 };
  let mostAlive = 1;
  const reopen: AgyProgramOpener = async (assertAccepting, own) => {
    opening.calls += 1;
    await opening.beforeSpawn;
    const program = new FakeProgram();
    own(program as never, { accountId: "default", signInRevision: opening.calls });
    assertAccepting();
    program.spawned = true;
    programs.push(program);
    mostAlive = Math.max(mostAlive, programs.filter((item) => item.alive).length);
    await opening.afterSpawn;
    if (opening.error) throw opening.error;
    if (!program.alive) throw new Error("AGY process exited while it started");
  };
  const context = new AgentRunContext({ runId: "run-one", config: new AgentRunConfig({ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI,
    agentDefinitionId: "def", llmModelIdentifier: "gemini-3.8-flash-low", autoExecuteTools: true, workspaceId: null,
    llmConfig: null, memoryDir: null } as never), runtimeContext: { conversationId } as never });
  const backend = new AgyAgentRunBackend(context as never, programs[0] as never, reopen, { compactionDetection: false },
    stubAgyAgentTools("run-one"), stubAgyCapsuleSkills("run-one"), { accountId: "default", signInRevision: 0 }, "/nowhere");
  const run = new AgentRun({ executionProfileKind: "general", context, backend,
    providerInputNormalizer: { normalizeForProvider: (dispatch: unknown) => dispatch } } as never);
  const events: AgentRunEvent[] = [];
  run.subscribeToEvents((event) => { if (isAgentRunEvent(event)) events.push(event); });
  const failures: Array<{ text: string; kind: string; message: string }> = [];
  const say = (text: string) => run.postUserMessage(new AgentInputUserMessage(text, SenderType.USER, null, {}), {
    lifecycleObserver: (fact: { kind: string; message?: string }) => {
      if (fact.kind === "failed" || fact.kind === "cancelled") failures.push({ text, kind: fact.kind, message: fact.message ?? "" });
    },
  } as never);
  const count = (type: AgentRunEventType) => events.filter((event) => event.eventType === type).length;
  const sentAll = () => programs.flatMap((program) => program.sent);
  const nothingLeft = () => programs.every((program) => !program.spawned || !program.alive);
  return { run, backend, programs, opening, events, failures, say, count, sentAll, nothingLeft, mostAlive: () => mostAlive };
};

/** A run whose first turn is held, with a second program not yet there. */
const busy = async () => {
  const test = setup();
  await test.say("long job");
  await waitFor(() => test.programs[0]!.sent.length === 1, "the held turn");
  return test;
};

const endLikeTheManager = async (run: AgentRun) => {
  const fence = await run.fenceInputAndInterruptForRootShutdown();
  if (!fence.accepted) return { fence, end: null };
  const prepared = await run.prepareTermination();
  return { fence, end: await prepared.commit().finish() };
};

describe("review CRR-007: what the waiting message is told", () => {
  it("Terminate while the conversation reopens", async () => {
    const { run, say, opening, failures, sentAll, nothingLeft } = await busy();
    const hold = deferred();
    opening.afterSpawn = hold.promise;
    void say("waits");
    await settle();
    await run.interrupt();
    await waitFor(() => opening.calls === 1, "the opening");
    const ending = endLikeTheManager(run);
    await settle();
    hold.resolve();
    const { end } = await ending;
    await settle();
    console.log("REVIEW", JSON.stringify({ end, failures, sent: sentAll(), nothingLeft: nothingLeft() }));
    expect(nothingLeft()).toBe(true);
  });
});
