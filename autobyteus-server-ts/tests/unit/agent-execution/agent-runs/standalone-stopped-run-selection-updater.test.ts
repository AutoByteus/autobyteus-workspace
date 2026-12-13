import { describe, expect, it, vi } from "vitest";
import { StandaloneStoppedRunSelectionUpdater } from "../../../../src/agent-execution/services/standalone-stopped-run-selection-updater.js";
import { canSwitchRuntime, stoppedRunHandOver } from "../../../../src/agent-execution/services/standalone-agent-run-eligibility.js";
import { selectionContextFor } from "../../../../src/agent-execution/services/stopped-run-selection-context.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";

const stopped = (overrides: Partial<AgentRunMetadata> = {}): AgentRunMetadata => ({
  runId: "run-1", agentDefinitionId: "agent-1", workspaceRootPath: "/work", memoryDir: "/mem/run-1", llmModelIdentifier: "sonnet", llmConfig: null,
  autoExecuteTools: false, runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, platformAgentRunId: "session-1", startedAt: "2026-10-29T09:00:00.000Z", ...overrides,
});
const peerStarted = (overrides: Partial<AgentRunMetadata> = {}): AgentRunMetadata =>
  stopped({ delegatedFrom: { delegatingRun: { kind: "agent", runId: "r" }, delegatorAgentRunId: "d", nodeId: "n" }, ...overrides });
const input = (runtimeKind: RuntimeKind, llmModelIdentifier = "gpt-5") => ({ agentRunId: "run-1", runtimeKind, llmModelIdentifier, llmConfig: null });

const updater = (metadata: AgentRunMetadata, options: { active?: boolean; archived?: boolean; validation?: unknown; committed?: unknown; continuation?: "same_session" | "hand_over" } = {}) => {
  // `continuation` defaults to `hand_over`, matching every switch-flavored test below; a model-only-edit test either
  // overrides it or does not read `commitRunRuntimeSwitch`'s exact call (autobyteus-53 REQ-003).
  const validate = vi.fn(async ({ selection }: { selection: unknown }) => options.validation ?? { kind: "valid", selection, continuation: options.continuation ?? "hand_over" });
  const commitRunRuntimeSwitch = vi.fn(async () => options.committed ?? { kind: "committed", metadata: { ...metadata, runtimeKind: RuntimeKind.CODEX_APP_SERVER, pendingRuntimeSwitch: { switchId: "x", from: {} } } });
  const instance = new StandaloneStoppedRunSelectionUpdater({
    agentRunManager: { getActiveRun: vi.fn(() => options.active ? ({} as never) : null) },
    metadataService: { readMetadataState: vi.fn(async () => ({ kind: "present" as const, metadata })) },
    historyCatalogService: { getCatalogRow: vi.fn(async () => ({ archivedAt: options.archived ? "2026-10-01T00:00:00.000Z" : null })), commitRunRuntimeSwitch } as never,
    modelSelectionValidator: { validate, validateMany: vi.fn() } as never,
  });
  return { instance, validate, commitRunRuntimeSwitch };
};

describe("which stopped runs may switch their agent runtime (REQ-013)", () => {
  it("a started standalone Agent run may, whoever delegated it; a prepared run, an application-owned and a system-owned run may not", () => {
    expect(canSwitchRuntime(stopped())).toBe(true);
    expect(canSwitchRuntime(stopped({ startedAt: null, preparedAt: "2026-10-29T08:00:00.000Z" }))).toBe(false);
    // autobyteus-18 REQ-001 (CM-10): a run a peer node delegated here switches like a local delegated run and any other run.
    expect(canSwitchRuntime(peerStarted())).toBe(true);
    expect(canSwitchRuntime(stopped({ delegatedFrom: { delegatingRun: { kind: "agent", runId: "r" }, delegatorAgentRunId: "d" } }))).toBe(true);
    expect(canSwitchRuntime(stopped({ applicationExecutionContext: { applicationId: "app" } as never }))).toBe(false);
    expect(canSwitchRuntime(stopped({ systemRunOwner: "model_router" }))).toBe(false);
  });

  it("autobyteus-18 AC-002: a started peer-started run can hand over, as a local one; only application/system-owned runs cannot", () => {
    expect(stoppedRunHandOver(peerStarted())).toBe("available");
    expect(stoppedRunHandOver(stopped())).toBe("available");
    expect(stoppedRunHandOver(peerStarted({ startedAt: null, preparedAt: "2026-10-29T08:00:00.000Z" }))).toBe("no_session");
    expect(stoppedRunHandOver(stopped({ applicationExecutionContext: { applicationId: "app" } as never }))).toBe("unavailable");
    expect(stoppedRunHandOver(stopped({ systemRunOwner: "model_router" }))).toBe("unavailable");
  });
});

