import { afterEach, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import type { TurnFailureRecord } from "../../../src/agent-execution/turn-failures/turn-failure-records.js";
import {
  MODEL_ROUTER_MODEL_SETTING_KEY, MODEL_ROUTER_RUNTIME_SETTING_KEY, MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY, MODEL_ROUTING_ENABLED_SETTING_KEY,
  MODEL_ROUTING_TIME_LIMIT_KEY, normalizeRoutingTimeLimit, readModelRoutingMode,
} from "../../../src/model-routing/model-routing-settings.js";
import { askMsLeft, SwitchProposals } from "../../../src/model-routing/services/switch-proposals.js";

/** autobyteus-771: the mode (contract § 3) and the failed turn's card preselection (contract § 5, AR-002). */
const settings = (values: Record<string, string | undefined>) =>
  vi.spyOn(appConfigProvider, "config", "get").mockReturnValue({ get: (key: string) => values[key] } as never);
const ROUTER = { [MODEL_ROUTER_RUNTIME_SETTING_KEY]: "claude_agent_sdk", [MODEL_ROUTER_MODEL_SETTING_KEY]: "sonnet" };

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe("readModelRoutingMode", () => {
  it.each(["0", "31", "bad", "3.5", "1e1", ""])("defaults invalid %j once and refuses persistence", value => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    settings({ ...ROUTER, [MODEL_ROUTING_TIME_LIMIT_KEY]: value });
    expect(readModelRoutingMode().timeLimitMs).toBe(600_000);
    expect(readModelRoutingMode().timeLimitMs).toBe(600_000);
    expect(warning).toHaveBeenCalledTimes(1);
    expect(normalizeRoutingTimeLimit(value)[0]).toBe(false);
  });

  it.each([1, 10, 30])("reads and saves %i whole minutes", minutes => {
    settings({ ...ROUTER, [MODEL_ROUTING_TIME_LIMIT_KEY]: String(minutes) });
    expect(readModelRoutingMode().timeLimitMs).toBe(minutes * 60_000);
    expect(normalizeRoutingTimeLimit(String(minutes))).toEqual([true, String(minutes)]);
  });

  it("absent means on; on is effective only with a router; auto-approve only while effectively on", () => {
    settings({});
    expect(readModelRoutingMode()).toEqual({ timeLimitMs: 600_000, enabled: false, autoApprove: false, reason: "ROUTER_NOT_SET" });
    settings({ ...ROUTER });
    expect(readModelRoutingMode()).toEqual({ timeLimitMs: 600_000, enabled: true, autoApprove: false, reason: null });
    settings({ ...ROUTER, [MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY]: "true" });
    expect(readModelRoutingMode()).toEqual({ timeLimitMs: 600_000, enabled: true, autoApprove: true, reason: null });
    settings({ [MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY]: "true" });
    expect(readModelRoutingMode()).toEqual({ timeLimitMs: 600_000, enabled: false, autoApprove: false, reason: "ROUTER_NOT_SET" });
  });

  it("OFF wins over ROUTER_NOT_SET", () => {
    settings({ [MODEL_ROUTING_ENABLED_SETTING_KEY]: "false" });
    expect(readModelRoutingMode()).toEqual({ timeLimitMs: 600_000, enabled: false, autoApprove: false, reason: "OFF" });
    settings({ ...ROUTER, [MODEL_ROUTING_ENABLED_SETTING_KEY]: "false", [MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY]: "true" });
    expect(readModelRoutingMode()).toEqual({ timeLimitMs: 600_000, enabled: false, autoApprove: false, reason: "OFF" });
  });
});

