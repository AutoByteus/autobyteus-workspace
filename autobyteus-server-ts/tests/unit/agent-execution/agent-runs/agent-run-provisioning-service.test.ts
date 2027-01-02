import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureRunProjects } from "../../../../src/agent-execution/domain/run-project-context.js";
import { BuilderPage, configureBuilderPageRuns } from "../../../../src/run-history/domain/builder-page-runs.js";
import { AgentRunProvisioningService } from "../../../../src/agent-execution/services/agent-run-provisioning-service.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";

const buildMetadata = (
  memoryDir: string,
  runId: string,
  overrides: Partial<AgentRunMetadata> = {},
): AgentRunMetadata => ({
  runId,
  agentDefinitionId: "agent-def-1",
  workspaceRootPath: "/tmp/workspace-one",
  memoryDir: path.join(memoryDir, "agents", runId),
  llmModelIdentifier: "model-1",
  llmConfig: null,
  autoExecuteTools: false,
  runtimeKind: RuntimeKind.CODEX_APP_SERVER,
  platformAgentRunId: null,
  preparedAt: "2026-05-17T00:00:00.000Z",
  preparedExpiresAt: "2026-05-18T00:00:00.000Z",
  startedAt: null,
  applicationExecutionContext: null,
  ...overrides,
});

