import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import type { TurnFailureRecord } from "../../../src/agent-execution/turn-failures/turn-failure-records.js";
import {
  MODEL_ROUTER_MODEL_SETTING_KEY, MODEL_ROUTER_RUNTIME_SETTING_KEY, MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY, MODEL_ROUTING_ENABLED_SETTING_KEY,
  MODEL_ROUTING_TIME_LIMIT_KEY, normalizeRoutingTimeLimit, readModelRoutingMode,
} from "../../../src/model-routing/model-routing-settings.js";
import { ProposalLog } from "../../../src/model-routing/stores/proposal-log.js";
import { SwitchProposals } from "../../../src/model-routing/services/switch-proposals.js";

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
const failure = (overrides: Partial<TurnFailureRecord> = {}): TurnFailureRecord => ({
  turnId: "turn-1", ts: FAILED_AT_S, code: "USAGE_LIMIT", message: "weekly limit", errorKind: "usage_limit",
  runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", ...overrides,
} as TurnFailureRecord);
const HISTORY = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", llmConfig: null };
const ROUTER_PICK = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { thinking: "high" } };
const root = { kind: "agent", runId: "run-a" } as const;
const event = { agentRunId: "run-a", data: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" } } as never;
const subject = { agentDefinitionId: "def-a", agentName: "A", agentDescription: null, runKind: "root_held", workspaceRootPath: "/w" } as const;

const proposals = (options: Readonly<{ now: number; record?: TurnFailureRecord | null; applicationOwned?: boolean; open?: TurnFailureRecord | null; log?: ProposalLog }>) => {
  const stored: unknown[] = [];
  const choose = vi.fn(async () => ({ kind: "chosen", launch: ROUTER_PICK, chosenBy: "model_router", reason: "Sonnet is free.", routerFailure: null }));
  const fallbackLaunch = vi.fn(async () => ({ launch: HISTORY, chosenBy: "agent_history", reason: null }));
  const service = new SwitchProposals({
    chooser: { choose, fallbackLaunch } as never,
    log: options.log ?? {
      unanswered: async () => [],
      append: async (line) => { stored.push(line); },
      latestFor: async (agentRunId, turnId) => (stored as { agentRunId: string; turnId: string }[])
        .filter((line) => line.agentRunId === agentRunId && line.turnId === turnId).at(-1) as never ?? null,
    },
    failures: { openFailureOf: async () => (options.open === undefined ? failure() : options.open) },
    failureOf: () => (options.record === undefined ? failure() : options.record),
    facts: { of: async () => ({ memoryDir: "/m", agentDefinitionId: "def-a", applicationOwned: options.applicationOwned ?? false, workspaceRootPath: null }) },
    now: () => options.now,
  });
  return { service, stored, choose, fallbackLaunch };
};

describe("SwitchProposals", () => {
  it("asks the chooser with the answer due 595 s after the failure, and stores the proposal for that failed turn", async () => {
    settings({ ...ROUTER });
    const { service, stored, choose } = proposals({ now: FAILED_AT_S * 1000 + 1_000 });
    await service.propose(event, subject);
    expect(stored.shift()).toMatchObject({ status: "asking", askUntil: FAILED_AT_S * 1000 + 600_000, proposal: null });
    expect(choose).toHaveBeenCalledWith(expect.objectContaining({ agentDefinitionId: "def-a" }), FAILED_AT_S * 1000 + 595_000);
    expect(stored).toEqual([expect.objectContaining({ agentRunId: "run-a", turnId: "turn-1", proposal: ROUTER_PICK, proposedBy: "model_router", reason: "Sonnet is free." })]);
    await expect(service.proposalFor(root, "run-a", "turn-1")).resolves.toEqual({
      status: "ready", proposal: ROUTER_PICK, proposedBy: "model_router", reason: "Sonnet is free.", routerFailure: null });
  });

  it("reopens the stored window after a settings change and settles at the original boundary", async () => {
    settings({ ...ROUTER });
    let now = FAILED_AT_S * 1000;
    const h = proposals({ get now() { return now; } });
    await h.service.propose(event, subject);
    h.stored.pop(); // only the opening line survived
    settings({ ...ROUTER, [MODEL_ROUTING_TIME_LIMIT_KEY]: "20" });
    now += 599_999;
    await expect(h.service.proposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "asking", askUntil: now + 1 });
    now++;
    await expect(h.service.proposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({
      status: "ready", proposal: HISTORY, routerFailure: expect.stringContaining("did not answer"),
    });
    await expect(proposals({ now }).service.proposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "asking", askUntil: now + 600_000 });
  });

  it("stores nothing without an open failed turn (no card exists)", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const { service, stored, choose } = proposals({ now: 0, open: null });
    await service.propose(event, subject);
    expect(choose).not.toHaveBeenCalled();
    expect(stored).toEqual([]);
  });

  it("while the router is asked: asking with the history pick, until 600 s after the failure; then ready with it", async () => {
    settings({ ...ROUTER });
    const asking = await proposals({ now: FAILED_AT_S * 1000 + 599_999 }).service.proposalFor(root, "run-a", "turn-1");
    expect(asking).toMatchObject({ status: "asking", proposal: HISTORY, proposedBy: "agent_history" });
    const late = await proposals({ now: FAILED_AT_S * 1000 + 600_000 }).service.proposalFor(root, "run-a", "turn-1");
    expect(late).toMatchObject({ status: "ready", proposal: HISTORY });
  });

  it("a queued router request that reaches its due time: the card stops asking at 600 s with the history pick", async () => {
    settings({ ...ROUTER });
    const h = proposals({ now: FAILED_AT_S * 1000 + 596_000 });
    h.choose.mockResolvedValueOnce({ kind: "chosen", launch: HISTORY, chosenBy: "agent_history", reason: null,
      routerFailure: "The Model Router did not answer in time." } as never);
    await h.service.propose(event, subject);
    await expect(h.service.proposalFor(root, "run-a", "turn-1")).resolves.toEqual({ status: "ready", proposal: HISTORY,
      proposedBy: "agent_history", reason: null, routerFailure: "The Model Router did not answer in time." });
  });

  it("a late classification counts the window from the re-emitted failure record", async () => {
    settings({ ...ROUTER });
    const reclassifiedAt = FAILED_AT_S + 120;
    const h = proposals({ now: reclassifiedAt * 1000 + 5_000, record: failure({ ts: reclassifiedAt }), open: failure({ ts: reclassifiedAt }) });
    await expect(h.service.proposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "asking" });
    await h.service.propose(event, subject);
    expect(h.choose).toHaveBeenCalledWith(expect.anything(), reclassifiedAt * 1000 + 595_000);
  });

  it("does not ask: Model Routing effectively off, a failure that is not a usage limit, or a root-held run with auto-approve on", async () => {
    const now = FAILED_AT_S * 1000 + 1_000;
    settings({});
    await expect(proposals({ now }).service.proposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "ready", proposal: HISTORY });
    settings({ ...ROUTER });
    await expect(proposals({ now, record: failure({ errorKind: "other" as never }) }).service.proposalFor(root, "run-a", "turn-1"))
      .resolves.toMatchObject({ status: "ready" });
    settings({ ...ROUTER, [MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY]: "true" });
    await expect(proposals({ now }).service.proposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "ready" });
    // An application's run is never switched behind the app: it is still asked with auto-approve on.
    await expect(proposals({ now, applicationOwned: true }).service.proposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "asking" });
  });

  it("an application opened at +10 s waits for the stored pick at +25 s, even with auto-approval", async () => {
    settings({ ...ROUTER, [MODEL_ROUTING_AUTO_APPROVE_SETTING_KEY]: "true" });
    vi.useFakeTimers({ now: FAILED_AT_S * 1000 + 10_000 });
    const h = proposals({ get now() { return Date.now(); }, applicationOwned: true });
    const received = vi.fn();
    const pending = h.service.settledProposalFor(root, "run-a", "turn-1").then(received);
    await vi.advanceTimersByTimeAsync(14_999);
    expect(received).not.toHaveBeenCalled();
    await h.service.propose(event, { ...subject, runKind: "application_owned" });
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(received).toHaveBeenCalledWith(expect.objectContaining({ status: "ready", proposal: ROUTER_PICK }));
    expect(vi.getTimerCount()).toBe(0);
  });

  it("V50: caps the app wait at 60 s from the read, without shortening the card window", async () => {
    settings({ ...ROUTER });
    vi.useFakeTimers({ now: FAILED_AT_S * 1000 + 20_000 });
    const h = proposals({ get now() { return Date.now(); }, applicationOwned: true });
    const received = vi.fn();
    const pending = h.service.settledProposalFor(root, "run-a", "turn-1").then(received);
    await vi.advanceTimersByTimeAsync(59_999);
    expect(received).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(received).toHaveBeenCalledWith(expect.objectContaining({
      status: "asking", askUntil: FAILED_AT_S * 1000 + 600_000, proposal: HISTORY, routerFailure: null,
    }));
    await pending;
    expect(vi.getTimerCount()).toBe(0);
    await h.service.propose(event, { ...subject, runKind: "application_owned" });
    await expect(h.service.proposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "ready", proposal: ROUTER_PICK });
    await expect(h.service.settledProposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "ready", proposal: ROUTER_PICK });
  });

  it("V51: closes each interrupted turn once across log rotations; only a card read computes history", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "proposal-restart-"));
    try {
      const now = FAILED_AT_S * 1000 + 20_000;
      const sealed = new ProposalLog({ dir, rotationLimitBytes: 1, now: () => new Date(now) });
      const base = {
        agentRunId: "run-a", turnId: "turn-1", agentDefinitionId: "def-a", at: new Date(now).toISOString(),
        from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" }, need: { kind: "usage_limit" },
        proposal: null, proposedBy: null, reason: null, routerFailure: null,
      } as const;
      const open = { ...base, status: "asking", askUntil: now + 580_000 } as const;
      await sealed.append(open);
      await sealed.append({ ...open, turnId: "done" });
      await sealed.append({ ...open, turnId: "legacy" });
      const log = new ProposalLog({ dir });
      await log.append(open);
      await log.append({ ...open, agentRunId: "run-b" });
      await log.append({ ...base, turnId: "done", status: "ready" });
      await log.append({ ...base, turnId: "legacy", proposal: ROUTER_PICK, proposedBy: "model_router" });
      await fs.appendFile(path.join(dir, "proposals_active.jsonl"), JSON.stringify({ ...base, status: "ready" })); // torn write
      const append = vi.spyOn(log, "append");
      const h = proposals({ now, log });
      await h.service.repairAfterRestart();
      expect(append).toHaveBeenCalledTimes(2);
      expect(h.choose).not.toHaveBeenCalled();
      expect(h.fallbackLaunch).not.toHaveBeenCalled();

      const reopened = new ProposalLog({ dir });
      const again = vi.spyOn(reopened, "append");
      const next = proposals({ now, log: reopened });
      await next.service.repairAfterRestart();
      expect(again).not.toHaveBeenCalled();
      const routerFailure = "the server restarted before the Model Router answered";
      for (const id of ["run-a", "run-b"]) {
        const repaired = await reopened.latestFor(id, "turn-1");
        expect(repaired).toMatchObject({ status: "ready", routerFailure, from: base.from });
        expect(repaired).not.toHaveProperty("proposal");
        expect(repaired).not.toHaveProperty("askUntil");
      }
      await expect(next.service.proposalFor(root, "run-a", "done")).resolves.toMatchObject({ status: "ready", proposal: null });
      await expect(next.service.proposalFor(root, "run-a", "legacy")).resolves.toMatchObject({ proposal: ROUTER_PICK });
      expect(next.fallbackLaunch).not.toHaveBeenCalled();
      await expect(next.service.proposalFor(root, "run-a", "turn-1")).resolves.toEqual({
        status: "ready", proposal: HISTORY, proposedBy: "agent_history", reason: null, routerFailure,
      });
      expect(next.fallbackLaunch).toHaveBeenCalledWith("def-a", true, base.from);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it("sleeps only to the failure's +600 s boundary, then answers immediately with history", async () => {
    settings({ ...ROUTER });
    vi.useFakeTimers({ now: FAILED_AT_S * 1000 + 599_900 });
    const h = proposals({ get now() { return Date.now(); }, applicationOwned: true });
    const answer = h.service.settledProposalFor(root, "run-a", "turn-1");
    await vi.advanceTimersByTimeAsync(100);
    await expect(answer).resolves.toMatchObject({ status: "ready", proposal: HISTORY });
    await expect(h.service.settledProposalFor(root, "run-a", "turn-1")).resolves.toMatchObject({ status: "ready", proposal: HISTORY });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("an unknown run reads as nothing usable", async () => {
    const h = proposals({ now: 0 });
    (h.service as unknown as { dependencies: { facts: unknown } }).dependencies.facts = { of: async () => null };
    await expect(h.service.proposalFor(root, "run-x", "turn-1")).resolves.toEqual({ status: "ready", proposal: null, proposedBy: null, reason: null, routerFailure: null });
  });
});