describe("the selection context (a fresh selection of another agent runtime)", () => {
  it("keeps the stored model as the current one only on the run's own agent runtime", () => {
    expect(selectionContextFor(stopped(), { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK }, "available")).toEqual({
      runtimeKind: "claude_agent_sdk", currentModelIdentifier: "sonnet", workspaceRootPath: "/work", handOver: "available" });
    expect(selectionContextFor(stopped(), { runtimeKind: RuntimeKind.CODEX_APP_SERVER }, "available")).toEqual({
      runtimeKind: "codex_app_server", currentModelIdentifier: null, workspaceRootPath: "/work", handOver: "available" });
  });

  it("while a switch is pending, the reference model is the pending switch's `from` (DEC-005, autobyteus-53): no current model on the pending (never-run) binding's own runtime, but the session's model on the reference's runtime", () => {
    const pending = stopped({ runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "lmstudio:qwen", platformAgentRunId: null, pendingRuntimeSwitch: {
      switchId: "switch-1",
      from: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "sonnet", llmConfig: null, platformAgentRunId: "session-1" } } });
    expect(selectionContextFor(pending, { runtimeKind: RuntimeKind.AUTOBYTEUS }, "available")).toEqual({
      runtimeKind: "autobyteus", currentModelIdentifier: null, workspaceRootPath: "/work", handOver: "available" });
    // Re-selecting the reference's own agent runtime sees its model as current (the undo case).
    expect(selectionContextFor(pending, { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK }, "available").currentModelIdentifier).toBe("sonnet");
  });
});