describe("AgentRunProvisioningService", () => {
  let memoryDir: string;
  let metadataByRunId: Map<string, AgentRunMetadata>;
  let metadataService: {
    writeMetadata: ReturnType<typeof vi.fn>;
    readMetadata: ReturnType<typeof vi.fn>;
  };
  let historyCatalogService: {
    recordPreparedRun: ReturnType<typeof vi.fn>;
    recordRunStarted: ReturnType<typeof vi.fn>;
    cancelPreparedRun: ReturnType<typeof vi.fn>;
  };
  let agentRunManager: {
    hasActiveRun: ReturnType<typeof vi.fn>;
    getActiveRun: ReturnType<typeof vi.fn>;
    createAgentRun: ReturnType<typeof vi.fn>;
  };
  let workspaceManager: {
    ensureWorkspaceByRootPath: ReturnType<typeof vi.fn>;
    getWorkspaceById: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    allocatedRunCounter = 0;
    memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "agent-run-provisioning-"));
    metadataByRunId = new Map();
    metadataService = {
      writeMetadata: vi.fn(async (runId: string, metadata: AgentRunMetadata) => {
        metadataByRunId.set(runId, metadata);
      }),
      readMetadata: vi.fn(async (runId: string) => metadataByRunId.get(runId) ?? null),
    };
    historyCatalogService = {
      recordPreparedRun: vi.fn(async (input: { runId: string; metadata: AgentRunMetadata }) => {
        metadataByRunId.set(input.runId, input.metadata);
        await fs.mkdir(input.metadata.memoryDir, { recursive: true });
      }),
      recordRunStarted: vi.fn(async (input: {
        runId: string;
        platformAgentRunId?: string | null;
        runtimeKind?: RuntimeKind;
        startedAt?: string;
      }) => {
        const current = metadataByRunId.get(input.runId);
        if (!current) {
          return null;
        }
        const next: AgentRunMetadata = {
          ...current,
          platformAgentRunId: input.platformAgentRunId ?? current.platformAgentRunId,
          runtimeKind: input.runtimeKind ?? current.runtimeKind,
          startedAt: input.startedAt ?? current.startedAt ?? "2026-05-17T00:05:00.000Z",
        };
        metadataByRunId.set(input.runId, next);
        return next;
      }),
      cancelPreparedRun: vi.fn(async (runId: string) => {
        metadataByRunId.delete(runId);
        return { success: true, message: `Run '${runId}' cancelled.` };
      }),
    };
    agentRunManager = {
      hasActiveRun: vi.fn().mockReturnValue(false),
      getActiveRun: vi.fn().mockReturnValue(null),
      createAgentRun: vi.fn(),
    };
    workspaceManager = {
      ensureWorkspaceByRootPath: vi.fn().mockResolvedValue({ workspaceId: "workspace-1" }),
      getWorkspaceById: vi.fn().mockReturnValue({ getBasePath: () => "/tmp/workspace-one" }),
    };
  });

  afterEach(async () => {
    await fs.rm(memoryDir, { recursive: true, force: true });
  });

  let allocatedRunCounter = 0;
  const buildService = () => new AgentRunProvisioningService(memoryDir, {
    agentRunManager: agentRunManager as never,
    metadataService: metadataService as never,
    historyCatalogService: historyCatalogService as never,
    workspaceManager: workspaceManager as never,
    agentRunIdentityAllocator: {
      allocateForAgentDefinition: vi.fn(async () => {
        allocatedRunCounter += 1;
        return `support_agent_${String(allocatedRunCounter).padStart(32, "0")}`;
      }),
    },
  });

  it("prepares a standalone run identity through the catalog without persisted live status", async () => {
    const service = buildService();

    const result = await service.prepareAgentRun({
      agentDefinitionId: "agent-def-1",
      workspaceRootPath: "/tmp/workspace-one",
      llmModelIdentifier: "model-1",
      autoExecuteTools: false,
      llmConfig: null,
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      initialSummary: "first message",
    });

    expect(result).toMatchObject({
      activationState: "PREPARED",
      runId: expect.any(String),
      preparedExpiresAt: expect.any(String),
    });
    expect(agentRunManager.createAgentRun).not.toHaveBeenCalled();
    expect(historyCatalogService.recordPreparedRun).toHaveBeenCalledWith(expect.objectContaining({
      runId: result.runId,
      summary: "first message",
      metadata: expect.objectContaining({
        runId: result.runId,
        platformAgentRunId: null,
        runtimeKind: RuntimeKind.CODEX_APP_SERVER,
        startedAt: null,
      }),
    }));
    const recorded = historyCatalogService.recordPreparedRun.mock.calls[0][0].metadata;
    expect(recorded).not.toHaveProperty("lastKnownStatus");
    expect(recorded).not.toHaveProperty("activationState");
  });

  it.each([
    [RuntimeKind.CLAUDE_AGENT_SDK, "opus", { thinking_enabled: false, thinking_display: "x", reasoning_effort: "xhigh" }, { reasoning_effort: "xhigh" }],
    [RuntimeKind.CODEX_APP_SERVER, "model-1", { reasoning_effort: "low", service_tier: "fast", other: 1 }, { reasoning_effort: "low", service_tier: "fast" }],
    [RuntimeKind.AUTOBYTEUS, "claude-fable-5", { thinking_enabled: false, reasoning_effort: "max" }, { reasoning_effort: "max" }],
    [RuntimeKind.AUTOBYTEUS, "claude-fable-5", { thinking_display: "omitted" }, null],
  ])("stores only declared settings of a new %s run (AC-008)", async (runtimeKind, llmModelIdentifier, llmConfig, expected) => {
    await buildService().prepareAgentRun({
      agentDefinitionId: "agent-def-1",
      workspaceRootPath: "/tmp/workspace-one",
      llmModelIdentifier,
      autoExecuteTools: false,
      llmConfig,
      runtimeKind,
    });

    expect(historyCatalogService.recordPreparedRun.mock.calls[0][0].metadata.llmConfig).toEqual(expected);
  });

  it("records a start under the chosen Project with the allocated id before any run record; the run record gains no key (SR-009)", async () => {
    const order: string[] = [];
    historyCatalogService.recordPreparedRun.mockImplementation(async () => { order.push("records"); });
    const recordStart = vi.fn(async () => { order.push("start"); });
    const binding = configureRunProjects({ recordStart, contextOfRun: async () => null });
    try {
      const input = { agentDefinitionId: "agent-def-1", workspaceRootPath: "/tmp/workspace-one", llmModelIdentifier: "model-1",
        autoExecuteTools: false, runtimeKind: RuntimeKind.CODEX_APP_SERVER };
      const result = await buildService().prepareAgentRun({ ...input, projectId: " project_a1 " });
      expect(recordStart).toHaveBeenCalledWith("project_a1", { kind: "agent", runId: result.runId });
      expect(order).toEqual(["start", "records"]);
      expect(historyCatalogService.recordPreparedRun.mock.calls[0][0].metadata).not.toHaveProperty("projectId");

      recordStart.mockImplementationOnce(async () => { throw Object.assign(new Error("not found"), { code: "PROJECT_NOT_FOUND" }); });
      historyCatalogService.recordPreparedRun.mockClear();
      await expect(buildService().prepareAgentRun({ ...input, projectId: "missing" })).rejects.toMatchObject({ code: "PROJECT_NOT_FOUND" });
      expect(historyCatalogService.recordPreparedRun).not.toHaveBeenCalled();
    } finally { binding.close(); }
  });

  it("records a start in the Agent Builder with the allocated ID before any run record, or refuses the start (autobyteus-927)", async () => {
    const order: string[] = [];
    historyCatalogService.recordPreparedRun.mockImplementation(async () => { order.push("records"); });
    const recordStart = vi.fn(async () => { order.push("start"); });
    const binding = configureBuilderPageRuns({ recordStart, pageOf: () => null });
    try {
      const input = { agentDefinitionId: "agent-def-1", workspaceRootPath: "/tmp/workspace-one", llmModelIdentifier: "model-1",
        autoExecuteTools: false, runtimeKind: RuntimeKind.CODEX_APP_SERVER };
      const result = await buildService().prepareAgentRun({ ...input, builderPage: BuilderPage.AGENT_BUILDER });
      expect(recordStart).toHaveBeenCalledWith(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: result.runId });
      expect(order).toEqual(["start", "records"]);

      await buildService().prepareAgentRun(input);
      expect(recordStart).toHaveBeenCalledOnce();

      recordStart.mockRejectedValueOnce(new Error("disk full"));
      historyCatalogService.recordPreparedRun.mockClear();
      await expect(buildService().prepareAgentRun({ ...input, builderPage: BuilderPage.AGENT_BUILDER })).rejects.toThrow("disk full");
      expect(historyCatalogService.recordPreparedRun).not.toHaveBeenCalled();
    } finally { binding.close(); }
  });

  // Activating a prepared run (and retrying after a failed activation) moved to the standalone run
  // lifecycle in 9c3080a20; see standalone-agent-run-lifecycle-service.test.ts ("aborts a prepared candidate").

  it("delegates prepared cancellation to the catalog boundary", async () => {
    const runId = "run-cancel-prepared";
    metadataByRunId.set(runId, buildMetadata(memoryDir, runId));
    const service = buildService();

    const result = await service.cancelPreparedAgentRun(runId);

    expect(result).toEqual({ success: true, message: "Run 'run-cancel-prepared' cancelled." });
    expect(historyCatalogService.cancelPreparedRun).toHaveBeenCalledWith(runId);
  });
});