const FAILED_AT_S = 1_765_800_000;
const BASE = FAILED_AT_S * 1_000_000;
const failure = (overrides: Partial<TurnFailureRecord> = {}): TurnFailureRecord => ({
  turnId: "turn-1", ts: FAILED_AT_S, code: "USAGE_LIMIT", message: "weekly limit", errorKind: "usage_limit",
  runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", ...overrides,
} as TurnFailureRecord);
const HISTORY = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", llmConfig: {} };
const ROUTER_PICK = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { thinking: "high" } };
const root = { kind: "agent", runId: "run-a" } as const;
const event = { agentRunId: "run-a", data: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" } } as never;
const subject = { agentDefinitionId: "def-a", agentName: "A", agentDescription: null, runKind: "root_held", workspaceRootPath: "/w" } as const;

const setup = (start = FAILED_AT_S * 1000) => {
  settings(ROUTER);
  let current: TurnFailureRecord | null = failure();
  const publish = vi.fn();
  const choose = vi.fn(async () => ({ kind: "chosen" as const, launch: ROUTER_PICK,
    chosenBy: "model_router" as const, reason: "Sonnet is free.", routerFailure: null }));
  const fallbackLaunch = vi.fn(async () => ({ launch: HISTORY, chosenBy: "agent_history" as const, reason: "History" }));
  const service = new SwitchProposals({
    chooser: { choose, fallbackLaunch }, publish,
    failures: { openFailureOf: async () => current }, failureOf: () => current,
    facts: { of: async () => ({ memoryDir: "/mem", agentDefinitionId: "def-a", applicationOwned: true, workspaceRootPath: "/w" }) },
    now: () => start + (vi.isFakeTimers() ? Date.now() : 0),
  });
  return { service, publish, choose, fallbackLaunch,
    card: () => service.proposalFor(root, root.runId, "turn-1"),
    close: () => { current = null; } };
};

describe("live switch suggestions", () => {
  it("publishes the interim then the result; reads never re-ask; reclassification has a higher revision", async () => {
    const { card, choose, service, publish, fallbackLaunch } = setup();
    expect(await card()).toMatchObject({ status: "asking", revision: BASE, proposal: HISTORY });
    expect(fallbackLaunch).toHaveBeenCalledWith("def-a", true, { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" });
    await service.propose(event, subject);
    expect(publish.mock.calls[0]![1]).toMatchObject({ status: "asking", revision: BASE + 1, proposal: HISTORY });
    expect(publish.mock.invocationCallOrder[0]).toBeLessThan(choose.mock.invocationCallOrder[0]!);
    expect(await card()).toMatchObject({ status: "ready", revision: BASE + 2, proposal: ROUTER_PICK, askUntil: null });
    expect(choose).toHaveBeenCalledOnce();
    await service.propose(event, subject);
    service.dropFor(root.runId, "other");
    expect(await card()).toMatchObject({ revision: BASE + 4 });
    service.dropFor(root.runId, "turn-1");
    expect(await card()).toMatchObject({ revision: BASE });
  });

  it("never republishes a closed turn", async () => {
    const { service, close, publish, choose, card } = setup();
    choose.mockImplementationOnce(async () => {
      close();
      return { kind: "chosen", launch: ROUTER_PICK, chosenBy: "model_router", reason: "Free", routerFailure: null };
    });
    await service.propose(event, subject);
    expect(publish).toHaveBeenCalledOnce();
    expect(await card()).toMatchObject({ revision: BASE, status: "ready" });
    await service.propose(event, subject);
    expect(choose).toHaveBeenCalledOnce();
  });

  it("a restarted process reads only history, with no pending request or failure", async () => {
    const { service, publish } = setup();
    await service.propose(event, subject);
    const asking = publish.mock.calls[0]![1];
    const afterRestart = await setup(FAILED_AT_S * 1000 + 1).card();
    expect(afterRestart).toMatchObject({
      revision: BASE + 1_000, status: "ready", proposal: HISTORY, routerFailure: null,
    });
    expect(afterRestart.revision).toBeGreaterThan(asking.revision);
  });

  it("settles an early no-state read after the window without starting the router (AC-030)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    const { card, choose, publish } = setup();
    await vi.advanceTimersByTimeAsync(599_500);
    const early = await card();
    const end = FAILED_AT_S * 1000 + 600_000;
    expect(early).toMatchObject({ status: "asking", revision: BASE });
    expect(askMsLeft(early, end - 500)).toBe(500);
    expect(askMsLeft(early, end + 1)).toBe(0);
    await vi.advanceTimersByTimeAsync(3_500);
    const settled = await card();
    expect(settled).toMatchObject({ status: "ready", revision: BASE, proposal: HISTORY, routerFailure: null });
    expect(askMsLeft(settled, end + 3_000)).toBeNull();
    expect(choose).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it("caps the application wait at sixty seconds even before the listener starts", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    const { service } = setup();
    const read = service.settledProposalFor(root, root.runId, "turn-1");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(await read).toMatchObject({ status: "asking", proposal: HISTORY });
  });
});
