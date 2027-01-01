import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createStoppableAgentRun } from "../../helpers/stoppable-agent-run.js";
import { AgentRunPlatformNotices } from "../../../src/agent-execution/domain/agent-run-platform-notices.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { inputRowEvents } from "../../../src/agent-execution/input/agent-run-input-rows.js";
import type { AgentRunInputLifecycleObserver } from "../../../src/agent-execution/input/agent-run-input-contract.js";
import { MODEL_ROUTER_REQUEST_SENDER_ID } from "../../../src/agent-execution/domain/system-task-notification-senders.js";
import type { RouterRequestRecord } from "../../../src/model-routing/domain/router-request.js";
import { readRoutingState, usageLimitAction } from "../../../src/model-routing/model-routing-settings.js";
import { ModelRouter } from "../../../src/model-routing/services/model-router.js";
import type { ModelRouterAgent } from "../../../src/model-routing/services/model-router-agent.js";
import { ModelRoutingSessions } from "../../../src/model-routing/services/model-routing-sessions.js";
import { expectRequestProcedure, routerEvents, requestFacts, testSessions, nodeFacts, routingRequest, validChoices } from "./model-routing-fixtures.js";

type Behaviour = "answer" | "silent" | "fail_turn";

/**
 * A fake Model Router agent: its run takes each posted request in its own turn and answers through the sessions (as
 * `propose_runtime_and_model` would), stays silent, or fails the turn. Idle while no turn runs.
 */
