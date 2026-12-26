import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { testActivationManager } from "../../../fixtures/agent-run-preparation-fixtures.js";
import { AgentRunService } from "../../../../src/agent-execution/services/agent-run-service.js";
import { AgentRunProvisioningService } from "../../../../src/agent-execution/services/agent-run-provisioning-service.js";
import { StandaloneAgentRunLifecycleService } from "../../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";
import { NO_ELIGIBLE_STANDALONE_RUNS, OFFERED_STORED_MODEL_CHECKS, OFFERED_STORED_MODEL_OFFER } from "../../../helpers/explicit-host-collaborators.js";
import { NO_ROUTED_RUNS } from "../../../helpers/run-routing-fakes.js";

// Run history here is an in-memory harness, so the file-backed package readiness index cannot
// see it. Admission is modelled as granted and observed (as in the lifecycle unit tests).
const readinessAdmission = vi.hoisted(() => ({ assertAdmitted: vi.fn(async (_family: string, _runId: string) => undefined) }));
vi.mock("../../../../src/run-history/services/root-run-package-readiness-index.js", () => ({
  RootRunPackageReadinessIndex: class { assertAdmitted = readinessAdmission.assertAdmitted; },
}));

const createActiveRun = (input: {
  runId: string;
  runtimeKind: RuntimeKind;
  platformAgentRunId?: string | null;
}) => ({
  runId: input.runId,
  runtimeKind: input.runtimeKind,
  config: { memoryDir: `/tmp/memory/agents/${input.runId}` },
  getPlatformAgentRunId: vi.fn(() => input.platformAgentRunId ?? null),
  isActive: vi.fn(() => true),
});

const createCandidate = (input: {
  runId: string;
  runtimeKind: RuntimeKind;
  platformAgentRunId: string | null;
}) => {
  const run = createActiveRun(input);
  return {
    run,
    candidate: {
      runId: input.runId,
      runtimeKind: input.runtimeKind,
      platformAgentRunId: input.platformAgentRunId,
      commitPublication: vi.fn(() => run),
      abort: vi.fn(async () => ({ kind: "aborted" as const })),
    },
  };
};

/** A run that was spoken with: only such a run has a session to restore (autobyteus-98). */
const SPOKEN_MEMORY_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "agent-run-service-memory-"));
fs.writeFileSync(path.join(SPOKEN_MEMORY_DIR, "raw_traces_active.jsonl"), `${JSON.stringify({ id: "rt_1", ts: 1, trace_type: "user", content: "hello" })}\n`);
afterAll(() => fs.rmSync(SPOKEN_MEMORY_DIR, { recursive: true, force: true }));

const createMetadata = (input: {
  runId: string;
  runtimeKind: RuntimeKind;
  workspaceRootPath?: string;
  platformAgentRunId?: string | null;
  startedAt?: string | null;
}): AgentRunMetadata => ({
  runId: input.runId,
  agentDefinitionId: "agent-def-1",
  workspaceRootPath: input.workspaceRootPath ?? "/tmp/workspace",
  memoryDir: `/tmp/memory/agents/${input.runId}`,
  llmModelIdentifier: "model-1",
  llmConfig: { temperature: 0.2 },
  autoExecuteTools: true,
  runtimeKind: input.runtimeKind,
  platformAgentRunId: input.platformAgentRunId ?? null,
  preparedAt: "2026-08-17T20:00:00.000Z",
  preparedExpiresAt: null,
  startedAt: input.startedAt ?? null,
  applicationExecutionContext: null,
});

