import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../../../src/agent-execution/domain/agent-run-event.js";
import { CodexAgentRunContext } from "../../../../../../src/agent-execution/backends/codex/backend/codex-agent-run-context.js";
import { CodexThreadEventConverter } from "../../../../../../src/agent-execution/backends/codex/events/codex-thread-event-converter.js";
import { CodexThreadEventName } from "../../../../../../src/agent-execution/backends/codex/events/codex-thread-event-name.js";
import { projectCodexAgentLifecycleSnapshot } from "../../../../../../src/agent-execution/backends/codex/events/codex-status-projector.js";
import { CodexThread } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread.js";
import { CodexApprovalPolicy } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread-config.js";
import { createCodexThreadStartupGate } from "../../../../../../src/agent-execution/backends/codex/thread/codex-thread-startup-gate.js";
import { isCodexUnauthorizedError } from "../../../../../../src/agent-execution/backends/codex/thread/codex-sign-in-failure.js";
import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";
import { createTestRunWorkspaceSkills } from "../../../../../fixtures/run-workspace-skills-fixtures.js";

// Recorded from a signed-out Codex 0.173.0 app-server (ticket autobyteus-22, evidence SD-B1), IDs shortened.
const THREAD = "01a23cc6-a498-7391-a4f1-1c6bf8a5e3b5";
const TURN = "01a23cc6-a527-7b22-a822-7419b6d31b8e";
const HTTP_DETAIL = "unexpected status 401 Unauthorized: Missing bearer or basic authentication in header, url: wss://api.openai.com/v1/responses, cf-ray: a64402448a25e52d-TXL";
const retryNotice = (n: number, turnId = TURN) => ({
  error: {
    message: `Reconnecting... ${n}/5`,
    codexErrorInfo: { responseStreamDisconnected: { httpStatusCode: 401 } },
    additionalDetails: HTTP_DETAIL,
    misalignment: null,
  },
  willRetry: true, threadId: THREAD, turnId,
});
const finalError = {
  error: {
    message: "unexpected status 401 Unauthorized: Missing bearer or basic authentication in header, url: https://api.openai.com/v1/responses, cf-ray: a64402b88e9f7db4-TXL",
    codexErrorInfo: { httpConnectionFailed: { httpStatusCode: 401 } },
    additionalDetails: null,
    misalignment: null,
  },
  willRetry: false, threadId: THREAD, turnId: TURN,
};
const turnCompleted = (status: "failed" | "interrupted") => ({
  threadId: THREAD,
  turn: { id: TURN, status, error: status === "failed" ? finalError.error : null, items: [] },
});
const NOT_SIGNED_IN = "Codex App Server isn't signed in on the node this agent runs on. Sign in to Codex App Server in Settings → Agent Runtimes for that node.";

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void; reject: (error: Error) => void };
const deferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

const createHarness = (answers: {
  accountRead: () => Promise<unknown>;
  interrupt?: () => Promise<unknown>;
}) => {
  const client = {
    request: vi.fn(async (method: string) => {
      if (method === "account/read") return answers.accountRead();
      if (method === "turn/interrupt") return (answers.interrupt ?? (async () => ({})))();
      throw new Error(`unexpected request ${method}`);
    }),
    respondSuccess: vi.fn(),
    respondError: vi.fn(),
  };
  const runId = "run-sign-in";
  const thread = new CodexThread({
    runContext: new AgentRunContext({
      runId,
      config: new AgentRunConfig({
        runtimeKind: RuntimeKind.CODEX_APP_SERVER, agentDefinitionId: "agent-def", llmModelIdentifier: "gpt-5.4-mini",
        autoExecuteTools: true, workspaceId: "/tmp/codex-sign-in", llmConfig: null, memberExecutionContext: null,
      }),
      runtimeContext: new CodexAgentRunContext({ workspaceSkills: createTestRunWorkspaceSkills(),
        codexThreadConfig: {
          provider: null,
          model: "gpt-5.4-mini", workingDirectory: "/tmp/codex-sign-in", reasoningEffort: "medium", serviceTier: null,
          approvalPolicy: CodexApprovalPolicy.NEVER, sandbox: "workspace-write", baseInstructions: null,
          developerInstructions: null, dynamicTools: [],
        },
      }),
    }),
    client: client as never,
    startup: createCodexThreadStartupGate(),
  });
  const converter = new CodexThreadEventConverter(runId, "/tmp/codex-sign-in",
    () => projectCodexAgentLifecycleSnapshot({ ...thread.getStatusSnapshotSource(), isActive: true }));
  const events: AgentRunEvent[] = [];
  thread.subscribeAppServerMessages((message) => events.push(...converter.convert(message)));
  const notify = (method: string, params: Record<string, unknown>) => thread.handleAppServerNotification(method, params);
  const errors = () => events.filter((event) => event.eventType === AgentRunEventType.ERROR);
  const requests = (method: string) => client.request.mock.calls.filter(([name]) => name === method);
  notify(CodexThreadEventName.TURN_STARTED, { threadId: THREAD, turn: { id: TURN, status: "inProgress", items: [] } });
  return { thread, notify, errors, requests, events };
};