const fakeAgent = (sessions: ModelRoutingSessions, behaviour: Behaviour = "answer") => {
  let idle = true;
  const listeners = new Set<() => void>();
  const setIdle = (value: boolean) => { idle = value; listeners.forEach((listener) => listener()); };
  const posted: { requestId: string; text: string; senderId: unknown; metadata: Record<string, unknown> }[] = [];
  const run = {
    runId: "router_run_1",
    ...routerEvents(),
    publishEvent: vi.fn(async () => undefined),
    postUserMessage: vi.fn(async (message: { content: string; metadata: Record<string, unknown> }, options: { lifecycleObserver?: AgentRunInputLifecycleObserver }) => {
      const requestId = /^Runtime request (\S+)\./.exec(message.content)![1]!;
      posted.push({ requestId, text: message.content, senderId: message.metadata.sender_id, metadata: message.metadata });
      setIdle(false);
      queueMicrotask(async () => {
        options.lifecycleObserver?.({ kind: "forwarded", acceptedAt: "2026-11-23T16:55:09.000Z", dispatchKind: "start_turn", turnId: `turn_${posted.length}` });
        if (behaviour === "answer") {
          await sessions.submit(requestId, validChoices());
          options.lifecycleObserver?.({ kind: "completed", turnId: `turn_${posted.length}` });
          setIdle(true);
        } else if (behaviour === "fail_turn") {
          options.lifecycleObserver?.({ kind: "failed", code: "PROVIDER_ERROR", message: "rate limited", turnId: null });
          setIdle(true);
        }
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
  return { agent: agent as unknown as ModelRouterAgent, run, posted };
};

const setup = (behaviour: Behaviour = "answer", facts = nodeFacts()) => {
  const sessions = testSessions();
  const fake = fakeAgent(sessions, behaviour);
  let latest: RouterRequestRecord | null = null;
  const requests = {
    append: vi.fn(async (row: RouterRequestRecord) => { latest = row; }),
    latestCounting: async () => latest,
  };
  const router = new ModelRouter({ ...requestFacts, requests,
    agent: fake.agent, sessions,
    readNodeRuntimes: async () => facts,
  });
  return { router, sessions, requests, ...fake };
};

const turnOn = (runtime = "codex_app_server", model = "gpt-sol") => {
  vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "true");
  vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", runtime);
  vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", model);
};

describe("ModelRouter (DS-003)", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

  it("REQ-002: Model Routing off: no delegation routing and nothing read; the status says OFF", async () => {
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "false");
    const read = vi.fn();
    const router = new ModelRouter({ ...requestFacts, agent: fakeAgent(testSessions()).agent, sessions: testSessions(),
      readNodeRuntimes: read });
    await expect(router.openDelegation()).resolves.toBeNull();
    expect(read).not.toHaveBeenCalled();
    await expect(router.status()).resolves.toMatchObject({ enabled: false, active: false, reasonCode: "OFF" });
  });

  it.each(["OFF", "ROUTER_NOT_SET"])("AC-9a: %s shows saved auto-approve without allowing routing", async reasonCode => {
    if (reasonCode === "OFF") turnOn();
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", String(reasonCode !== "OFF"));
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE", "true");
    const { router } = setup();
    await expect(router.status()).resolves.toMatchObject({ enabled: false, active: false, autoApprove: true, reasonCode });
    const mode = readRoutingState();
    expect(mode).toEqual({ enabled: false, autoApprove: false, reason: reasonCode });
    expect(usageLimitAction(mode, false)).toBe("off");
    await expect(router.openDelegation()).resolves.toBeNull();
  });

  it("supplement § 4: on but not set, signed out, not offered or blocked: not active, with the reason code and text", async () => {
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "true");
    const notSet = await setup().router.openDelegation();
    expect(notSet).toBeNull();
    await expect(setup().router.status()).resolves.toMatchObject({ enabled: false, autoApprove: false, active: false, reasonCode: "ROUTER_NOT_SET" });
    turnOn("antigravity_cli", "gemini");
    await expect(setup().router.status()).resolves.toMatchObject({ reasonCode: "SIGNED_OUT", reasonText: "Antigravity CLI is signed out" });
    turnOn("claude_agent_sdk", "opus");
    await expect(setup().router.status()).resolves.toMatchObject({ reasonCode: "MODEL_NOT_OFFERED" });
    turnOn("codex_app_server", "gpt-sol");
    await expect(setup("answer", nodeFacts({ codexBlocked: true })).router.status()).resolves.toMatchObject({
      active: false, reasonCode: "MODEL_BLOCKED", reasonParams: { until: "2026-10-30T20:57:00.000Z", limit: "weekly" },
      reasonText: "Codex App Server · gpt-sol is blocked until 2026-10-30 20:57 UTC (weekly)",
    });
    await expect(setup().router.status()).resolves.toMatchObject({ active: true, reasonCode: null, agentRunId: "router_run_1" });
  });

  it("routes one request through the agent's run: a system notice with the Task and agents but no catalog, answered by the tool", async () => {
    turnOn();
    const { router, posted, run } = setup();
    const routing = await router.openDelegation();
    expect(routing).toMatchObject({ notActiveReason: null, facts: expect.anything() });
    await expect(routing!.route(routingRequest())).resolves.toMatchObject({ kind: "chosen", choices: [
      { address: "/set/implementation_engineer", runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", llmConfig: { effort: "high" } },
      { address: "/set/code_reviewer", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" },
    ] });
    expect(posted).toHaveLength(1);
    expect(posted[0]!.senderId).toBe(MODEL_ROUTER_REQUEST_SENDER_ID);
    const text = posted[0]!.text;
    expect(text).toContain('Task autobyteus-303: "Agent runtimes tool"');
    expect(text).toContain("- /set/implementation_engineer — implementation engineer: Engineer: Implements the design.\n  Why it needs a launch: no default. It must stay on codex_app_server.");
    expect(text).toContain("Already set: /set/solution_designer → claude_agent_sdk / sonnet (agent default)");
    expect(text).not.toMatch(/Task kinds used|earlier switches|last 30 days/);
    expectRequestProcedure(text);
    expect(text).not.toContain("knowledge.md");
    expect(text).not.toMatch(/Usable now|gpt-sol|effort:|Delegated from|deepseek-chat/);
    expect(text).toContain("propose_runtime_and_model");
    // The request shows in the agent's conversation as a system notice: the run publishes it in the turn it enters
    // (its row step, autobyteus-688 C-3), with the request message's one notice id (autobyteus-526). The router publishes none.
    const noticeId = posted[0]!.metadata.message_id;
    expect(noticeId).toEqual(expect.any(String));
    expect(run.publishEvent).not.toHaveBeenCalled();
    const message = new AgentInputUserMessage(text, SenderType.SYSTEM, null, posted[0]!.metadata);
    expect(inputRowEvents("router-run", { message, turnId: "turn_1", prefaces: [] }).map((event) => event.payload)).toEqual([
      { sender_id: MODEL_ROUTER_REQUEST_SENDER_ID, content: text, message_id: noticeId, turn_id: "turn_1" }]);
  });

  it("sends a waiting skill notice before the router request in one turn and accepts the matching answer", async () => {
    turnOn();
    const { router, sessions, agent } = setup();
    const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "router-notice-"));
    try {
      const skill = {
        takePreface: vi.fn(async () => ({ id: "skill", text: "Skill changed.",
          presentation: { senderId: "system.skill_update_notifier", content: "Skill changed." } })),
        runPublished: vi.fn(), runReleased: vi.fn(), prefaceDelivered: vi.fn(), prefaceReturned: vi.fn(),
      };
      const target = createStoppableAgentRun({ runId: "router_run_1", agentDefinitionId: "router", memoryDir,
        inputPreface: new AgentRunPlatformNotices([skill]) });
      vi.mocked(agent.ensureRun).mockResolvedValue(target.run);
      const routing = await router.openDelegation();
      const answer = routing!.route(routingRequest());
      await vi.waitFor(() => expect(target.written).toHaveLength(1));
      const request = /^Skill changed\.\n\nRuntime request (\S+)\./.exec(target.written[0]!);
      expect(request).not.toBeNull();
      await sessions.submit(request![1]!, validChoices());
      await target.stopTurn();
      await expect(answer).resolves.toMatchObject({ kind: "chosen" });
      expect(skill.prefaceDelivered).toHaveBeenCalledOnce();
    } finally {
      await fs.rm(memoryDir, { recursive: true, force: true });
    }
  });

  it.each(["cold start", "restore before posting"] as const)(
    "ends a delegation on its deadline during %s and never posts it later (CR-007)", async phase => {
      vi.useFakeTimers();
      turnOn();
      const { router, agent, posted, sessions } = setup();
      const ensure = vi.mocked(agent.ensureRun);
      const ready = ensure.getMockImplementation()!;
      let release!: () => void;
      const blocked = new Promise<void>(resolve => { release = resolve; });
      if (phase === "restore before posting") ensure.mockImplementationOnce(ready);
      ensure.mockImplementationOnce(async launch => { await blocked; return ready(launch); });

      const routing = await router.openDelegation();
      const outcome = routing!.route(routingRequest());
      await vi.advanceTimersByTimeAsync(39_999);
      expect(sessions.isOpen("req_1")).toBe(true);
      await vi.advanceTimersByTimeAsync(1);
      expect(sessions.isOpen("req_1")).toBe(false);
      await expect(outcome).resolves.toEqual({ kind: "failed", reason: "the Model Router agent did not start in time" });

      release();
      await vi.advanceTimersByTimeAsync(0);
      expect(posted).toHaveLength(0);
      expect(ensure).toHaveBeenCalledTimes(phase === "cold start" ? 1 : 2);
      const next = (await router.openDelegation())!.route(routingRequest());
      await vi.advanceTimersByTimeAsync(0);
      await expect(next).resolves.toMatchObject({ kind: "chosen" });
      expect(posted.map(entry => entry.requestId)).toEqual(["req_2"]);
    });

  it("returns a startup error immediately and closes its session", async () => {
    turnOn();
    const { router, agent, posted, sessions } = setup();
    vi.mocked(agent.ensureRun).mockRejectedValueOnce(new Error("runtime unavailable"));
    await expect((await router.openDelegation())!.route(routingRequest())).resolves.toEqual({
      kind: "failed", reason: "the Model Router agent could not start (runtime unavailable)",
    });
    expect(sessions.isOpen("req_1")).toBe(false);
    expect(posted).toHaveLength(0);
  });

  it("uses the configured window once and gives the router only the remaining time", async () => {
    vi.useFakeTimers();
    turnOn();
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES", "10");
    const { router, posted } = setup();
    const routing = await router.openDelegation(3_600_000);
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES", "20");
    await vi.advanceTimersByTimeAsync(360_000);
    await routing!.route(routingRequest());
    expect(posted[0]!.text).toContain("Answer within 4 minutes.");
    await (await router.openDelegation(3_600_000))!.route(routingRequest());
    expect(posted[1]!.text).toContain("Answer within 20 minutes.");
  });

  it("below the start floor no router turn opens", async () => {
    turnOn();
    const { router, posted } = setup();
    const routing = await router.openDelegation(19_999);
    await expect(routing!.route(routingRequest())).resolves.toMatchObject({ kind: "failed" });
    expect(posted).toHaveLength(0);
  });

  it("QR-001: no valid answer within 40 s is a router failure", async () => {
    vi.useFakeTimers();
    turnOn();
    const { router, run } = setup("silent");
    const routing = await router.openDelegation();
    const outcome = routing!.route(routingRequest());
    await vi.advanceTimersByTimeAsync(40_000);
    expect(run.subscribers()).toBe(0);
    await expect(outcome).resolves.toEqual({ kind: "failed", reason: "no valid answer by the delegation deadline" });
  });

  it("SR-012: the turn carrying the request fails, so the routing fails at once with that reason", async () => {
    turnOn();
    const { router, requests } = setup("fail_turn");
    const routing = await router.openDelegation();
    await expect(routing!.route(routingRequest())).resolves.toEqual({ kind: "failed", reason: "the Model Router's turn failed (rate limited)" });
    expect(requests.append).toHaveBeenCalledOnce();
    await expect(router.status()).resolves.toMatchObject({
      active: true, lastFailedRequest: { requestId: "req_1", code: "TURN_FAILED", detail: "rate limited" },
    });
    turnOn("claude_agent_sdk", "sonnet");
    await expect(router.status()).resolves.toMatchObject({ active: true, lastFailedRequest: null });
  });

  it("AC-006: three delegations at once each get their choices, one routing request per turn, in arrival order", async () => {
    turnOn();
    const { router, posted, run } = setup();
    const outcomes = await Promise.all([1, 2, 3].map(async () => (await router.openDelegation())!.route(routingRequest())));
    expect(outcomes.map((outcome) => outcome.kind)).toEqual(["chosen", "chosen", "chosen"]);
    expect(posted.map((entry) => entry.requestId)).toEqual(["req_1", "req_2", "req_3"]);
    expect(run.postUserMessage).toHaveBeenCalledTimes(3);
  });

  it("settles only the forwarded turn and keeps the queue held until the input ends", async () => {
    vi.useFakeTimers();
    turnOn("autobyteus", "deepseek-chat");
    const { router, run, requests, sessions } = setup();
    // Even when the run reports idle, the posted message still holds the queue.
    run.postUserMessage.mockImplementationOnce(async (_, { lifecycleObserver: notify }) => {
      notify!({ kind: "forwarded", acceptedAt: new Date().toISOString(), dispatchKind: "start_turn", turnId: "carrying" });
      return { accepted: true, turnId: null };
    });
    const first = (await router.openDelegation())!.route(routingRequest());
    const next = (await router.openDelegation())!.route(routingRequest());
    await vi.advanceTimersByTimeAsync(0);
    run.failTurn("other", "late failure");
    expect(sessions.isOpen("req_1")).toBe(true);
    run.failTurn("carrying", "provider failed");
    expect(sessions.isOpen("req_1")).toBe(false);
    await expect(first).resolves.toMatchObject({ kind: "failed", reason: expect.stringContaining("provider failed") });
    expect(run.subscribers()).toBe(0);
    await expect(router.status()).resolves.toMatchObject({
      lastFailedRequest: { requestId: "req_1", code: "TURN_FAILED", detail: "provider failed" },
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(run.postUserMessage).toHaveBeenCalledOnce();
    run.postUserMessage.mock.calls[0]![1].lifecycleObserver!({ kind: "completed", turnId: "carrying" });
    await vi.advanceTimersByTimeAsync(0);
    await expect(next).resolves.toMatchObject({ kind: "chosen" });
    expect(requests.append).toHaveBeenCalledTimes(2);
    expect(run.subscribers()).toBe(0);
  });

  it("stopping the carrying turn fails both the posted and waiting sessions immediately", async () => {
    vi.useFakeTimers();
    turnOn();
    const { router, posted, run, requests } = setup("silent");
    const calls = await Promise.all([1, 2].map(() => router.openDelegation(3_600_000)));
    const outcomes = calls.map(call => call!.route(routingRequest()));
    await vi.advanceTimersByTimeAsync(0);
    run.postUserMessage.mock.calls[0]![1].lifecycleObserver!({ kind: "interrupted", turnId: "turn_1" });
    for (const outcome of outcomes) await expect(outcome).resolves.toEqual({ kind: "failed", reason: "the Model Router's turn was interrupted" });
    expect(requests.append.mock.calls.map(([r]) => r.outcomeReason?.code)).toEqual(["STOPPED", "STOPPED"]);
    expect(posted).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("offline fails waiting calls, rejects stale answers and leaves a late interruption scoped to its old turn", async () => {
    vi.useFakeTimers();
    turnOn();
    const { router, sessions, run, agent } = setup("silent");
    const posted = (await router.openDelegation())!.route(routingRequest());
    const waiting = (await router.openDelegation())!.route(routingRequest());
    await vi.advanceTimersByTimeAsync(0);
    const old = run.postUserMessage.mock.calls[0]![1].lifecycleObserver!;
    router.agentStopped();
    await expect(waiting).resolves.toEqual({ kind: "failed", reason: "the Model Router agent stopped" });
    await expect(sessions.submit("req_1", validChoices())).resolves.toMatchObject({ accepted: false });

    vi.spyOn(agent, "isIdle").mockReturnValue(true);
    const fresh = (await router.openDelegation())!.route(routingRequest());
    await vi.advanceTimersByTimeAsync(0);
    expect(run.postUserMessage).toHaveBeenCalledTimes(2);
    old({ kind: "interrupted", turnId: "turn_1" });
    await expect(posted).resolves.toEqual({ kind: "failed", reason: "the Model Router's turn was interrupted" });
    await expect(sessions.submit("req_3", validChoices())).resolves.toMatchObject({ accepted: true });
    await expect(fresh).resolves.toMatchObject({ kind: "chosen" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps the posted turn's deadline if offline is not followed by a lifecycle fact", async () => {
    vi.useFakeTimers();
    turnOn();
    const { router } = setup("silent");
    const call = (await router.openDelegation())!.route(routingRequest());
    await vi.advanceTimersByTimeAsync(0);
    router.agentStopped();
    await vi.advanceTimersByTimeAsync(40_000);
    await expect(call).resolves.toEqual({ kind: "failed", reason: "no valid answer by the delegation deadline" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(["Model Routing was turned off", "the Model Router was replaced"])("ends posted and waiting calls when %s", async reason => {
    vi.useFakeTimers();
    turnOn();
    const { router, posted, requests } = setup("silent");
    const calls = await Promise.all([router.openDelegation(), router.openDelegation()]);
    const results = calls.map(call => call!.route(routingRequest()));
    await vi.advanceTimersByTimeAsync(0);
    const code = reason.includes("off") ? "TURNED_OFF" : "ROUTER_CHANGED";
    router.cancelRequests(code, reason);
    for (const result of results) await expect(result).resolves.toEqual({ kind: "failed", reason });
    expect(requests.append.mock.calls.map(([r]) => [r.outcome, r.outcomeReason?.code])).toEqual([
      ["cancelled", code], ["cancelled", code],
    ]);
    expect(posted).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("SR-016: a request that waits past its budget behind a busy run is never sent: 'the Model Router was busy'", async () => {
    vi.useFakeTimers();
    turnOn();
    const { router, requests, posted } = setup("silent");
    const first = (await router.openDelegation())!.route(routingRequest());
    await vi.advanceTimersByTimeAsync(10_000);
    const second = (await router.openDelegation())!.route(routingRequest());
    await vi.advanceTimersByTimeAsync(40_000);
    await expect(first).resolves.toEqual({ kind: "failed", reason: "no valid answer by the delegation deadline" });
    await expect(second).resolves.toEqual({ kind: "failed", reason: "the Model Router was busy" });
    expect(requests.append.mock.calls.map(([r]) => r.outcomeReason)).toEqual([
      { code: "TIME_LIMIT", detail: "answering" }, { code: "BUSY", detail: null },
    ]);
    expect(posted).toHaveLength(1);
  });
});

describe("ModelRouter with the real ModelRouterAgent: a failed router turn (CRR-003 CR-005, MR-09)", () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it.each(["failed", "interrupted"])("MR-09: preserves the %s turn reason and routes the first request after restore", async cause => {
    turnOn();
    const fs = await import("node:fs/promises");
    const os = await import("node:os");
    const path = await import("node:path");
    const { ModelRouterAgent: RealAgent } = await import("../../../src/model-routing/services/model-router-agent.js");
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "router-failed-turn-"));
    try {
      const sessions = testSessions();
      /** One run object per activation: the first fails its turn and stops (as Antigravity after a CLI error); a restored one answers. */
      let activations = 0;
      const posted: string[] = [];
      const makeRun = (runId: string) => {
        const attempt = ++activations;
        let active = true;
        const listeners = new Set<(event: unknown) => void>();
        const emit = (event: unknown) => listeners.forEach((listener) => listener(event));
        const offline = () => emit({ eventType: "AGENT_STATUS", payload: { status: "offline" } });
        return {
          offline, runId, isActive: () => active, getStatusSnapshot: () => ({ status: "idle" }),
          subscribeToEvents: (listener: (event: unknown) => void) => { listeners.add(listener); return () => listeners.delete(listener); },
          publishEvent: vi.fn(async () => undefined),
          postUserMessage: vi.fn(async (message: { content: string }, options: { lifecycleObserver?: AgentRunInputLifecycleObserver }) => {
            const requestId = /^Runtime request (\S+)\./.exec(message.content)![1]!;
            posted.push(`${attempt}:${requestId}`);
            queueMicrotask(async () => {
              emit({ eventType: "AGENT_STATUS", payload: { status: "running" } });
              options.lifecycleObserver?.({ kind: "forwarded", acceptedAt: "2026-11-23T16:55:09.000Z", dispatchKind: "start_turn", turnId: `turn_${attempt}` });
              if (attempt === 1) {
                emit({ eventType: "AGENT_STATUS", payload: { status: "error" } });
                active = false;
                if (cause === "interrupted") {
                  // The crash publishes offline before the input's own lifecycle outcome.
                  offline();
                  offline();
                  options.lifecycleObserver?.({ kind: "interrupted", turnId: `turn_${attempt}` });
                } else {
                  options.lifecycleObserver?.({ kind: "failed", code: "AGY_PROCESS_ERROR", message: "Antigravity runtime stopped unexpectedly.", turnId: `turn_${attempt}` });
                }
              } else {
                await sessions.submit(requestId, validChoices());
                options.lifecycleObserver?.({ kind: "completed", turnId: `turn_${attempt}` });
                emit({ eventType: "AGENT_STATUS", payload: { status: "idle" } });
              }
            });
            return { accepted: true, turnId: null };
          }),
        };
      };
      let current: ReturnType<typeof makeRun> | null = null;
      const agentRuns = {
        createAgentRun: vi.fn(async () => { current = makeRun("router_run_1"); return { runId: "router_run_1" }; }),
        terminateAgentRunAsOwner: vi.fn(), switchRuntimeInPlaceAsOwner: vi.fn(), getRunMetadata: vi.fn(),
        getAgentRun: vi.fn(() => (current && current.isActive() ? current : null) as never),
        resolveInputReadyAgentRun: vi.fn(async () => {
          if (!current!.isActive()) {
            current!.offline(); // canonical termination of the old activation during restore
            current = makeRun("router_run_1");
          }
          return current as never;
        }),
      };
      const agent = new RealAgent({ agentRuns, onStopped: () => router.agentStopped(),
        stateDir: path.join(root, "model-routing"),
        internalWorkspaces: { pathFor: (id: string) => path.join(root, "internal-workspaces", id) } });
      const router = new ModelRouter({ ...requestFacts, agent, sessions, readNodeRuntimes: async () => nodeFacts() });

      await expect((await router.openDelegation())!.route(routingRequest())).resolves.toEqual({ kind: "failed",
        reason: cause === "interrupted" ? "the Model Router's turn was interrupted" : "the Model Router's turn failed (Antigravity runtime stopped unexpectedly.)" });
      const startedAt = Date.now();
      await expect((await router.openDelegation())!.route(routingRequest())).resolves.toMatchObject({ kind: "chosen" });
      expect(Date.now() - startedAt).toBeLessThan(2_000);
      expect(posted).toEqual(["1:req_1", "2:req_2"]);
      expect(agentRuns.createAgentRun).toHaveBeenCalledTimes(1);
      expect(agentRuns.resolveInputReadyAgentRun).toHaveBeenCalled();
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});

describe("router request boundaries", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it("records a refused post against the run that declined it", async () => {
    turnOn();
    const { run, router, requests } = setup();
    run.postUserMessage.mockResolvedValueOnce({ accepted: false, turnId: null });
    await (await router.openDelegation())!.route(routingRequest());
    expect(requests.append).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      routerRunId: run.runId, outcome: "failed", outcomeReason: { code: "NOT_TAKEN", detail: "not accepted" },
    }));
  });

  it("does not lose an answer if writing the log fails", async () => {
    turnOn();
    const { router, requests } = setup();
    requests.append.mockRejectedValueOnce(new Error("disk full"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect((await router.openDelegation())!.route(routingRequest())).resolves.toMatchObject({ kind: "chosen" });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("req_1"), expect.any(Error));
  });

  it("records a bounded detail when the run cannot start", async () => {
    turnOn();
    const { agent, router, requests } = setup();
    vi.mocked(agent.ensureRun).mockRejectedValueOnce(new Error("x".repeat(400)));
    await (await router.openDelegation())!.route(routingRequest());
    expect(requests.append).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      routerRunId: null, outcome: "failed", outcomeReason: { code: "START_FAILED", detail: "x".repeat(300) },
    }));
  });

  it("writes one request for a multi-agent answer and none while off", async () => {
    turnOn();
    const { router, requests } = setup();
    await (await router.openDelegation())!.route(routingRequest());
    expect(requests.append).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      requestId: "req_1", outcome: "answered", outcomeReason: null, kind: "start",
      subject: { kind: "start", taskTitle: "Agent runtimes tool", taskKey: "autobyteus-303", target: "Software Engineering Team" },
      choices: [expect.objectContaining({ agent: "/set/implementation_engineer", llmConfig: { effort: "high" } }),
        expect.objectContaining({ agent: "/set/code_reviewer" })],
    }));
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "false");
    expect(await router.openDelegation()).toBeNull();
    expect(requests.append).toHaveBeenCalledOnce();
  });

  it("records the refusal even when no run carried the request", async () => {
    turnOn();
    const { router, requests } = setup("answer", nodeFacts({ codexBlocked: true }));
    await (await router.openDelegation())!.route(routingRequest());
    expect(requests.append).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      outcome: "failed", routerRunId: null, choices: [], outcomeReason: { code: "NOT_ACTIVE", detail: expect.stringContaining("blocked") },
    }));
  });
});
