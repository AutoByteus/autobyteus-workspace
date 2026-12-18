import type { AgentRunModelConfigCommitResult } from "../../../../src/run-history/services/agent-run-runtime-switch-commit.js";
import { describe, expect, it, vi } from "vitest";
import { StandaloneInPlaceRuntimeSwitch, type InPlaceRuntimeSwitchInput } from "../../../../src/agent-execution/services/standalone-in-place-runtime-switch.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/** autobyteus-646 R-11, R-12: the automatic switch's own checks and texts, then the commit primitive; never the person's Save. */
const CAUSE = { kind: "usage_limit" as const, resetAt: null, chosenBy: "agent_history" as const, reason: null };
const INPUT: InPlaceRuntimeSwitchInput = {
  agentRunId: "run-1",
  from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-sol" },
  launch: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: null },
  cause: CAUSE,
};
const metadata = (extra: Partial<AgentRunMetadata> = {}): AgentRunMetadata => ({
  runId: "run-1", agentDefinitionId: "operator", workspaceRootPath: "/work", memoryDir: "/memory/agents/run-1",
  llmModelIdentifier: "gpt-sol", llmConfig: null, autoExecuteTools: true, runtimeKind: RuntimeKind.CODEX_APP_SERVER,
  platformAgentRunId: "thread-1", startedAt: "2026-11-27T00:00:00.000Z", ...extra,
} as AgentRunMetadata);