const signedOut = async () => ({ account: null, userId: null, requiresOpenaiAuth: true, workspaceRouting: null });
const signedIn = async () => ({ account: { type: "chatgpt", email: "someone@example.com" }, requiresOpenaiAuth: true });

describe("Codex turn that meets a 401 because Codex is not signed in (autobyteus-22 S-B1)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows one RUNTIME_NOT_SIGNED_IN error with Codex's text as details, interrupts the turn and drops Codex's own end", async () => {
    const logs: string[] = [];
    vi.spyOn(console, "info").mockImplementation((...args) => { logs.push(args.join(" ")); });
    vi.spyOn(console, "warn").mockImplementation((...args) => { logs.push(args.join(" ")); });
    const h = createHarness({ accountRead: signedOut });

    h.notify(CodexThreadEventName.ERROR, retryNotice(1));
    h.notify(CodexThreadEventName.ERROR, retryNotice(2));
    await flush();

    expect(h.requests("account/read")).toHaveLength(1);
    expect(h.requests("turn/interrupt")).toEqual([["turn/interrupt", { threadId: h.thread.threadId, turnId: TURN }]]);
    expect(h.errors()).toHaveLength(1);
    expect(h.errors()[0]).toMatchObject({
      statusHint: "ERROR",
      payload: {
        code: "RUNTIME_NOT_SIGNED_IN", message: NOT_SIGNED_IN, details: HTTP_DETAIL,
        error_scope: "turn", error_effect: "terminal", turn_id: TURN,
      },
    });
    expect(h.thread.activeTurnId).toBeNull();
    expect(h.thread.currentStatus).toBe("ERROR");

    // Codex's own end of the turn, in the order SD-B1 recorded it, then a failed status and both turn ends.
    h.notify(CodexThreadEventName.ERROR, retryNotice(3));
    h.notify(CodexThreadEventName.THREAD_STATUS_CHANGED, { threadId: THREAD, status: { type: "systemError" } });
    h.notify(CodexThreadEventName.ERROR, finalError);
    h.notify(CodexThreadEventName.THREAD_STATUS_CHANGED, { threadId: THREAD, turnId: TURN, status: { type: "failed" } });
    h.notify(CodexThreadEventName.TURN_COMPLETED, turnCompleted("failed"));
    h.notify(CodexThreadEventName.TURN_COMPLETED, turnCompleted("interrupted"));
    h.notify(CodexThreadEventName.THREAD_STATUS_CHANGED, { threadId: THREAD, status: { type: "idle" } });
    await flush();

    expect(h.errors()).toHaveLength(1);
    expect(h.events.some((event) => event.eventType === AgentRunEventType.TURN_COMPLETED)).toBe(false);
    expect(h.requests("account/read")).toHaveLength(1);
    expect(logs.some((line) => line.includes("RUNTIME_NOT_SIGNED_IN") && line.includes("run-sign-in"))).toBe(true);
    expect(logs.filter((line) => line.includes("://"))).toEqual([]);

    // The user sends again: the next turn's errors are its own.
    h.notify(CodexThreadEventName.TURN_STARTED, { threadId: THREAD, turn: { id: "turn-next", status: "inProgress", items: [] } });
    h.notify(CodexThreadEventName.ERROR, { error: { message: "Reconnecting... 1/5", codexErrorInfo: "serverOverloaded" }, willRetry: true, threadId: THREAD, turnId: "turn-next" });
    expect(h.errors().at(-1)?.payload).toMatchObject({ error_effect: "diagnostic", turn_id: "turn-next" });
  });

  it("drops a turn end Codex sends while the interrupt is in flight, and still marks the turn failed", async () => {
    const interrupt = deferred<unknown>();
    const h = createHarness({ accountRead: signedOut, interrupt: () => interrupt.promise });

    h.notify(CodexThreadEventName.ERROR, retryNotice(1));
    await flush();
    expect(h.requests("turn/interrupt")).toHaveLength(1);
    h.notify(CodexThreadEventName.TURN_COMPLETED, turnCompleted("interrupted"));
    h.notify(CodexThreadEventName.ERROR, finalError);
    expect(h.thread.activeTurnId).toBe(TURN);
    expect(h.errors()).toEqual([]);

    interrupt.resolve({});
    await flush();
    expect(h.errors().map((event) => event.payload.code)).toEqual(["RUNTIME_NOT_SIGNED_IN"]);
    expect(h.thread.activeTurnId).toBeNull();
    expect(h.thread.currentStatus).toBe("ERROR");
  });

  it("still shows the one error and ends the turn when the interrupt request fails", async () => {
    const warnings: string[] = [];
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation((...args) => { warnings.push(args.join(" ")); });
    const h = createHarness({ accountRead: signedOut, interrupt: async () => { throw new Error("Codex app server request timed out: turn/interrupt"); } });

    h.notify(CodexThreadEventName.ERROR, retryNotice(1));
    await flush();

    expect(h.errors().map((event) => event.payload.code)).toEqual(["RUNTIME_NOT_SIGNED_IN"]);
    expect(h.thread.currentStatus).toBe("ERROR");
    expect(warnings.some((line) => line.includes("turn/interrupt"))).toBe(true);
  });

  it("makes no claim when Codex is signed in (a transient 401): retry notices return after the check, Codex's own error ends the turn", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const reading = deferred<unknown>();
    const h = createHarness({ accountRead: () => reading.promise });

    h.notify(CodexThreadEventName.ERROR, retryNotice(1));
    h.notify(CodexThreadEventName.ERROR, retryNotice(2));
    expect(h.errors()).toEqual([]);

    reading.resolve(await signedIn());
    await flush();
    h.notify(CodexThreadEventName.ERROR, retryNotice(3));
    h.notify(CodexThreadEventName.ERROR, finalError);
    h.notify(CodexThreadEventName.TURN_COMPLETED, turnCompleted("failed"));

    expect(h.requests("account/read")).toHaveLength(1);
    expect(h.requests("turn/interrupt")).toEqual([]);
    expect(h.errors().map((event) => [event.payload.code, event.payload.error_effect])).toEqual([
      ["RUNTIME_ERROR", "diagnostic"],
      ["RUNTIME_ERROR", "terminal"],
      ["CODEX_TURN_FAILED", "terminal"],
    ]);
  });

  it.each([
    ["the sign-in read fails", async () => { throw new Error("Codex app server request timed out: account/read"); }],
    ["Codex reports no sign-in is required", async () => ({ account: null, requiresOpenaiAuth: false })],
  ])("keeps today's errors when %s", async (_case, accountRead) => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const h = createHarness({ accountRead });

    h.notify(CodexThreadEventName.ERROR, retryNotice(1));
    await flush();
    h.notify(CodexThreadEventName.ERROR, finalError);

    expect(h.requests("turn/interrupt")).toEqual([]);
    expect(h.errors().map((event) => event.payload.code)).toEqual(["RUNTIME_ERROR"]);
    expect(h.errors()[0].payload).toMatchObject({ error_effect: "terminal", turn_id: TURN });
  });

  it("makes no claim when the turn ended before the reading arrived", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const reading = deferred<unknown>();
    const h = createHarness({ accountRead: () => reading.promise });

    h.notify(CodexThreadEventName.ERROR, retryNotice(1));
    h.notify(CodexThreadEventName.ERROR, finalError);
    reading.resolve(await signedOut());
    await flush();
    h.notify(CodexThreadEventName.TURN_COMPLETED, turnCompleted("failed"));

    expect(h.requests("turn/interrupt")).toEqual([]);
    expect(h.errors().map((event) => event.payload.code)).toEqual(["RUNTIME_ERROR", "CODEX_TURN_FAILED"]);
  });

  it("shows a 401 notice for another turn than the active one as today, without a check", () => {
    const h = createHarness({ accountRead: signedOut });
    h.notify(CodexThreadEventName.ERROR, retryNotice(1, "turn-old"));
    expect(h.requests("account/read")).toEqual([]);
    expect(h.errors().map((event) => event.payload.error_effect)).toEqual(["diagnostic"]);
  });
});

describe("isCodexUnauthorizedError", () => {
  it.each([
    [{ responseStreamDisconnected: { httpStatusCode: 401 } }, true],
    [{ httpConnectionFailed: { httpStatusCode: 401 } }, true],
    [{ responseStreamConnectionFailed: { httpStatusCode: 401 } }, true],
    [{ responseTooManyFailedAttempts: { httpStatusCode: 401 } }, true],
    ["unauthorized", true],
    [{ httpConnectionFailed: { httpStatusCode: 403 } }, false],
    [{ responseStreamDisconnected: { httpStatusCode: null } }, false],
    ["usageLimitExceeded", false],
    [{ usageLimitExceeded: {} }, false],
    [undefined, false],
  ])("reads codexErrorInfo %j as unauthorized: %s", (codexErrorInfo, expected) => {
    expect(isCodexUnauthorizedError({ error: { message: "x", codexErrorInfo }, willRetry: true })).toBe(expected);
  });
});
