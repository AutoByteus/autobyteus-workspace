import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentRunInputLifecycleObserver } from "../../../src/agent-execution/input/agent-run-input-contract.js";
import { MODEL_ROUTER_REQUEST_SENDER_ID } from "../../../src/agent-execution/domain/system-task-notification-senders.js";
import { proposeRuntimeAndModel, PROPOSE_RUNTIME_AND_MODEL_NOT_ROUTER } from "../../../src/agent-tools/model-routing/propose-runtime-and-model-contract.js";
import type { RuntimeRequest } from "../../../src/model-routing/domain/runtime-request.js";
import { ModelRouter } from "../../../src/model-routing/services/model-router.js";
import type { ModelRouterAgent } from "../../../src/model-routing/services/model-router-agent.js";
import type { ModelRouting } from "../../../src/model-routing/services/model-routing-binding.js";
import { ModelRoutingSessions } from "../../../src/model-routing/services/model-routing-sessions.js";
import { nodeFacts, expectRequestProcedure, routerEvents, requestFacts, testSessions } from "./model-routing-fixtures.js";

/** A switch request for an agent whose Codex limit was reached; Claude and AutoByteus are usable. */
const switchRequest = (): RuntimeRequest => ({
  subject: { kind: "usage_limit", from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol" } },
  agents: [{ address: "operator", name: "computer use operator", agentDefinitionId: "operator", role: null, mustStayOn: null,
    description: "Operates a browser.", why: { kind: "usage_limit", data: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol",
      blockedModels: ["gpt-sol", "gpt-mini"], resetAt: "2026-11-27T09:00:00.000Z" } } }],
  covered: [], delegation: null,
  launchContext: { kind: "switch", failed: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol" }, workspaceRootPath: "/work" },
  deadlineAt: Date.now() + 35_000,
  usable: [{ runtimeKind: "claude_agent_sdk", models: ["sonnet", "opus"] }, { runtimeKind: "autobyteus", models: ["deepseek-chat"] }],
});

const answer = { agent: "operator", runtime: "claude_agent_sdk", model: "opus", settings: { thinking: "high" },
  reason: "Claude worked well for it." };

describe("a switch is a runtime request", () => {
  it("accepts only the router, validates settings in the failed run's workspace and rejects a late answer", async () => {
    const validate = vi.fn(async ({ selection }) => ({ kind: "valid" as const, selection, continuation: "hand_over" as const }));
    const sessions = new ModelRoutingSessions({ validator: { validate } });
    const { requestId, outcome } = sessions.openSession("req_1", switchRequest(), nodeFacts());
    const routing = { sessions, agent: { storedRunId: async () => "router_run_1" } } as unknown as ModelRouting;
    const submit = (choices: unknown) => proposeRuntimeAndModel("router_run_1", { requestId, choices }, routing);
    await expect(proposeRuntimeAndModel("other", { requestId, choices: [answer] }, routing)).resolves.toEqual({
      text: PROPOSE_RUNTIME_AND_MODEL_NOT_ROUTER, isError: true });
    await expect(submit([{ ...answer, runtime: "codex_app_server" }])).resolves.toMatchObject({ isError: true });
    await expect(submit([{ ...answer, model: "haiku" }])).resolves.toMatchObject({ isError: true });
    await expect(submit([null])).resolves.toMatchObject({ isError: true, text: expect.stringContaining("expected an object") });
    expect(validate).not.toHaveBeenCalled();
    await expect(submit([answer])).resolves.toMatchObject({ isError: false });
    expect(validate).toHaveBeenCalledWith({ context: { handOver: "available", workspaceRootPath: "/work", currentModelIdentifier: null,
      runtimeKind: answer.runtime }, selection: { llmModelIdentifier: answer.model, llmConfig: answer.settings } });
    await expect(outcome).resolves.toMatchObject({ kind: "chosen", choices: [{ llmConfig: answer.settings }] });
    await expect(submit([answer])).resolves.toMatchObject({ isError: true, text: expect.stringContaining("no longer open") });
  });
});

type Behaviour = "answer" | "silent_turn";

const fakeAgent = (sessions: ModelRoutingSessions, behaviour: Behaviour) => {
  let idle = true;
  const listeners = new Set<() => void>();
  const setIdle = (value: boolean) => { idle = value; listeners.forEach((listener) => listener()); };
  const posted: { text: string; senderId: unknown }[] = [];
  const run = {
    runId: "router_run_1",
    ...routerEvents(),
    publishEvent: vi.fn(async () => undefined),
    postUserMessage: vi.fn(async (message: { content: string; metadata: Record<string, unknown> }, options: { lifecycleObserver?: AgentRunInputLifecycleObserver }) => {
      const requestId = /^Runtime request (\S+)\./.exec(message.content)![1]!;
      posted.push({ text: message.content, senderId: message.metadata.sender_id });
      setIdle(false);
      queueMicrotask(async () => {
        options.lifecycleObserver?.({ kind: "forwarded", acceptedAt: "2026-11-27T08:00:00.000Z", dispatchKind: "start_turn", turnId: "turn_1" });
        if (behaviour === "answer") await sessions.submit(requestId, [answer]);
        options.lifecycleObserver?.({ kind: "completed", turnId: "turn_1" });
        setIdle(true);
      });
      return { accepted: true, turnId: null };
    }),
  };
  const agent = {
    ensureRun: vi.fn(async () => run),
    storedRunId: vi.fn(async () => "router_run_1"),
    isIdle: () => idle,
    onIdleChange: (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); },
  };
  return { agent: agent as unknown as ModelRouterAgent, posted, run };
};