const switchOf = (input: Partial<{ metadata: AgentRunMetadata | null; standing: "absent" | "present" | "archived"; active: boolean; valid: boolean }> = {}) => {
  const commitRunRuntimeSwitch = vi.fn(async (): Promise<AgentRunModelConfigCommitResult> => ({ kind: "committed", metadata: metadata({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" }) }));
  const validate = vi.fn(async () => input.valid === false ? { kind: "model_unavailable" as const }
    : { kind: "valid" as const, selection: { llmModelIdentifier: "opus", llmConfig: { effort: "default" } }, continuation: "hand_over" as const });
  const automatic = new StandaloneInPlaceRuntimeSwitch({
    agentRunManager: { getActiveRun: () => (input.active ? {} : null) as never },
    metadataService: { readMetadataState: async () => (input.metadata === null ? { kind: "absent" } : { kind: "present", metadata: input.metadata ?? metadata() }) as never },
    historyCatalogService: { standingOf: async () => input.standing ?? "present", commitRunRuntimeSwitch },
    modelSelectionValidator: { validate: validate as never },
  });
  return { automatic, commitRunRuntimeSwitch, validate };
};

describe("StandaloneInPlaceRuntimeSwitch", () => {
  it("checks a person's requested settings before committing", async () => {
    const s = switchOf({ valid: false });
    const launch = { ...INPUT.launch, llmConfig: { effort: "invalid" } };
    expect(await s.automatic.check({ ...INPUT, launch, cause: null })).toMatchObject({ kind: "refused" });
    expect(s.validate).toHaveBeenCalledWith(expect.objectContaining({ selection: { llmModelIdentifier: "opus", llmConfig: launch.llmConfig } }));
    expect(s.commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("commits the validated fresh selection with its continuation and cause through the commit primitive", async () => {
    const s = switchOf();
    await expect(s.automatic.check(INPUT)).resolves.toBeNull();
    await expect(s.automatic.commit(INPUT)).resolves.toMatchObject({ kind: "switched", metadata: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK } });
    expect(s.validate).toHaveBeenLastCalledWith(expect.objectContaining({ selection: { llmModelIdentifier: "opus", llmConfig: null },
      context: expect.objectContaining({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, handOver: "available" }) }));
    expect(s.commitRunRuntimeSwitch).toHaveBeenCalledWith({ runId: "run-1", switchId: expect.any(String),
      selection: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: { effort: "default" }, continuation: "hand_over", cause: CAUSE },
      // R-19: the launch records who chose it, never the person's `settings`.
      launchSource: { origin: "agent_history", fallbacks: [] } });
  });

  it("R-12: a run no longer on the failed launch, or with a switch pending, is already switched", async () => {
    await expect(switchOf({ metadata: metadata({ llmModelIdentifier: "gpt-other" }) }).automatic.check(INPUT)).resolves.toEqual({ kind: "already_switched" });
    const pending = metadata({ pendingRuntimeSwitch: { switchId: "sw", from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-sol", platformAgentRunId: null } } as never });
    const s = switchOf({ metadata: pending });
    await expect(s.automatic.commit(INPUT)).resolves.toEqual({ kind: "already_switched" });
    expect(s.commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("a run another node delegated here switches too (CM-10): the person's Settings rule is not applied", async () => {
    const peer = metadata({ delegatedFrom: { nodeId: "node-a", delegatingRun: { kind: "agent", runId: "run-a" } } as never });
    await expect(switchOf({ metadata: peer }).automatic.commit(INPUT)).resolves.toMatchObject({ kind: "switched" });
  });

  it("its own refusals and texts: archived, not found, still running, a model that can't run", async () => {
    await expect(switchOf({ standing: "archived" }).automatic.check(INPUT)).resolves.toEqual({ kind: "refused", code: "run_archived", reason: "the run was archived" });
    await expect(switchOf({ standing: "absent" }).automatic.check(INPUT)).resolves.toEqual({ kind: "refused", code: "run_missing", reason: "the run's record was not found" });
    await expect(switchOf({ metadata: null }).automatic.check(INPUT)).resolves.toEqual({ kind: "refused", code: "run_missing", reason: "the run's record was not found" });
    await expect(switchOf({ active: true }).automatic.commit(INPUT)).resolves.toEqual({ kind: "refused", code: "run_active", reason: "its agent is still running" });
    await expect(switchOf({ valid: false }).automatic.check(INPUT)).resolves.toEqual({ kind: "refused", code: "launch_invalid", reason: "opus can't run now: its runtime does not offer it" });
  });

  it.each([
    ["not_found", "run_missing"], ["archived", "run_archived"], ["unchanged", "same_launch"],
    ["failed", "save_failed"], ["indeterminate", "save_failed"],
  ] as const)("identifies a %s commit without parsing its reason", async (kind, code) => {
    const s = switchOf();
    s.commitRunRuntimeSwitch.mockResolvedValueOnce({ kind, metadata: metadata() });
    await expect(s.automatic.commit(INPUT)).resolves.toEqual({ kind: "refused", code, reason: expect.any(String) });
  });

  it("SR-006: an application's switch re-edits a pending switch while the run's launch is still `from`", async () => {
    const pending = metadata({ pendingRuntimeSwitch: { switchId: "sw", from: { runtimeKind: RuntimeKind.GROK_BUILD, llmModelIdentifier: "grok", platformAgentRunId: "g-1" } } as never });
    const s = switchOf({ metadata: pending });
    await expect(s.automatic.commit({ ...INPUT, cause: null, pendingSwitch: "re_edit" })).resolves.toMatchObject({ kind: "switched" });
    // The reference stays the pending switch's `from`: that is the session still on disk.
    expect(s.validate).toHaveBeenLastCalledWith(expect.objectContaining({ context: expect.objectContaining({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK }) }));
    const elsewhere = switchOf({ metadata: { ...pending, llmModelIdentifier: "gpt-other" } });
    await expect(elsewhere.automatic.commit({ ...INPUT, pendingSwitch: "re_edit" })).resolves.toEqual({ kind: "already_switched" });
    expect(elsewhere.commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("a run that never started keeps its agent runtime: no session to hand over yet", async () => {
    const fresh = metadata({ startedAt: null, platformAgentRunId: null });
    const s = switchOf({ metadata: fresh });
    await expect(s.automatic.check(INPUT)).resolves.toEqual({ kind: "refused", code: "not_started", reason: "its conversation has not started yet" });
    await expect(s.automatic.commit(INPUT)).resolves.toEqual({ kind: "refused", code: "not_started", reason: "its conversation has not started yet" });
    expect(s.commitRunRuntimeSwitch).not.toHaveBeenCalled();
    await expect(s.automatic.check({ ...INPUT, launch: { ...INPUT.launch, runtimeKind: RuntimeKind.CODEX_APP_SERVER } })).resolves.toBeNull();
  });
});