const createRunHistoryHarness = (initialMetadata: AgentRunMetadata[] = []) => {
  const metadataByRunId = new Map<string, AgentRunMetadata>(
    initialMetadata.map((metadata) => [metadata.runId, { ...metadata }]),
  );
  const metadataService = {
    writeMetadata: vi.fn(async (runId: string, metadata: AgentRunMetadata) => {
      metadataByRunId.set(runId, { ...metadata, runId });
    }),
    readMetadata: vi.fn(async (runId: string) => {
      const metadata = metadataByRunId.get(runId);
      return metadata ? { ...metadata } : null;
    }),
    readMetadataState: vi.fn(async (runId: string) => {
      const metadata = metadataByRunId.get(runId);
      return metadata
        ? { kind: "present" as const, metadata: { ...metadata } }
        : { kind: "missing" as const };
    }),
  };
  const historyCatalogService = {
    recordPreparedRun: vi.fn(async (input: { runId: string; metadata: AgentRunMetadata }) => {
      metadataByRunId.set(input.runId, { ...input.metadata, runId: input.runId });
    }),
    recordRunStarted: vi.fn(async (input: AgentRunMetadata) => {
      const metadata = metadataByRunId.get(input.runId);
      if (!metadata) return null;
      const updated: AgentRunMetadata = {
        ...metadata,
        runtimeKind: input.runtimeKind ?? metadata.runtimeKind,
        platformAgentRunId: input.platformAgentRunId,
        startedAt: input.startedAt ?? metadata.startedAt ?? new Date(0).toISOString(),
      };
      metadataByRunId.set(input.runId, updated);
      return { ...updated };
    }),
    // As the catalog: a prepared run that never started is removed; a started run is refused and kept.
    cancelPreparedRun: vi.fn(async (runId: string) => {
      const metadata = metadataByRunId.get(runId);
      if (!metadata) return { success: true, message: "Prepared run already removed." };
      if (metadata.startedAt) return { success: false, message: "Only unactivated prepared runs can be cancelled." };
      metadataByRunId.delete(runId);
      return { success: true, message: "Prepared run cancelled." };
    }),
    recordRunSummary: vi.fn(async () => undefined),
    recordRunTerminated: vi.fn(async () => undefined),
  };
  return { metadataByRunId, metadataService, historyCatalogService };
};

const workspaceManager = (rootPath = "/tmp/project") => ({
  ensureWorkspaceByRootPath: vi.fn(async () => ({
    workspaceId: "workspace-123",
    getBasePath: () => rootPath,
  })),
  getWorkspaceById: vi.fn(),
});

const createLifecycleService = (
  memoryDir: string,
  agentRunManager: object,
  history: ReturnType<typeof createRunHistoryHarness>,
  workspaces: ReturnType<typeof workspaceManager>,
) => new StandaloneAgentRunLifecycleService(memoryDir, { storedModelChecks: OFFERED_STORED_MODEL_CHECKS,
  agentRunManager: agentRunManager as never,
  metadataService: history.metadataService as never,
  historyCatalogService: history.historyCatalogService as never,
  workspaceManager: workspaces as never,
  tokenUsageReadiness: {
    assertCurrentSchemaReady: vi.fn(),
    assertExistingRunRestoreReady: vi.fn(),
  },
  modelSelectionValidator: { validate: vi.fn(), validateMany: vi.fn() },
});

/**
 * Ordinary (collaboration-eligible) standalone runs are activated by their StandaloneAgentRunRoot,
 * which makes the host ready with the member context it builds. This port models that root.
 */
const hostMemberContext = (runId: string) => ({ identity: { agentRunId: runId }, teamScoped: false }) as never;
const standaloneRootPort = (lifecycleService: StandaloneAgentRunLifecycleService) => ({
  resolveRootAndEnsureAgent: vi.fn((runId: string) =>
    lifecycleService.activateRunAgent(runId, { memberExecutionContext: hostMemberContext(runId) })),
  stopRoot: vi.fn(async () => null),
  stopRootForTaskClosure: vi.fn(async () => null),
  refreshInheritedLaunch: vi.fn(async () => undefined),
});

const unusedProvisioningService = (): AgentRunProvisioningService =>
  Object.create(AgentRunProvisioningService.prototype) as AgentRunProvisioningService;

afterEach(() => vi.clearAllMocks());

