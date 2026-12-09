import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentDefinition } from "../../../../../src/agent-definition/domain/models.js";
import { AgentRun } from "../../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import type { AgentRunInputLifecycle } from "../../../../../src/agent-execution/input/agent-run-input-contract.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { AcpClientConnection } from "../../../../../src/runtime-management/acp/acp-client-connection.js";
import { AcpAgentRunBackendFactory } from "../../../../../src/agent-execution/backends/acp/backend/acp-agent-run-backend-factory.js";
import type { AcpAgentRunBackend } from "../../../../../src/agent-execution/backends/acp/backend/acp-agent-run-backend.js";
import { AcpAgentRunContext } from "../../../../../src/agent-execution/backends/acp/backend/acp-agent-run-context.js";
import { grokBuildSessionProfile } from "../../../../../src/agent-execution/backends/grok/grok-build-session-profile.js";
import { createAgentToolMcpRunSessionsStub } from "../../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import {
  fakeAcpLaunchProfile, fixtureSessionId, makeTestTempDir, readFixture, removeTestTempDirs, waitFor, writeCustomFixture,
  type FixtureRow,
} from "./acp-fake-agent-harness.js";

/**
 * autobyteus-695 AC-005 (REQ-003, BEH-004): Grok Build (ACP) cannot take a message into a running turn. A message
 * whose turn start meets a turn the agent started on its own is refused undelivered; it keeps its FIFO place, is
 * refused at most once per agent turn, and starts its own turn once that turn has ended. What holds it meanwhile is
 * AgentRun's lifecycle, reconciled from the backend's snapshot before every claim (SR-003, CRR-001 CR-001).
 *
 * Real AgentRun + real AcpAgentRunBackend + AcpAgentSession over the fake ACP agent, which replays the recorded
 * `load` handshake and then a script. The agent's own turn opens and ends only when the test asks for it
 * (`_test/*` requests), so the race is placed exactly: the agent's turn opens after AgentRun claimed the message as
 * a turn start and before the backend receives it (as when Grok wakes while AgentRun awaits the message's preface).
 * AgentRun's event delivery can be held back (a source listener ahead of AgentRun's), so AgentRun may learn of the
 * agent's turn from its events only after the refusal (ARCH-REV-001 AR-001).
 */
const SID = fixtureSessionId("load");
const WAKE = "task-completed-695";
const ext = (method: string, params: Record<string, unknown>): FixtureRow =>
  ({ dir: "in", msg: { jsonrpc: "2.0", method, params: { sessionId: SID, ...params } } });
const running = (promptId: string, text: string): FixtureRow =>
  ext("_x.ai/queue/changed", { entries: [], runningPromptId: promptId, runningText: text, runningKind: "prompt" });
const queueEmpty = (): FixtureRow => ext("_x.ai/queue/changed", { entries: [] });
const turnCompleted = (promptId: string): FixtureRow =>
  ext("_x.ai/session_notification", { update: { sessionUpdate: "turn_completed", prompt_id: promptId, stop_reason: "end_turn" } });
const promptComplete = (promptId: string): FixtureRow =>
  ext("_x.ai/session/prompt_complete", { promptId, stopReason: "end_turn", agentResult: null });
const message = (text: string, promptId: string): FixtureRow => ({ dir: "in", msg: { jsonrpc: "2.0", method: "session/update",
  params: { sessionId: SID, update: { sessionUpdate: "agent_message_chunk", content: { type: "text", text }, _meta: { promptId } } } } });
const testRequest = (method: string, id: number): FixtureRow[] =>
  [{ dir: "out", msg: { jsonrpc: "2.0", id, method } }, { dir: "in", msg: { jsonrpc: "2.0", id, result: {} } }];
/** The agent's own turn: opens on `_test/begin_own_turn`, ends on `_test/end_own_turn`. */
const ownTurn = (): FixtureRow[] => [...testRequest("_test/begin_own_turn", 901), running(WAKE, "Background task completed."),
  message("Noted the finished task.", WAKE), ...testRequest("_test/end_own_turn", 902), queueEmpty(), turnCompleted(WAKE)];
/** An input turn: the client's `session/prompt`, Grok runs it, answers `text`, and responds. */
const inputTurn = (id: number, promptId: string, text: string): FixtureRow[] => [
  { dir: "out", msg: { jsonrpc: "2.0", id, method: "session/prompt" } }, running(promptId, "message"), message(text, promptId),
  queueEmpty(), turnCompleted(promptId), promptComplete(promptId), { dir: "in", msg: { jsonrpc: "2.0", id, result: { stopReason: "end_turn" } } }];

afterAll(removeTestTempDirs);
const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup().catch(() => undefined);
  vi.restoreAllMocks();
});

