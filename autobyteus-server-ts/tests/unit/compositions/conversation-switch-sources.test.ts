import { afterEach, describe, expect, it, vi } from "vitest";
import { standaloneConversationSwitchSources, studioConversationSwitchSources } from "../../../src/compositions/conversation-switch-sources-composition.js";
import { FallbackChooser } from "../../../src/model-routing/services/fallback-chooser.js";
import { configureSwitchProposals } from "../../../src/model-routing/services/switch-proposals-binding.js";
import { ConversationSwitchOptions } from "../../../src/model-routing/services/conversation-switch-options.js";

const turn = {
  root: { kind: "agent_team", runId: "team-1" }, agentRunId: "member-1", turnId: "turn-1", agentDefinitionId: "writer",
  failed: { runtimeKind: "autobyteus", llmModelIdentifier: "failed" },
} as const;
const pick = { runtimeKind: "autobyteus", llmModelIdentifier: "next", llmConfig: { effort: "high" } };
const switched = { root: turn.root, agentRunId: turn.agentRunId, turnId: turn.turnId, to: pick };

afterEach(() => { vi.restoreAllMocks(); });

describe("application switching per host (autobyteus-771 V26–V31)", () => {
  it("Studio finds both process owners on use and never silently falls back when unbound", async () => {
    const sources = studioConversationSwitchSources();
    const missing = "not composed on this server";
    await expect(sources.proposals.proposalFor(turn)).rejects.toThrow(missing);
    await expect(sources.switchRecorder.record(switched)).rejects.toThrow(missing);
    const options = new ConversationSwitchOptions({
      ...sources, runtimes: { ...sources.runtimes, readWithSettings: async () => ({ checkedAt: "", agentRuntimes: [] }) },
    });
    await expect(options.read(turn)).rejects.toThrow(missing);
    const settledProposalFor = vi.fn(async () => ({ status: "ready", proposal: pick }));
    const record = vi.fn(async () => {});
    const binding = configureSwitchProposals({ proposals: { settledProposalFor } as never, personSwitches: { record } as never });
    try {
      await expect(sources.proposals.proposalFor(turn)).resolves.toEqual(pick);
      expect(settledProposalFor).toHaveBeenCalledWith(turn.root, turn.agentRunId, turn.turnId);
      await sources.switchRecorder.record(switched);
      expect(record).toHaveBeenCalledWith(switched);
    } finally { binding.close(); }
    await expect(sources.proposals.proposalFor(turn)).rejects.toThrow(missing);
    await expect(sources.switchRecorder.record(switched)).rejects.toThrow(missing);
  });

  it("standalone uses history excluding the failed launch, without a Studio binding or a switch log", async () => {
    const history = vi.spyOn(FallbackChooser.prototype, "fallbackLaunch").mockResolvedValueOnce({
      launch: { ...pick, llmConfig: {} }, chosenBy: "agent_history", reason: "history",
    }).mockResolvedValueOnce(null);
    const sources = standaloneConversationSwitchSources({ memoryDir: "/unused", codexClientManager: {} as never });
    await expect(sources.proposals.proposalFor(turn)).resolves.toEqual({ ...pick, llmConfig: null });
    expect(history).toHaveBeenCalledWith("writer", true, turn.failed);
    await expect(sources.proposals.proposalFor(turn)).resolves.toBeNull();
    await expect(sources.switchRecorder.record(switched)).resolves.toBeUndefined();
  });
});