describe("AgentRunService integration", () => {
  it.each([
    [RuntimeKind.AUTOBYTEUS, "autobyteus", null],
    [RuntimeKind.CODEX_APP_SERVER, "codex_app_server", "thread-123"],
    [RuntimeKind.CLAUDE_AGENT_SDK, "claude_agent_sdk", "11111111-1111-4111-8111-111111111111"],
  ] as const)(
    "prepares, durably starts, and only then publishes a %s run",
    async (runtimeKind, runtimeKindInput, platformAgentRunId) => {
      const runId = `run-create-${runtimeKind}`;
      const { run, candidate } = createCandidate({ runId, runtimeKind, platformAgentRunId });
      const agentRunManager = testActivationManager({
        getActiveRun: vi.fn(() => null),
        hasActiveRun: vi.fn(() => false),
        newPreparation: vi.fn(async () => candidate),
        restorePreparation: vi.fn(),
        platformPreparation: vi.fn(),
      });
      const history = createRunHistoryHarness();
      const workspaces = workspaceManager();
      const lifecycleService = createLifecycleService("/tmp/memory", agentRunManager, history, workspaces);
      const service = new AgentRunService("/tmp/memory", { ...NO_ROUTED_RUNS,
        agentRunManager: agentRunManager as never,
        metadataService: history.metadataService as never,
        historyCatalogService: history.historyCatalogService as never,
        workspaceManager: workspaces as never,
        agentRunIdentityAllocator: {
          allocateForAgentDefinition: vi.fn(async () => runId),
        },
        lifecycleService,
        standaloneRuns: standaloneRootPort(lifecycleService),
      });

      history.historyCatalogService.recordRunStarted.mockImplementationOnce(async (
        input: AgentRunMetadata & { clearPendingRuntimeSwitch?: boolean },
      ) => {
        expect(candidate.commitPublication).not.toHaveBeenCalled();
        // As the catalog: clearPendingRuntimeSwitch is an instruction of the write, not stored metadata.
        const { clearPendingRuntimeSwitch: _clearPendingRuntimeSwitch, ...metadata } = input;
        const current = history.metadataByRunId.get(input.runId)!;
        const updated = { ...current, ...metadata };
        history.metadataByRunId.set(input.runId, updated);
        return updated;
      });

      const result = await service.createAgentRun({
        agentDefinitionId: "agent-def-1",
        workspaceRootPath: "/tmp/project",
        llmModelIdentifier: "model-1",
        autoExecuteTools: true,
        llmConfig: { temperature: 0.2 },
        runtimeKind: runtimeKindInput,
      });

      expect(result).toEqual({ runId });
      expect(run.runId).toBe(runId);
      expect(readinessAdmission.assertAdmitted).toHaveBeenCalledWith("agent", runId);
      expect(workspaces.ensureWorkspaceByRootPath).toHaveBeenCalledWith("/tmp/project");
      expect(agentRunManager.newPreparation).toHaveBeenCalledWith({
        runId,
        config: expect.objectContaining({
          runtimeKind,
          workspaceId: "workspace-123",
          memoryDir: `/tmp/memory/agents/${runId}`,
          memberExecutionContext: hostMemberContext(runId),
        }),
      });
      expect(history.metadataByRunId.get(runId)).toEqual(expect.objectContaining({
        runId,
        runtimeKind,
        platformAgentRunId,
        preparedAt: expect.any(String),
        startedAt: expect.any(String),
      }));
      expect(history.historyCatalogService.recordPreparedRun).toHaveBeenCalledWith(
        expect.objectContaining({
          runId,
          metadata: expect.objectContaining({ platformAgentRunId: null, startedAt: null }),
        }),
      );
      expect(candidate.commitPublication).toHaveBeenCalledOnce();
    },
  );

  it.each([
    [RuntimeKind.AUTOBYTEUS, "native-restore-1"],
    [RuntimeKind.CODEX_APP_SERVER, "thread-restore-1"],
    [RuntimeKind.CLAUDE_AGENT_SDK, "22222222-2222-4222-8222-222222222222"],
  ] as const)(
    "restores a started %s run through the correct exact continuation path",
    async (runtimeKind, persistedPlatformAgentRunId) => {
      const runId = `run-restore-${runtimeKind}`;
      const expectedPlatformAgentRunId = runtimeKind === RuntimeKind.AUTOBYTEUS
        ? null
        : persistedPlatformAgentRunId;
      const persisted = { ...createMetadata({
        runId,
        runtimeKind,
        workspaceRootPath: `/tmp/${runtimeKind}`,
        platformAgentRunId: persistedPlatformAgentRunId,
        startedAt: "2026-08-17T20:05:00.000Z",
      }), memoryDir: SPOKEN_MEMORY_DIR };
      const { run, candidate } = createCandidate({
        runId,
        runtimeKind,
        platformAgentRunId: expectedPlatformAgentRunId,
      });
      const agentRunManager = testActivationManager({
        getActiveRun: vi.fn(() => null),
        hasActiveRun: vi.fn(() => false),
        newPreparation: vi.fn(),
        restorePreparation: vi.fn(async () => candidate),
        platformPreparation: vi.fn(async () => candidate),
      });
      const history = createRunHistoryHarness([persisted]);
      const workspaces = workspaceManager(persisted.workspaceRootPath);
      const lifecycleService = createLifecycleService("/tmp/memory", agentRunManager, history, workspaces);
      const service = new AgentRunService("/tmp/memory", { ...NO_ROUTED_RUNS,
        agentRunManager: agentRunManager as never,
        metadataService: history.metadataService as never,
        historyCatalogService: history.historyCatalogService as never,
        workspaceManager: workspaces as never,
        provisioningService: unusedProvisioningService(),
        lifecycleService,
        standaloneRuns: standaloneRootPort(lifecycleService),
      });

      await expect(service.restoreAgentRun(runId)).resolves.toMatchObject({
        run,
        metadata: { platformAgentRunId: expectedPlatformAgentRunId },
      });
      expect(readinessAdmission.assertAdmitted).toHaveBeenCalledWith("agent", runId);
      if (runtimeKind === RuntimeKind.AUTOBYTEUS) {
        const restoredContext = agentRunManager.restorePreparation.mock.calls[0]?.[0];
        expect(restoredContext).toMatchObject({
          runId,
          config: expect.objectContaining({
            workspaceId: "workspace-123",
            memoryDir: persisted.memoryDir,
            memberExecutionContext: hostMemberContext(runId),
          }),
          runtimeContext: null,
        });
        expect(agentRunManager.platformPreparation).not.toHaveBeenCalled();
      } else {
        expect(agentRunManager.platformPreparation).toHaveBeenCalledWith({
          runId,
          config: expect.objectContaining({
            workspaceId: "workspace-123",
            memoryDir: persisted.memoryDir,
            memberExecutionContext: hostMemberContext(runId),
          }),
          platformAgentRunId: persistedPlatformAgentRunId,
        });
        expect(agentRunManager.restorePreparation).not.toHaveBeenCalled();
      }
      expect(agentRunManager.newPreparation).not.toHaveBeenCalled();
      expect(candidate.commitPublication).toHaveBeenCalledOnce();
    },
  );

  it("returns an already-active run only when its durable metadata is present", async () => {
    const persisted = createMetadata({
      runId: "run-active",
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      startedAt: "2026-08-17T20:05:00.000Z",
    });
    const activeRun = createActiveRun({ runId: persisted.runId, runtimeKind: persisted.runtimeKind });
    const history = createRunHistoryHarness([persisted]);
    const agentRunManager = { getActiveRun: vi.fn(() => activeRun) };
    const workspaces = workspaceManager();
    const service = new AgentRunService("/tmp/memory", { ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
      agentRunManager: agentRunManager as never,
      metadataService: history.metadataService as never,
      historyCatalogService: history.historyCatalogService as never,
      workspaceManager: workspaces as never,
      provisioningService: unusedProvisioningService(),
      lifecycleService: createLifecycleService(
        "/tmp/memory", agentRunManager, history, workspaces,
      ),
    });

    await expect(service.restoreAgentRun(persisted.runId)).resolves.toEqual({
      run: activeRun,
      metadata: persisted,
    });
  });

  it("terminates native and external active runs through the manager and records termination", async () => {
    const nativeRun = createActiveRun({ runId: "run-term-native", runtimeKind: RuntimeKind.AUTOBYTEUS });
    const externalRun = createActiveRun({ runId: "run-term-external", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK });
    const agentRunManager = {
      getActiveRun: vi.fn((runId: string) => runId === nativeRun.runId
        ? nativeRun
        : runId === externalRun.runId ? externalRun : null),
      terminateAgentRun: vi.fn(async () => true),
      hasActiveRun: vi.fn(() => false),
    };
    const history = createRunHistoryHarness();
    const workspaces = workspaceManager();
    const service = new AgentRunService("/tmp/memory", { ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
      agentRunManager: agentRunManager as never,
      metadataService: history.metadataService as never,
      historyCatalogService: history.historyCatalogService as never,
      workspaceManager: workspaces as never,
      provisioningService: unusedProvisioningService(),
      lifecycleService: createLifecycleService(
        "/tmp/memory", agentRunManager, history, workspaces,
      ),
    });

    await expect(service.terminateAgentRun(nativeRun.runId)).resolves.toMatchObject({
      success: true,
      route: "native",
      runtimeKind: RuntimeKind.AUTOBYTEUS,
    });
    await expect(service.terminateAgentRun(externalRun.runId)).resolves.toMatchObject({
      success: true,
      route: "runtime",
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
    });
    expect(agentRunManager.terminateAgentRun).toHaveBeenCalledTimes(2);
    expect(history.historyCatalogService.recordRunTerminated).toHaveBeenCalledTimes(2);
  });

  it("returns not_found for a missing run or a manager-rejected termination", async () => {
    const deniedRun = createActiveRun({ runId: "run-denied", runtimeKind: RuntimeKind.CODEX_APP_SERVER });
    const history = createRunHistoryHarness();
    const agentRunManager = {
      getActiveRun: vi.fn((runId: string) => runId === deniedRun.runId ? deniedRun : null),
      terminateAgentRun: vi.fn(async () => false),
      hasActiveRun: vi.fn(() => false),
    };
    const workspaces = workspaceManager();
    const service = new AgentRunService("/tmp/memory", { ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
      agentRunManager: agentRunManager as never,
      metadataService: history.metadataService as never,
      historyCatalogService: history.historyCatalogService as never,
      workspaceManager: workspaces as never,
      provisioningService: unusedProvisioningService(),
      lifecycleService: createLifecycleService(
        "/tmp/memory", agentRunManager, history, workspaces,
      ),
    });

    await expect(service.terminateAgentRun("missing-run")).resolves.toMatchObject({
      success: false,
      route: "not_found",
      runtimeKind: null,
    });
    await expect(service.terminateAgentRun(deniedRun.runId)).resolves.toMatchObject({
      success: false,
      route: "not_found",
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
    });
    expect(history.historyCatalogService.recordRunTerminated).not.toHaveBeenCalled();
  });

  it("rejects unsupported runtime kinds before allocating or constructing a candidate", async () => {
    const history = createRunHistoryHarness();
    const allocateForAgentDefinition = vi.fn(async () => "unused");
    const agentRunManager = testActivationManager({
      getActiveRun: vi.fn(),
      hasActiveRun: vi.fn(() => false),
      newPreparation: vi.fn(),
    });
    const workspaces = workspaceManager();
    const service = new AgentRunService("/tmp/memory", { ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
      agentRunManager: agentRunManager as never,
      metadataService: history.metadataService as never,
      historyCatalogService: history.historyCatalogService as never,
      workspaceManager: workspaces as never,
      agentRunIdentityAllocator: { allocateForAgentDefinition },
      lifecycleService: createLifecycleService(
        "/tmp/memory", agentRunManager, history, workspaces,
      ),
    });

    await expect(service.createAgentRun({
      agentDefinitionId: "agent-def-1",
      workspaceRootPath: "/tmp/project",
      llmModelIdentifier: "model-1",
      autoExecuteTools: true,
      runtimeKind: "unsupported_runtime",
    })).rejects.toThrow("not supported");
    expect(allocateForAgentDefinition).not.toHaveBeenCalled();
    expect(agentRunManager.newPreparation).not.toHaveBeenCalled();
  });
});
