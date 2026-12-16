import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentLaunchHistoryEntry } from "../../../src/model-routing/domain/runtime-switch-types.js";
import type { RuntimeRequest, RuntimeRequestOutcome } from "../../../src/model-routing/domain/runtime-request.js";
import { FallbackChooser, HISTORY_CHOICE_REASON, NODE_FIRST_USABLE_CHOICE_REASON, NODE_HISTORY_CHOICE_REASON, historyPick, nodeFallbackPick,
  usableRuntimesNow, withoutLaunch } from "../../../src/model-routing/services/fallback-chooser.js";
import { nodeFacts } from "./model-routing-fixtures.js";

const NOW = new Date("2026-11-27T08:00:00.000Z");
const WHY = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", blockedModels: ["gpt-sol"], resetAt: null };

const entry = (runtimeKind: string, llmModelIdentifier: string, runs: number, lastUsedAt: string): AgentLaunchHistoryEntry =>
  ({ runtimeKind, llmModelIdentifier, runs, lastUsedAt });

const chooserOf = (input: Partial<{ history: AgentLaunchHistoryEntry[]; nodeHistory: AgentLaunchHistoryEntry[]; blocked: string[];
  answer: RuntimeRequestOutcome }> = {}) => {
  const requestRuntimeChoices = vi.fn(async (_request: RuntimeRequest) => input.answer ?? { kind: "failed" as const, code: "TIME_LIMIT" as const, detail: "answering", reason: "no valid answer within 40 seconds" });
  const chooser = new FallbackChooser({
    readNodeRuntimes: async () => {
      const reading = nodeFacts({ codexBlocked: true });
      for (const runtime of reading.report.agentRuntimes) {
        for (const models of "providers" in runtime ? runtime.providers.map(p => p.models) : [runtime.models]) {
          if (Array.isArray(models)) for (const model of models) {
            if (input.blocked?.includes(`${runtime.runtime}/${model.id}`)) model.blocked = { by: "weekly", until: null };
          }
        }
      }
      return reading;
    },
    history: { launchesOf: async () => input.history ?? [], launchesOfNode: async () => input.nodeHistory ?? [] },
    router: { requestRuntimeChoices },
  });
  return { chooser, requestRuntimeChoices };
};

const deadline = NOW.getTime() + 35_000;
const request = { workspaceRootPath: "/work", agentDefinitionId: "operator", agentName: "operator", agentDescription: null, why: WHY };