const startRun = async (script: FixtureRow[]) => {
  // The recorded load handshake only: the recording's own prompt exchange is replaced by the script.
  const load = readFixture("load");
  const firstPrompt = load.findIndex((row) => row.dir === "out" && row.msg.method === "session/prompt");
  const fixture = writeCustomFixture([...load.slice(0, firstPrompt), ...script]);
  const connections: AcpClientConnection[] = [];
  const loadSession = AcpClientConnection.prototype.loadSession;
  vi.spyOn(AcpClientConnection.prototype, "loadSession").mockImplementation(function (this: AcpClientConnection, request) {
    connections.push(this);
    return loadSession.call(this, request);
  });
  const factory = new AcpAgentRunBackendFactory({
    launchProfile: fakeAcpLaunchProfile("Fake Grok", () => ({ FAKE_ACP_FIXTURE: fixture, FAKE_ACP_REPORT_MCP_READY: "1" })),
    sessionProfile: grokBuildSessionProfile,
    definitions: { getAgentDefinitionById: async () => new AgentDefinition({
      id: "def-1", name: "Builder", role: "Engineer", description: "Builds", instructions: "Build.", toolNames: [] }) } as never,
    skills: { resolveSkillScope: () => "CONFIGURED", resolveConfiguredSkillBindingsForAgent: () => [] } as never,
    workspaces: { resolveWorkingDirectory: async () => makeTestTempDir("acp-695-ws-") },
    mcpSessions: createAgentToolMcpRunSessionsStub({ enabledTools: (input) => input.runtimeExposure.requestedToolNames }) as never,
    skillMaterializer: {
      materializeConfiguredWorkspaceSkills: async () => ({ materializedSkills: [], effectiveRequests: [] }),
      cleanupMaterializedWorkspaceSkills: async () => undefined,
    } as never,
    integrationRunAccess: null,
    providerRelayAccess: null,
  });
  const backend = await factory.beginPreparation({ kind: "restore", context: new AgentRunContext({
    runId: "run-grok-695",
    config: new AgentRunConfig({ agentDefinitionId: "def-1", llmModelIdentifier: "grok-4.7", autoExecuteTools: true,
      memoryDir: makeTestTempDir("acp-695-memory-"), runtimeKind: RuntimeKind.GROK_BUILD }),
    runtimeContext: new AcpAgentRunContext(SID),
  }) }).prepare() as AcpAgentRunBackend;
  cleanups.push(async () => { await backend.terminate(); });

  // Ahead of AgentRun's own listener: while closed, AgentRun receives none of the session's events yet.
  let releaseDelivery: () => void = () => undefined;
  let deliveryHeld: Promise<void> | null = null;
  backend.subscribeToSourceEventBatches(async () => { if (deliveryHeld) await deliveryHeld; });
  const holdDelivery = () => { deliveryHeld = new Promise((resolve) => { releaseDelivery = () => { deliveryHeld = null; resolve(); }; }); };

  const run = new AgentRun({ executionProfileKind: "general", context: backend.getContext(), backend, providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch } });
  const delivered: AgentRunEvent[] = [];
  run.subscribeToEvents((event) => { delivered.push(event); });
  const dispatches: Array<{ kind: string; result: unknown }> = [];
  const dispatch = backend.dispatchUserInput.bind(backend);
  /** Runs before the backend receives the first dispatched message: the agent's own turn opens in between. */
  let beforeFirstDispatch: (() => Promise<void>) | null = null;
  let afterFirstDispatch: (() => Promise<void>) | null = null;
  vi.spyOn(backend, "dispatchUserInput").mockImplementation(async (input) => {
    const before = beforeFirstDispatch; beforeFirstDispatch = null;
    if (before) await before();
    const result = await dispatch(input);
    dispatches.push({ kind: input.kind, result });
    const after = afterFirstDispatch; afterFirstDispatch = null;
    if (after) await after();
    return result;
  });
  const connection = () => connections.at(-1)!;
  const ownTurnId = () => String(backend.getLifecycleSnapshot().currentTurn.kind === "IDENTIFIED"
    ? (backend.getLifecycleSnapshot().currentTurn as { turnId: string }).turnId : "");
  const post = async (text: string) => {
    const facts: AgentRunInputLifecycle[] = [];
    const accepted = await run.postUserMessage(new AgentInputUserMessage(text), { lifecycleObserver: (fact) => { facts.push(fact); } });
    expect(accepted).toMatchObject({ accepted: true });
    return facts;
  };
  return {
    run, backend, delivered, dispatches, holdDelivery, releaseDelivery: () => releaseDelivery(), connection, ownTurnId, post,
    setBeforeFirstDispatch: (hook: () => Promise<void>) => { beforeFirstDispatch = hook; },
    setAfterFirstDispatch: (hook: () => Promise<void>) => { afterFirstDispatch = hook; },
  };
};

const forwardedTurnOf = (facts: AgentRunInputLifecycle[]) =>
  (facts.find((fact) => fact.kind === "forwarded") as { turnId: string | null } | undefined)?.turnId ?? null;
