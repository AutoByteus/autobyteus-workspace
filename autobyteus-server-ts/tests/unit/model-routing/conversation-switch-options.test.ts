import type { ApplicationAgentModelChoice } from "@autobyteus/application-sdk-contracts";
import type { RuntimeModelsReading } from "@autobyteus/agent-presentation-contracts";
import { describe, expect, it, vi } from "vitest";
import type { AvailableAgentRuntimesReport, ExternalAgentRuntimeEntry } from "../../../src/available-agent-runtimes/available-agent-runtimes-report.js";
import { ConversationSwitchOptions, type ConversationSwitchSources } from "../../../src/model-routing/services/conversation-switch-options.js";

// autobyteus-844 DS-002: what an app conversation's model picker offers, the suggestion for a failed turn, and the reset time.

/** AR-003: the node's report is an input of the shared rule; a change to it that breaks the rule fails this file's typecheck. */
const reportSatisfiesTheRule = (report: AvailableAgentRuntimesReport): RuntimeModelsReading => report;

const EFFORT = { name: "reasoning_effort", type: "string", values: ["low", "high"], default: "low" };
const codex: ExternalAgentRuntimeEntry = {
  runtime: "codex_app_server", name: "Codex", limits: "not reported",
  models: [
    { id: "gpt-a", name: "GPT A" },
    { id: "gpt-b", name: "GPT B", settings: [EFFORT] as never },
    { id: "gpt-used-up", name: "GPT Used Up", blocked: { until: "2026-12-19T11:26:00.000Z", by: "weekly" } },
  ],
};
const report: AvailableAgentRuntimesReport = {
  checkedAt: "2026-12-14T10:00:00.000Z",
  agentRuntimes: [
    codex,
    { runtime: "autobyteus", name: "AutoByteus", providers: [
      { provider: "LM Studio", models: [{ id: "qwen3", name: "Qwen3" }] },
      { provider: "Custom", models: "unknown: it did not answer" },
    ] },
  ],
};

const sources = (suggested: ApplicationAgentModelChoice | null = null) => {
  const proposalFor = vi.fn(async () => suggested);
  const runtimes = {
    readWithSettings: vi.fn(async () => reportSatisfiesTheRule(report) as AvailableAgentRuntimesReport),
    readRuntime: vi.fn(async (kind: string) => (kind === "codex_app_server" ? codex : null)),
  };
  const all: ConversationSwitchSources = { runtimes, proposals: { proposalFor }, switchRecorder: { record: vi.fn() } };
  return { proposalFor, runtimes, options: new ConversationSwitchOptions(all) };
};
const FAILED = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" };
const QWEN = { runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", llmConfig: null };
const TURN = { root: { kind: "agent_team", runId: "team-1" }, agentRunId: "member-1", turnId: "turn-1",
  agentDefinitionId: "lead", failed: FAILED } as const;

describe("ConversationSwitchOptions", () => {
  it("offers what can run now without the failed model, with names, settings and the suggestion", async () => {
    const s = sources(QWEN);
    await expect(s.options.read(TURN)).resolves.toEqual({
      models: [
        { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-b", runtimeName: "Codex App Server", providerName: "Codex App Server",
          modelName: "GPT B", settings: [EFFORT] },
        { runtimeKind: "autobyteus", llmModelIdentifier: "qwen3", runtimeName: "AutoByteus", providerName: "LM Studio", modelName: "Qwen3", settings: null },
      ],
      suggested: { ...QWEN, llmConfig: null },
    });
    expect(s.proposalFor).toHaveBeenCalledWith(TURN);
  });

  it("keeps the router settings for a listed proposal, and does not invent a pick when none was stored", async () => {
    const pick = { ...FAILED, llmModelIdentifier: "gpt-b", llmConfig: { reasoning_effort: "high" } };
    expect((await sources(pick).options.read(TURN)).suggested).toEqual(pick);
    expect((await sources().options.read(TURN)).suggested).toBeNull();
  });

  it("without a failure lists the current model too and suggests nothing", async () => {
    const s = sources(QWEN);
    const answer = await s.options.read({ failed: null });
    expect(answer.models.map((model) => model.llmModelIdentifier)).toEqual(["gpt-a", "gpt-b", "qwen3"]);
    expect(answer.suggested).toBeNull();
    expect(s.proposalFor).not.toHaveBeenCalled();
  });

  it("gives no suggestion that is not offered, and still the list when suggesting fails", async () => {
    await expect(sources({ runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-used-up", llmConfig: null }).options
      .read(TURN)).resolves.toMatchObject({ suggested: null });
    const failing = sources();
    failing.proposalFor.mockRejectedValueOnce(new Error("no history"));
    const answer = await failing.options.read(TURN);
    expect(answer).toMatchObject({ suggested: null });
    expect(answer.models).toHaveLength(2);
  });

  it("answers when the failed model's limit resets, or null when the node does not know it", async () => {
    const s = sources();
    await expect(s.options.resetsAtOf("codex_app_server", "gpt-used-up")).resolves.toBe("2026-12-19T11:26:00.000Z");
    await expect(s.options.resetsAtOf("codex_app_server", "gpt-a")).resolves.toBeNull();
    await expect(s.options.resetsAtOf("autobyteus", "qwen3")).resolves.toBeNull();
    s.runtimes.readRuntime.mockRejectedValueOnce(new Error("Codex did not answer"));
    await expect(s.options.resetsAtOf("codex_app_server", "gpt-used-up")).resolves.toBeNull();
  });
});