describe("usable runtimes now and the history pick (C-7, C-8)", () => {
  it("leaves out blocked models and runtimes without a usable model", () => {
    expect(usableRuntimesNow(nodeFacts({ codexBlocked: true }))).toEqual([
      { runtimeKind: "claude_agent_sdk", models: ["sonnet"] },
      { runtimeKind: "autobyteus", models: ["deepseek-chat"] },
    ]);
  });

  it("the runtime with the most usable runs (ties: most recent), with the model it last used there", () => {
    const usable = [{ runtimeKind: "claude_agent_sdk", models: ["sonnet", "opus"] }, { runtimeKind: "autobyteus", models: ["deepseek-chat"] }];
    expect(historyPick([
      entry("codex_app_server", "gpt-sol", 9, "2026-11-26T00:00:00.000Z"),
      entry("claude_agent_sdk", "opus", 2, "2026-11-20T00:00:00.000Z"),
      entry("claude_agent_sdk", "sonnet", 1, "2026-11-22T00:00:00.000Z"),
      entry("autobyteus", "deepseek-chat", 3, "2026-11-10T00:00:00.000Z"),
    ], usable)).toEqual({ runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" });
    expect(historyPick([
      entry("claude_agent_sdk", "opus", 2, "2026-11-20T00:00:00.000Z"),
      entry("autobyteus", "deepseek-chat", 2, "2026-11-21T00:00:00.000Z"),
    ], usable)).toEqual({ runtimeKind: "autobyteus", llmModelIdentifier: "deepseek-chat" });
    expect(historyPick([entry("codex_app_server", "gpt-sol", 9, "2026-11-26T00:00:00.000Z")], usable)).toBeNull();
  });
});

describe("FallbackChooser (DS-003, REQ-004)", () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  const enable = () => {
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTING_ENABLED", "true");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_RUNTIME", "claude_agent_sdk");
    vi.stubEnv("AUTOBYTEUS_MODEL_ROUTER_MODEL", "sonnet");
  };

  it("asks the router for the failed agent with usable runtimes and takes its settings", async () => {
    enable();
    const launch = { runtimeKind: "autobyteus", llmModelIdentifier: "deepseek-chat", llmConfig: { temperature: 0.1 } };
    const { chooser, requestRuntimeChoices } = chooserOf({ answer: { kind: "chosen",
      choices: [{ ...launch, address: "operator", reason: "Cheap and fine." }] } });
    await expect(chooser.choose(request, deadline)).resolves.toEqual({ kind: "chosen", launch, chosenBy: "model_router", reason: "Cheap and fine.", routerFailure: null });
    expect(requestRuntimeChoices.mock.calls[0]![0]).toMatchObject({
      agents: [{ address: "operator", agentDefinitionId: "operator", why: { kind: "usage_limit", data: WHY } }],
      usable: [{ runtimeKind: "claude_agent_sdk" }, { runtimeKind: "autobyteus" }],
      launchContext: { kind: "switch", workspaceRootPath: "/work", failed: { runtimeKind: WHY.runtimeKind, llmModelIdentifier: WHY.llmModelIdentifier } },
      deadlineAt: deadline,
    });
  });

  it("a timed out router leaves its failure code beside the history pick", async () => {
    const history = [entry("claude_agent_sdk", "sonnet", 3, "2026-11-22T00:00:00.000Z")];
    await expect(chooserOf({ history }).chooser.choose(request, deadline)).resolves.toMatchObject({ chosenBy: "agent_history", routerFailure: { code: "TIME_LIMIT", detail: "answering" } });
  });

  it("AC-010: the failed model stays out of the request and both fallback layers when limits are not reported", async () => {
    const failed = { ...WHY, runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", blockedModels: ["sonnet"] };
    const recent = [entry("claude_agent_sdk", "sonnet", 20, "2026-11-26T00:00:00.000Z")];
    const { chooser, requestRuntimeChoices } = chooserOf({ history: recent, nodeHistory: recent });
    await expect(chooser.choose({ ...request, why: failed }, deadline)).resolves.toMatchObject({
      kind: "chosen", chosenBy: "node_fallback", launch: { llmModelIdentifier: "deepseek-chat" },
    });
    expect(requestRuntimeChoices.mock.calls[0]![0].usable).toEqual([{ runtimeKind: "autobyteus", models: ["deepseek-chat"] }]);
  });

  it("R-17: no history of this agent usable: the node fallback, its most-used usable launch, else the first usable runtime in the node's order", async () => {
    const nodeHistory = [entry("codex_app_server", "gpt-sol", 9, "2026-11-26T00:00:00.000Z"), entry("autobyteus", "deepseek-chat", 4, "2026-11-20T00:00:00.000Z"),
      entry("claude_agent_sdk", "sonnet", 4, "2026-11-10T00:00:00.000Z")];
    await expect(chooserOf({ history: [entry("codex_app_server", "gpt-sol", 5, "2026-11-26T00:00:00.000Z")], nodeHistory }).chooser.choose(request, deadline))
      .resolves.toEqual({ kind: "chosen", launch: { llmConfig: {}, runtimeKind: "autobyteus", llmModelIdentifier: "deepseek-chat" }, chosenBy: "node_fallback",
        reason: NODE_HISTORY_CHOICE_REASON, routerFailure: { code: "TIME_LIMIT", detail: "answering" } });
    await expect(chooserOf().chooser.choose(request, deadline)).resolves.toEqual({ kind: "chosen", launch: { llmConfig: {}, runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" },
      chosenBy: "node_fallback", reason: NODE_FIRST_USABLE_CHOICE_REASON, routerFailure: { code: "TIME_LIMIT", detail: "answering" } });
    expect(nodeFallbackPick([], [])).toBeNull();
  });

  it("no fallback only when nothing is usable", async () => {
    const everything = ["claude_agent_sdk/sonnet", "autobyteus/deepseek-chat", "codex_app_server/gpt-sol"];
    await expect(chooserOf({ blocked: everything }).chooser.choose(request, deadline)).resolves.toMatchObject({ kind: "no_fallback", blockedNow: expect.any(Array), routerFailure: null });
  });

  it("fallbackLaunch: the delegation's layers; the node fallback only when asked (the inherited launch can't run)", async () => {
    await expect(chooserOf({ history: [entry("claude_agent_sdk", "sonnet", 1, "2026-11-22T00:00:00.000Z")] }).chooser.fallbackLaunch("operator", false))
      .resolves.toEqual({ launch: { llmConfig: {}, runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" }, chosenBy: "agent_history", reason: HISTORY_CHOICE_REASON });
    await expect(chooserOf().chooser.fallbackLaunch("operator", false)).resolves.toBeNull();
    await expect(chooserOf().chooser.fallbackLaunch("operator", true)).resolves.toMatchObject({ chosenBy: "node_fallback",
      launch: { llmConfig: {}, runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" } });
  });

  describe("a launch that just failed is never the suggestion (autobyteus-83 REQ-010)", () => {
    const history = [entry("claude_agent_sdk", "sonnet", 5, "2026-11-22T00:00:00.000Z"), entry("autobyteus", "deepseek-chat", 1, "2026-11-21T00:00:00.000Z")];

    it("withoutLaunch drops the model, and a runtime left with none", () => {
      const usable = [{ runtimeKind: "claude_agent_sdk", models: ["sonnet", "opus"] }, { runtimeKind: "autobyteus", models: ["deepseek-chat"] }];
      expect(withoutLaunch(usable, { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" })).toEqual([
        { runtimeKind: "claude_agent_sdk", models: ["opus"] }, { runtimeKind: "autobyteus", models: ["deepseek-chat"] }]);
      expect(withoutLaunch(usable, { runtimeKind: "autobyteus", llmModelIdentifier: "deepseek-chat" })).toEqual([
        { runtimeKind: "claude_agent_sdk", models: ["sonnet", "opus"] }]);
      // The same model id on another runtime is another launch.
      expect(withoutLaunch(usable, { runtimeKind: "codex_app_server", llmModelIdentifier: "sonnet" })).toEqual(usable);
    });

    it("the history pick and the node fallback pass over the failed launch", async () => {
      const failed = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" };
      await expect(chooserOf({ history }).chooser.fallbackLaunch("operator", true, failed))
        .resolves.toMatchObject({ chosenBy: "agent_history", launch: { llmConfig: {}, runtimeKind: "autobyteus", llmModelIdentifier: "deepseek-chat" } });
      // With no history, the node fallback does not name the failed model either.
      await expect(chooserOf().chooser.fallbackLaunch("operator", true, failed))
        .resolves.toMatchObject({ chosenBy: "node_fallback", launch: { llmConfig: {}, runtimeKind: "autobyteus", llmModelIdentifier: "deepseek-chat" } });
    });

    it("nothing else usable: null", async () => {
      await expect(chooserOf().chooser.fallbackLaunch("operator", true, { runtimeKind: "autobyteus", llmModelIdentifier: "deepseek-chat" }))
        .resolves.toMatchObject({ launch: { llmConfig: {}, runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" } });
      await expect(chooserOf({ blocked: ["codex_app_server/gpt-sol", "claude_agent_sdk/sonnet"] }).chooser.fallbackLaunch("operator", true, { runtimeKind: "autobyteus", llmModelIdentifier: "deepseek-chat" }))
        .resolves.toBeNull();
    });
  });
});