describe("StandaloneStoppedRunSelectionUpdater (AC-001)", () => {
  it("a switch validates the pair as a fresh selection of the new agent runtime and records the pending switch", async () => {
    const { instance, validate, commitRunRuntimeSwitch } = updater(stopped());
    const result = await instance.update("run-1", input(RuntimeKind.CODEX_APP_SERVER));
    expect(validate).toHaveBeenCalledWith({
      context: { runtimeKind: "codex_app_server", currentModelIdentifier: null, workspaceRootPath: "/work", handOver: "available" },
      selection: { llmModelIdentifier: "gpt-5", llmConfig: null },
    });
    expect(commitRunRuntimeSwitch).toHaveBeenCalledWith({
      runId: "run-1", selection: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5", llmConfig: null, continuation: "hand_over" },
      switchId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
    expect(result).toMatchObject({ success: true, outcome: "UPDATED", message: expect.stringContaining("next message") });
  });

  it("autobyteus-53 AC-001: a native model hand-over (same agent runtime) makes a pending switch too, with its own Save message", async () => {
    const native = stopped({ runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "qwen-removed@lmstudio" });
    const { instance } = updater(native, { committed: { kind: "committed", metadata: { ...native, llmModelIdentifier: "qwen-small@lmstudio", platformAgentRunId: null,
      pendingRuntimeSwitch: { switchId: "x", from: { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "qwen-removed@lmstudio", llmConfig: null, platformAgentRunId: "session-1" } } } } });
    const result = await instance.update("run-1", input(RuntimeKind.AUTOBYTEUS, "qwen-small@lmstudio"));
    expect(result).toMatchObject({ success: true, outcome: "UPDATED", message: "Model saved. Your next message starts a fresh session on the new model, which continues from the work journal." });
  });

  it("autobyteus-18 AC-001: a stopped run a peer node delegated here saves another agent runtime as a pending switch, as a local run", async () => {
    const { instance, validate, commitRunRuntimeSwitch } = updater(peerStarted());
    const result = await instance.update("run-1", input(RuntimeKind.CODEX_APP_SERVER));
    expect(validate).toHaveBeenCalledWith({
      context: { runtimeKind: "codex_app_server", currentModelIdentifier: null, workspaceRootPath: "/work", handOver: "available" },
      selection: { llmModelIdentifier: "gpt-5", llmConfig: null },
    });
    expect(commitRunRuntimeSwitch).toHaveBeenCalledWith({
      runId: "run-1", selection: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5", llmConfig: null, continuation: "hand_over" },
      switchId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
    expect(result).toMatchObject({ success: true, outcome: "UPDATED",
      message: "Agent runtime and model saved. The agent runtime changes when you send your next message." });
  });

  it("a model-only edit on the run's own agent runtime validates against the stored model as before", async () => {
    const { instance, validate } = updater(stopped(), { committed: { kind: "committed", metadata: stopped({ llmModelIdentifier: "opus" }) } });
    const result = await instance.update("run-1", input(RuntimeKind.CLAUDE_AGENT_SDK, "opus"));
    expect(validate).toHaveBeenCalledWith(expect.objectContaining({ context: { runtimeKind: "claude_agent_sdk", currentModelIdentifier: "sonnet", workspaceRootPath: "/work", handOver: "available" } }));
    expect(result).toMatchObject({ success: true, outcome: "UPDATED", message: expect.stringContaining("Model settings updated") });
  });

  it("choosing the original agent runtime again says the change was cancelled", async () => {
    const pending = stopped({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, platformAgentRunId: null, pendingRuntimeSwitch: {
      switchId: "switch-1",
      from: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "sonnet", llmConfig: null, platformAgentRunId: "session-1" } } });
    const { instance } = updater(pending, { committed: { kind: "committed", metadata: stopped() } });
    expect(await instance.update("run-1", input(RuntimeKind.CLAUDE_AGENT_SDK, "sonnet"))).toMatchObject({ success: true, message: "The agent runtime change was cancelled." });
  });

  it.each([
    ["a prepared run", stopped({ startedAt: null, preparedAt: "2026-10-29T08:00:00.000Z" })],
    ["an application-owned run", stopped({ applicationExecutionContext: { applicationId: "app" } as never })],
    ["a system-owned run", stopped({ systemRunOwner: "model_router" })],
  ])("rejects a switch for %s, changes nothing and says why (autobyteus-18 AC-006)", async (_name, metadata) => {
    const { instance, validate, commitRunRuntimeSwitch } = updater(metadata);
    const result = await instance.update("run-1", input(RuntimeKind.CODEX_APP_SERVER));
    expect(result).toMatchObject({ success: false, outcome: "VALIDATION_FAILED",
      message: "This run cannot change its agent runtime. Only a started Agent run that no application or system feature owns can." });
    expect(result.message).not.toMatch(/peer/i);
    expect(result.fieldErrors).toEqual([expect.objectContaining({ path: "runtimeKind" })]);
    expect(validate).not.toHaveBeenCalled();
    expect(commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("an unavailable model of the new agent runtime changes nothing", async () => {
    const { instance, commitRunRuntimeSwitch } = updater(stopped(), { validation: { kind: "model_unavailable" } });
    expect(await instance.update("run-1", input(RuntimeKind.CODEX_APP_SERVER))).toMatchObject({ success: false, outcome: "MODEL_UNAVAILABLE",
      message: expect.stringMatching(/is not offered by Codex App Server now\. Refresh the model list and choose again\. Saved settings were not changed\.$/) });
    expect(commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("an unreadable model list of the new agent runtime is its own outcome and changes nothing (AC-013)", async () => {
    const { instance, commitRunRuntimeSwitch } = updater(stopped(), { validation: { kind: "model_list_unavailable" } });
    expect(await instance.update("run-1", input(RuntimeKind.CODEX_APP_SERVER))).toMatchObject({ success: false, outcome: "MODEL_LIST_UNAVAILABLE",
      message: "The model list of Codex App Server could not be read. Try again. Saved settings were not changed." });
    expect(commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("a running or an archived run is not edited at all", async () => {
    expect(await updater(stopped(), { active: true }).instance.update("run-1", input(RuntimeKind.CODEX_APP_SERVER))).toMatchObject({ outcome: "RUN_ACTIVE" });
    expect(await updater(stopped(), { archived: true }).instance.update("run-1", input(RuntimeKind.CODEX_APP_SERVER))).toMatchObject({ outcome: "RUN_ARCHIVED" });
  });
});

describe("a second save while a switch is pending (CRR-002 F-3)", () => {
  it("a model-only edit of the pending agent runtime is validated as a fresh selection, not as a replacement of the pending model", async () => {
    const pending = stopped({ runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "lmstudio:qwen", platformAgentRunId: null, pendingRuntimeSwitch: {
      switchId: "switch-1",
      from: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "sonnet", llmConfig: null, platformAgentRunId: "session-1" } } });
    const { instance, validate } = updater(pending, { committed: { kind: "committed", metadata: pending } });
    await instance.update("run-1", input(RuntimeKind.AUTOBYTEUS, "lmstudio:other"));
    expect(validate).toHaveBeenCalledWith(expect.objectContaining({ context: { runtimeKind: "autobyteus", currentModelIdentifier: null, workspaceRootPath: "/work", handOver: "available" } }));
  });
});