const routerOf = (behaviour: Behaviour = "answer") => {
  const sessions = testSessions();
  const fake = fakeAgent(sessions, behaviour);
  const requests = { ...requestFacts.requests, append: vi.fn(async () => {}) };
  return { requests, router: new ModelRouter({ ...requestFacts, requests,
    agent: fake.agent, sessions, readNodeRuntimes: async () => nodeFacts() }), ...fake };
};

describe("ModelRouter.requestRuntimeChoices (C-7)", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

  it("Model Routing off, or the router not active: failed with the reason, nothing posted", async () => {
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "false");
    const off = routerOf();
    await expect(off.router.requestRuntimeChoices(switchRequest(), nodeFacts())).resolves.toMatchObject({ kind: "failed", reason: "Model Routing is off" });
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "true");
    await expect(off.router.requestRuntimeChoices(switchRequest(), nodeFacts())).resolves.toMatchObject({ kind: "failed", reason: "Model Routing is off" });
    expect(off.posted).toHaveLength(0);
  });

  it("posts one switch request as a system notice and returns the router's checked answer", async () => {
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "true");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", "claude_agent_sdk");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", "sonnet");
    const { router, posted } = routerOf();
    await expect(router.requestRuntimeChoices(switchRequest(), nodeFacts())).resolves.toEqual({ kind: "chosen",
      choices: [{ address: "operator", runtimeKind: answer.runtime, llmModelIdentifier: answer.model, llmConfig: answer.settings, reason: answer.reason }] });
    expect(posted).toHaveLength(1);
    expect(posted[0]!.senderId).toBe(MODEL_ROUTER_REQUEST_SENDER_ID);
    const text = posted[0]!.text;
    expect(text).toMatch(/^Runtime request req_1\. .*propose_runtime_and_model \(requestId "req_1"\)/);
    expect(text).toContain("operator — computer use operator: Operates a browser.");
    expect(text).toContain("Why it needs a launch: its usage limit was reached on codex_app_server / gpt-sol; it resets 2026-11-27 09:00 UTC.");
    expect(text).not.toMatch(/Usable now|gpt-mini|claude_agent_sdk|sonnet|opus|deepseek-chat/);
    expect(text).not.toMatch(/last 30 days|earlier switches|Task kinds used/);
    expectRequestProcedure(text);
    expect(text).not.toContain("knowledge.md");
  });

  it.each([true, false])("a second failure waits six minutes, then is sent only if still open (%s)", async open => {
    vi.useFakeTimers();
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", "claude_agent_sdk");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", "sonnet");
    const { router, posted, run } = routerOf();
    const send = run.postUserMessage.getMockImplementation()!;
    run.postUserMessage.mockImplementationOnce(async (...args) => {
      await new Promise(resolve => setTimeout(resolve, 360_000));
      return send(...args);
    });
    const first = router.requestRuntimeChoices({ ...switchRequest(), deadlineAt: Date.now() + 595_000 }, nodeFacts());
    await vi.advanceTimersByTimeAsync(1_000);
    const second = router.requestRuntimeChoices({ ...switchRequest(), deadlineAt: Date.now() + 595_000, stillNeeded: async () => open }, nodeFacts());
    await vi.advanceTimersByTimeAsync(359_000);
    await expect(first).resolves.toMatchObject({ kind: "chosen" });
    await expect(second).resolves.toMatchObject({ kind: open ? "chosen" : "failed" });
    expect(posted).toHaveLength(open ? 2 : 1);
    if (open) expect(posted[1]!.text).toContain("Answer within 3 minutes 56 seconds.");
  });

  it("releases the queue when checking the open turn outlives the session, without a late post", async () => {
    vi.useFakeTimers();
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", "claude_agent_sdk");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", "sonnet");
    const { router, posted } = routerOf();
    let release!: () => void;
    const pending = new Promise<boolean>(resolve => { release = () => resolve(true); });
    const first = router.requestRuntimeChoices({ ...switchRequest(), stillNeeded: () => pending }, nodeFacts());
    await vi.advanceTimersByTimeAsync(35_000);
    await expect(first).resolves.toMatchObject({ kind: "failed", reason: "the Model Router request could not be prepared in time" });
    await expect(router.requestRuntimeChoices(switchRequest(), nodeFacts())).resolves.toMatchObject({ kind: "chosen" });
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(posted).toHaveLength(1);
    expect(posted[0]!.text).toMatch(/^Runtime request req_2/);
  });

  it("does not post a usage-limit request for a turn closed before dispatch", async () => {
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", "claude_agent_sdk");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", "sonnet");
    const { router, posted, requests } = routerOf();
    await expect(router.requestRuntimeChoices({ ...switchRequest(), stillNeeded: async () => false }, nodeFacts()))
      .resolves.toMatchObject({ kind: "failed", reason: "the failed turn is no longer open" });
    expect(requests.append).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      kind: "usage_limit", outcome: "cancelled", outcomeReason: { code: "NO_LONGER_NEEDED", detail: null },
    }));
    expect(posted).toHaveLength(0);
    await expect(router.requestRuntimeChoices(switchRequest(), nodeFacts())).resolves.toMatchObject({ kind: "chosen" });
  });

  it("UL-33: native TURN_FAILED wins synchronously over completed after a deferred turn association", async () => {
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", "autobyteus");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", "deepseek-chat");
    const { router, run, requests } = routerOf();
    const message = "Provider returned HTTP 400: invalid request";
    run.postUserMessage.mockImplementationOnce(async (_, { lifecycleObserver: notify }) => {
      notify!({ kind: "forwarded", acceptedAt: new Date().toISOString(), dispatchKind: "start_turn", turnId: null });
      run.failTurn("prior", "late classification");
      notify!({ kind: "turn_associated", turnId: "native" });
      run.failTurn("talk", "unrelated user conversation");
      run.failTurn("native", message);
      notify!({ kind: "completed", turnId: "native" });
      return { accepted: true, turnId: null };
    });
    const outcomeReason = { code: "TURN_FAILED", detail: message };
    await expect(router.requestRuntimeChoices(switchRequest(), nodeFacts())).resolves.toMatchObject({
      kind: "failed", ...outcomeReason,
    });
    expect(requests.append).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ outcome: "failed", outcomeReason }));
    expect(run.subscribers()).toBe(0);
  });

  it("a turn that ends without an answer fails the request", async () => {
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "true");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", "claude_agent_sdk");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", "sonnet");
    const { router, requests } = routerOf("silent_turn");
    await expect(router.requestRuntimeChoices(switchRequest(), nodeFacts()))
      .resolves.toMatchObject({ kind: "failed", reason: "the Model Router's turn ended without a decision" });
    expect(requests.append).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      kind: "usage_limit", outcome: "failed", outcomeReason: { code: "NO_ANSWER", detail: null },
    }));
  });
});