const textOf = (events: AgentRunEvent[], turnId: string) => events
  .filter((event) => event.eventType === AgentRunEventType.SEGMENT_CONTENT && event.payload.turn_id === turnId)
  .map((event) => String(event.payload.delta ?? "")).join("");

describe("ACP: a message meeting a turn the agent started on its own (autobyteus-695, AC-005)", () => {
  it("is refused once, keeps its place before a later message, and starts its turn after the agent's turn ends", async () => {
    const t = await startRun([...ownTurn(), ...inputTurn(99, "p-one", "ANSWER-ONE"), ...inputTurn(100, "p-two", "ANSWER-TWO")]);
    let agentTurnId = "";
    t.setBeforeFirstDispatch(async () => {
      t.holdDelivery(); // AgentRun learns of the agent's turn only later (AR-001)
      await t.connection().extension("_test/begin_own_turn", {});
      await waitFor(() => t.ownTurnId() !== "");
      agentTurnId = t.ownTurnId();
    });

    const first = await t.post("first message");
    await waitFor(() => t.dispatches.length === 1);
    expect(t.dispatches[0]).toEqual({ kind: "start_turn", result: {
      forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "The agent is running a turn it started on its own.",
      turnId: null, undeliveredRetryAsStart: true } });
    const second = await t.post("second message");
    await new Promise((resolve) => setTimeout(resolve, 300));
    // Refused once: nothing is dispatched again, and the later message does not overtake, while the agent's turn runs.
    expect(t.dispatches).toHaveLength(1);
    expect([...first, ...second].some((fact) => fact.kind === "failed")).toBe(false);
    expect(t.run.getInputStateSnapshot().entries.map((entry) => entry.state)).toEqual(["queued", "queued"]);

    t.releaseDelivery();
    await waitFor(() => t.delivered.some((event) => event.eventType === AgentRunEventType.TURN_STARTED && event.payload.turn_id === agentTurnId));
    expect(t.delivered.find((event) => event.eventType === AgentRunEventType.TURN_STARTED && event.payload.turn_id === agentTurnId)?.payload.origin).toBe("provider");
    expect(t.dispatches).toHaveLength(1);

    await t.connection().extension("_test/end_own_turn", {});
    await waitFor(() => first.some((fact) => fact.kind === "completed") && second.some((fact) => fact.kind === "completed"), 10_000);
    expect(t.dispatches.map((entry) => [entry.kind, (entry.result as { forwarded: boolean }).forwarded]))
      .toEqual([["start_turn", false], ["start_turn", true], ["start_turn", true]]);
    const firstTurn = forwardedTurnOf(first)!;
    const secondTurn = forwardedTurnOf(second)!;
    expect(new Set([firstTurn, secondTurn, agentTurnId]).size).toBe(3);
    expect(textOf(t.delivered, firstTurn)).toContain("ANSWER-ONE");
    expect(textOf(t.delivered, secondTurn)).toContain("ANSWER-TWO");
    // FIFO: the first message's turn started before the second's.
    const startIndex = (turnId: string) => t.delivered.findIndex((event) => event.eventType === AgentRunEventType.TURN_STARTED && event.payload.turn_id === turnId);
    expect(startIndex(firstTurn)).toBeLessThan(startIndex(secondTurn));
    expect([...first, ...second].some((fact) => fact.kind === "failed")).toBe(false);
  }, 30_000);

  it("does not wait when the agent's turn has already ended by the time the refusal is applied", async () => {
    const t = await startRun([...ownTurn(), ...inputTurn(99, "p-one", "ANSWER-ONE")]);
    let agentTurnId = "";
    t.setBeforeFirstDispatch(async () => {
      await t.connection().extension("_test/begin_own_turn", {});
      await waitFor(() => t.ownTurnId() !== "");
      agentTurnId = t.ownTurnId();
    });
    // The refusal is decided while the agent's turn runs; AgentRun sees that turn end before it applies the refusal.
    t.setAfterFirstDispatch(async () => {
      await t.connection().extension("_test/end_own_turn", {});
      await waitFor(() => t.delivered.some((event) => event.eventType === AgentRunEventType.TURN_COMPLETED && event.payload.turn_id === agentTurnId));
    });

    const first = await t.post("first message");
    await waitFor(() => first.some((fact) => fact.kind === "completed"), 10_000);
    expect(t.dispatches.map((entry) => [entry.kind, (entry.result as { forwarded: boolean }).forwarded]))
      .toEqual([["start_turn", false], ["start_turn", true]]);
    expect(t.dispatches[0]!.result).toMatchObject({ forwarded: false, undeliveredRetryAsStart: true });
    expect(textOf(t.delivered, forwardedTurnOf(first)!)).toContain("ANSWER-ONE");
    expect(first.some((fact) => fact.kind === "failed")).toBe(false);
  }, 30_000);
});

