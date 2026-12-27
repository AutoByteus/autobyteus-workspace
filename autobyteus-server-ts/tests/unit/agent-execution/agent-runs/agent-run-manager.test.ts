import { testBackendFactory } from "../../../fixtures/agent-run-preparation-fixtures.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import type { AgentOperationResult } from "../../../../src/agent-execution/domain/agent-operation-result.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { AgentRunResourceManager } from "../../../../src/agent-execution/services/agent-run-resource-manager.js";
import { AgentRunActivationRegistry } from "../../../../src/agent-execution/runtime/agent-run-activation-registry.js";
import { RunPassRegistry } from "../../../../src/credential-proxy/run-pass-registry.js";
import type { IntegrationRunAccess } from "../../../../src/credential-proxy/integration-run-access.js";
import { RegistryRunPassRevocation, type RunPassRevocation } from "../../../../src/credential-proxy/run-pass-revocation.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { AgentRunHistoryCatalogService } from "../../../../src/run-history/services/agent-run-history-catalog-service.js";
import {
  PreviousRuntimeReleasePendingError,
  isAgentRunActivationQuarantineError,
} from "../../../../src/agent-execution/errors.js";
import type { AgentRunBackendFactory } from "../../../../src/agent-execution/backends/agent-run-backend-factory.js";
import type { AgentToolMcpRunSessionDeactivator } from "../../../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import {
  createRecordingAgentToolMcpRunSessionDeactivator,
} from "../../../fixtures/agent-tool-mcp-run-session-deactivator-fixtures.js";
import { factoriesOf, testExecutionProfile } from "../../../fixtures/agent-run-execution-profile-fixtures.js";
import type { AgentRunInputPreface } from "../../../../src/agent-execution/domain/agent-run-input-preface.js";
import type { AgentRunLifecycleObserver } from "../../../../src/agent-execution/domain/agent-run-lifecycle-observer.js";
import { profileKindOf } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { ApplicationExecutionUnavailableError } from "../../../../src/agent-execution/runtime/agent-run-execution-profile.js";
import { RunningAgents } from "../../../../src/agent-collaboration/running/running-agents.js";
import { ActiveCollaborationRootDirectory } from "../../../../src/agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { GlobalAgentRunMessageRouter } from "../../../../src/agent-communication/services/global-agent-run-message-router.js";
import { buildAgentRunMessageSenderContext } from "../../../../src/agent-communication/domain/agent-run-message-sender.js";

const createConfig = (runtimeKind: RuntimeKind = RuntimeKind.CODEX_APP_SERVER) =>
  new AgentRunConfig({
    runtimeKind,
    agentDefinitionId: "agent-def-1",
    llmModelIdentifier:
      runtimeKind === RuntimeKind.CLAUDE_AGENT_SDK ? "claude-sonnet-4-5" : "gpt-5.3-codex",
    autoExecuteTools: false,
    workspaceId: "workspace-1",
    llmConfig: null,
  });

const createBackend = (input: {
  runId: string;
  runtimeKind?: RuntimeKind;
  platformAgentRunId?: string | null;
  terminateMakesInactive?: boolean;
  terminationResults?: readonly AgentOperationResult[];
}) => {
  let active = true;
  let terminationIndex = 0;
  const runtimeKind = input.runtimeKind ?? RuntimeKind.CODEX_APP_SERVER;
  const config = createConfig(runtimeKind);
  const backend = {
    runId: input.runId,
    runtimeKind,
    inputCapabilities: { activeTurnAppend: "unsupported" },
    compactionRecovery: { kind: "unsupported" },
    backgroundTaskInspection: { kind: "unsupported" },
    getContext: () => new AgentRunContext({ runId: input.runId, config, runtimeContext: null }),
    getPlatformAgentRunId: () => input.platformAgentRunId ?? null,
    isActive: () => active,
    getLifecycleSnapshot: () => ({
      availability: active ? "active" as const : "inactive" as const,
      phase: active ? "running" as const : "terminated" as const,
      currentTurn: { kind: "NONE" as const },
    }),
    subscribeToSourceEventBatches: () => () => undefined,
    postUserMessage: vi.fn().mockResolvedValue({ accepted: true }),
    approveToolInvocation: vi.fn().mockResolvedValue({ accepted: true }),
    interrupt: vi.fn().mockResolvedValue({ accepted: true }),
    terminate: vi.fn(async () => {
      const result = input.terminationResults?.[terminationIndex++] ?? { accepted: true };
      if (result.accepted && input.terminateMakesInactive !== false) active = false;
      return result;
    }),
    setActive: (value: boolean) => { active = value; },
  };
  return backend;
};

/** A backend factory a test gives: a real one, or the create/restore pair `testBackendFactory` wraps. */
type TestBackendDefinition = AgentRunBackendFactory | Readonly<{
  createBackend: (...args: any[]) => unknown;
  restoreBackend: (...args: any[]) => unknown;
}>;

const unavailableBackendFactory: TestBackendDefinition = Object.freeze({
  createBackend: () => Promise.reject(new Error("Backend factory is outside this test scenario.")),
  restoreBackend: () => Promise.reject(new Error("Backend factory is outside this test scenario.")),
});

const createManagerFixture = (input: {
  autoByteusBackendFactory?: TestBackendDefinition;
  codexBackendFactory?: TestBackendDefinition;
  claudeBackendFactory?: TestBackendDefinition;
  runFileChangeService?: unknown;
  publishedArtifactRelayService?: unknown;
  memoryRecorder?: unknown;
  agentToolMcpRunSessionDeactivator?: AgentToolMcpRunSessionDeactivator;
  lifecycleObserver?: { runPublished: ReturnType<typeof vi.fn> };
  inputPreface?: AgentRunInputPreface;
  runPasses?: RunPassRevocation | null;
}) => {
  const runSessions = input.agentToolMcpRunSessionDeactivator
    ?? createRecordingAgentToolMcpRunSessionDeactivator().deactivator;
  const runFileChangeService = (input.runFileChangeService ?? {
    attachToRun: vi.fn(() => vi.fn()),
  }) as never;
  const publishedArtifactRelayService = (input.publishedArtifactRelayService ?? {
    attachToRun: vi.fn(() => vi.fn()),
  }) as never;
  const memoryRecorder = (input.memoryRecorder ?? {
    attachToRun: vi.fn(() => vi.fn()),
    onUserMessageForwarded: vi.fn(),
  }) as never;
  const activationRegistry = new AgentRunActivationRegistry(
    new AgentRunResourceManager({
      runFileChangeService,
      memoryRecorder, streamSequences: { attachToRun: vi.fn(() => vi.fn()) }, workJournalUpdater: { attachToRun: vi.fn(() => vi.fn()) },
      mcpServerInstances: { cleanupMcpServerInstancesForAgent: async () => undefined },
      runPasses: input.runPasses ?? null,
    }),
  );
  const autoByteusDefinition = input.autoByteusBackendFactory ?? unavailableBackendFactory;
  const autoByteusBackendFactory = "beginPreparation" in autoByteusDefinition ? autoByteusDefinition : testBackendFactory(autoByteusDefinition);
  const codexDefinition = input.codexBackendFactory ?? unavailableBackendFactory;
  const codexBackendFactory = "beginPreparation" in codexDefinition ? codexDefinition : testBackendFactory(codexDefinition);
  const claudeDefinition = input.claudeBackendFactory ?? unavailableBackendFactory;
  const claudeBackendFactory = "beginPreparation" in claudeDefinition ? claudeDefinition : testBackendFactory(claudeDefinition);
  return {
    activationRegistry,
    manager: new AgentRunManager({
      general: testExecutionProfile({ factories: factoriesOf({ autoByteus: autoByteusBackendFactory, codex: codexBackendFactory, claude: claudeBackendFactory }), runSessions, artifactRelay: publishedArtifactRelayService, inputPreface: input.inputPreface, lifecycleObserver: input.lifecycleObserver && { runReleased: () => undefined, ...input.lifecycleObserver } as AgentRunLifecycleObserver }),
      activationRegistry,
      providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
      runPasses: input.runPasses ?? null,
    }),
  };
};

const createManager = (input: Parameters<typeof createManagerFixture>[0]) =>
  createManagerFixture(input).manager;

describe("AgentRunManager candidate lifecycle", () => {
  beforeEach(() => undefined);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps a new run private until synchronous candidate publication", async () => {
    const backend = createBackend({
      runId: "run-codex",
      platformAgentRunId: "thread-codex",
    });
    const codexBackendFactory = {
      createBackend: vi.fn(async () => backend),
      restoreBackend: vi.fn(),
    };
    const manager = createManager({ codexBackendFactory });
    const config = createConfig();

    const candidate = await manager.beginActivation({ kind: "new", ...({ runId: "run-codex", config }) }).prepare();

    expect(candidate).toMatchObject({
      runId: "run-codex",
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      platformAgentRunId: "thread-codex",
    });
    expect(manager.getActiveRun("run-codex")).toBeNull();
    expect(codexBackendFactory.createBackend).toHaveBeenCalledWith(config, "run-codex");

    const published = candidate.commitPublication();
    expect(manager.getActiveRun("run-codex")).toBe(published);
    expect(published.runId).toBe("run-codex");
  });

  it("tells the lifecycle observer about a run only once it is published, with its activation kind", async () => {
    const backend = createBackend({ runId: "run-observed", platformAgentRunId: "thread-observed" });
    const lifecycleObserver = { runPublished: vi.fn(() => { throw new Error("observer failed"); }) };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const manager = createManager({
      codexBackendFactory: { createBackend: vi.fn(async () => backend), restoreBackend: vi.fn() },
      lifecycleObserver,
    });

    const candidate = await manager.beginActivation({ kind: "new", runId: "run-observed", config: createConfig() }).prepare();
    expect(lifecycleObserver.runPublished).not.toHaveBeenCalled();

    // A failing observer never fails the publication.
    const published = candidate.commitPublication();
    expect(lifecycleObserver.runPublished).toHaveBeenCalledExactlyOnceWith(published, "new");
    expect(manager.getActiveRun("run-observed")).toBe(published);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("run-observed"));
  });

  it("delivers the live run and each replacement synchronously, isolating failures and unsubscribe", async () => {
    const runId = "run-followed";
    const manager = createManager({
      codexBackendFactory: { createBackend: async () => createBackend({ runId }), restoreBackend: vi.fn() },
    });
    const prepare = () => manager.beginActivation({ kind: "new", runId, config: createConfig() }).prepare();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const broken = vi.fn(() => { throw new Error("not for logs"); });
    const seen = vi.fn();
    const unrelated = vi.fn();
    const offOther = manager.followRun("other", unrelated);
    const offFirst = manager.followRun(runId, seen);
    const first = await prepare();
    expect(seen).not.toHaveBeenCalled();
    const live = first.commitPublication();
    expect(seen).toHaveBeenCalledExactlyOnceWith(live);
    const offBroken = manager.followRun(runId, broken);
    const offSecond = manager.followRun(runId, seen);
    expect(seen).toHaveBeenNthCalledWith(2, live);
    offFirst();
    await manager.terminateAgentRun(runId);

    const replacement = await prepare();
    expect(seen).toHaveBeenCalledTimes(2);
    const next = replacement.commitPublication();
    expect(seen).toHaveBeenNthCalledWith(3, next);
    expect(broken).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls.filter(([line]) => String(line).includes(runId))).toEqual([
      [`AgentRun follower of '${runId}' failed.`], [`AgentRun follower of '${runId}' failed.`],
    ]);
    offSecond();
    offBroken();
    await manager.terminateAgentRun(runId);
    (await prepare()).commitPublication();
    expect(seen).toHaveBeenCalledTimes(3);
    expect(broken).toHaveBeenCalledTimes(2);
    expect(unrelated).not.toHaveBeenCalled();
    offOther();
  });

  it("claims the run id before the first backend await and rejects overlapping preparation", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const codexBackendFactory = {
      createBackend: vi.fn(async () => {
        await gate;
        return createBackend({ runId: "run-overlap" });
      }),
      restoreBackend: vi.fn(),
    };
    const manager = createManager({ codexBackendFactory });
    const config = createConfig();

    const first = manager.beginActivation({ kind: "new", ...({ runId: "run-overlap", config }) }).prepare();
    await expect(Promise.resolve().then(() => manager.beginActivation({ kind: "new", ...({ runId: "run-overlap", config }) }).prepare()))
      .rejects.toMatchObject({ code: "AGENT_RUN_ACTIVATION_IN_PROGRESS_CONFLICT" });
    // Shared-workspace admission may await its local descriptor before native preparation.
    await vi.waitFor(() => expect(codexBackendFactory.createBackend).toHaveBeenCalledOnce());

    release();
    const candidate = await first;
    expect(manager.getActiveRun("run-overlap")).toBeNull();
    await expect(candidate.abort()).resolves.toEqual({ kind: "aborted" });
  });

  it("allows retry only after candidate abort confirms inactivity", async () => {
    const codexBackendFactory = {
      createBackend: vi.fn(async () => createBackend({ runId: "run-retry" })),
      restoreBackend: vi.fn(),
    };
    const manager = createManager({ codexBackendFactory });
    const config = createConfig();

    const first = await manager.beginActivation({ kind: "new", ...({ runId: "run-retry", config }) }).prepare();
    const [abortOne, abortTwo] = await Promise.all([first.abort(), first.abort()]);
    expect(abortOne).toEqual({ kind: "aborted" });
    expect(abortTwo).toEqual({ kind: "aborted" });

    const retry = await manager.beginActivation({ kind: "new", ...({ runId: "run-retry", config }) }).prepare();
    expect(codexBackendFactory.createBackend).toHaveBeenCalledTimes(2);
    await retry.abort();
  });

  it("quarantines an uncertain candidate cleanup and rejects same-process replacement", async () => {
    const codexBackendFactory = {
      createBackend: vi.fn(async () => createBackend({
        runId: "run-quarantine",
        terminateMakesInactive: false,
      })),
      restoreBackend: vi.fn(),
    };
    const manager = createManager({ codexBackendFactory });
    const config = createConfig();

    const candidate = await manager.beginActivation({ kind: "new", ...({ runId: "run-quarantine", config }) }).prepare();
    await expect(candidate.abort()).resolves.toMatchObject({ kind: "quarantined" });
    await expect(Promise.resolve().then(() => manager.beginActivation({ kind: "new", ...({ runId: "run-quarantine", config }) }).prepare()))
      .rejects.toMatchObject({ code: "AGENT_RUN_ACTIVATION_CLEANUP_FAILED" });
    expect(codexBackendFactory.createBackend).toHaveBeenCalledOnce();
  });

  it.each([
    [RuntimeKind.CODEX_APP_SERVER, "thread-restore-1"],
    [RuntimeKind.CLAUDE_AGENT_SDK, "22222222-2222-4222-8222-222222222222"],
  ] as const)("strictly restores %s from the exact provider identity", async (runtimeKind, platformAgentRunId) => {
    const backend = createBackend({
      runId: `run-${runtimeKind}`,
      runtimeKind,
      platformAgentRunId,
    });
    const factory = {
      createBackend: vi.fn(),
      restoreBackend: vi.fn(async () => backend),
    };
    const manager = createManager(runtimeKind === RuntimeKind.CODEX_APP_SERVER
      ? { codexBackendFactory: factory }
      : { claudeBackendFactory: factory });
    const config = createConfig(runtimeKind);

    const candidate = await manager.beginActivation({ kind: "platform_restore", ...({
      runId: `run-${runtimeKind}`,
      config,
      platformAgentRunId,
    }) }).prepare();

    expect(candidate.platformAgentRunId).toBe(platformAgentRunId);
    expect(manager.getActiveRun(candidate.runId)).toBeNull();
    expect(factory.restoreBackend).toHaveBeenCalledWith(expect.objectContaining({
      runId: candidate.runId,
      config,
    }));
    candidate.commitPublication();
    expect(manager.getActiveRun(candidate.runId)?.getPlatformAgentRunId()).toBe(platformAgentRunId);
  });

  it("ends the credential-proxy pass a backend got during an activation that fails before attachment (AR-002)", async () => {
    const passes = new RunPassRegistry();
    const integrationRunAccess: IntegrationRunAccess = {
      environmentForRun: async (run) => ({ AUTOBYTEUS_GITHUB_API_URL: `http://127.0.0.1:1/r/${passes.issue(run, [])}/github/api` }),
      integrationsStartingOnRestart: async () => [],
    };
    let pass = "";
    const manager = createManager({
      codexBackendFactory: {
        // The backend prepares the run (issuing its pass), then the activation fails on the identity check.
        createBackend: vi.fn(async (config: AgentRunConfig, runId: string) => {
          pass = /\/r\/(rp_[^/]+)\//.exec((await integrationRunAccess.environmentForRun(
            { runId, agentDefinitionId: config.agentDefinitionId }, {})).AUTOBYTEUS_GITHUB_API_URL!)![1]!;
          return createBackend({ runId: "different-run" });
        }),
        restoreBackend: vi.fn(),
      },
      runPasses: new RegistryRunPassRevocation(passes, { release: vi.fn() }),
    });

    await expect(manager.beginActivation({ kind: "new", runId: "run-failed-activation", config: createConfig() }).prepare())
      .rejects.toThrow("different exact AgentRun identity");

    expect(pass).toMatch(/^rp_/);
    expect(passes.lookup(pass)).toBeNull();
  });

  it("ends an attached run's credential-proxy pass when the run is released, a pass holding only a provider relay too (AR-008)", async () => {
    const passes = new RunPassRegistry();
    const pass = passes.grantProviderRelay({ runId: "run-released", agentDefinitionId: "agent-a" }, "deepseek", "apiKey");
    const manager = createManager({
      codexBackendFactory: { createBackend: vi.fn(async () => createBackend({ runId: "run-released" })), restoreBackend: vi.fn() },
      runPasses: new RegistryRunPassRevocation(passes, { release: vi.fn() }),
    });
    const candidate = await manager.beginActivation({ kind: "new", runId: "run-released", config: createConfig() }).prepare();
    candidate.commitPublication();
    expect(passes.lookup(pass)).not.toBeNull();

    await expect(manager.terminateAgentRun("run-released")).resolves.toBe(true);

    expect(passes.lookup(pass)).toBeNull();
  });

  it("aborts a mismatched platform restore privately and leaves confirmed cleanup retryable", async () => {
    const firstBackend = createBackend({
      runId: "run-mismatch",
      platformAgentRunId: "thread-wrong",
    });
    const exactBackend = createBackend({
      runId: "run-mismatch",
      platformAgentRunId: "thread-expected",
    });
    const codexBackendFactory = {
      createBackend: vi.fn(),
      restoreBackend: vi.fn()
        .mockResolvedValueOnce(firstBackend)
        .mockResolvedValueOnce(exactBackend),
    };
    const manager = createManager({ codexBackendFactory });
    const input = {
      runId: "run-mismatch",
      config: createConfig(),
      platformAgentRunId: "thread-expected",
    };

    await expect(manager.beginActivation({ kind: "platform_restore", ...(input) }).prepare())
      .rejects.toThrow("The persisted provider conversation could not be restored.");
    expect(manager.getActiveRun("run-mismatch")).toBeNull();
    expect(firstBackend.terminate).toHaveBeenCalledOnce();

    const retry = await manager.beginActivation({ kind: "platform_restore", ...(input) }).prepare();
    expect(retry.platformAgentRunId).toBe("thread-expected");
    await retry.abort();
  });

  it("rolls back already-attached run resources when a later attachment fails", async () => {
    const detachRunFiles = vi.fn();
    const failure = new Error("artifact attachment failed");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const backend = createBackend({ runId: "run-attach-failure" });
    const codexBackendFactory = {
      createBackend: vi.fn(async () => backend),
      restoreBackend: vi.fn(),
    };
    const manager = createManager({
      codexBackendFactory,
      runFileChangeService: { attachToRun: vi.fn(() => detachRunFiles) },
      publishedArtifactRelayService: { attachToRun: vi.fn(() => { throw failure; }) },
    });

    const rejected = await manager.beginActivation({ kind: "new", ...({
      runId: "run-attach-failure",
      config: createConfig(),
    }) }).prepare().catch((error: unknown) => error as Error & { cause?: AggregateError });
    expect(rejected).toMatchObject({ name: "AgentRunResourceAttachmentError", errors: [failure] });
    expect(detachRunFiles).toHaveBeenCalledOnce();
    expect(backend.terminate).toHaveBeenCalledOnce();
    expect(manager.getActiveRun("run-attach-failure")).toBeNull();
  });

  it("deactivates exactly once when a post-activation backend identity mismatch fails before attachment", async () => {
    const recording = createRecordingAgentToolMcpRunSessionDeactivator();
    const backend = createBackend({ runId: "different-run" });
    const manager = createManager({
      codexBackendFactory: {
        createBackend: vi.fn(async () => backend),
        restoreBackend: vi.fn(),
      },
      agentToolMcpRunSessionDeactivator: recording.deactivator,
    });

    await expect(manager.beginActivation({ kind: "new", ...({
      runId: "run-before-attachment",
      config: createConfig(),
    }) }).prepare()).rejects.toThrow("different exact AgentRun identity");

    expect(recording.getDeactivatedRunIds()).toEqual(["run-before-attachment"]);
    expect(backend.terminate).toHaveBeenCalledOnce();
  });

  it("quarantines attachment rollback when exact-run session deactivation fails", async () => {
    const primary = new Error("artifact attachment failed");
    const cleanup = new Error("attached session deactivation failed");
    const deactivator = {
      deactivateForRun: vi.fn(() => { throw cleanup; }),
    };
    const manager = createManager({
      codexBackendFactory: {
        createBackend: vi.fn(async () => createBackend({ runId: "run-attach-cleanup" })),
        restoreBackend: vi.fn(),
      },
      publishedArtifactRelayService: {
        attachToRun: vi.fn(() => { throw primary; }),
      },
      agentToolMcpRunSessionDeactivator: deactivator,
    });

    const error = await manager.beginActivation({ kind: "new", ...({
      runId: "run-attach-cleanup",
      config: createConfig(),
    }) }).prepare().catch((caught: unknown) => caught as Error & { cause?: AggregateError });

    expect(error).toBeInstanceOf(AggregateError);
    expect((error as AggregateError).errors[0]).toMatchObject({ name: "AgentRunResourceAttachmentError", errors: [primary, cleanup] });
    expect((error as AggregateError).errors[1]).toMatchObject({ errors: [cleanup] });
    expect(deactivator.deactivateForRun.mock.calls.every(([id]) => id === "run-attach-cleanup")).toBe(true);
    expect(deactivator.deactivateForRun.mock.calls.length).toBeGreaterThanOrEqual(1);
  });

  it.each(["create", "restore"] as const)(
    "deactivates pre-attachment sessions after a post-activation %s failure",
    async (operation) => {
      const providerFailure = new Error(`${operation} failed after activation`);
      const recording = createRecordingAgentToolMcpRunSessionDeactivator();
      const codexBackendFactory = {
        createBackend: vi.fn(async () => { throw providerFailure; }),
        restoreBackend: vi.fn(async () => { throw providerFailure; }),
      };
      const manager = createManager({
        codexBackendFactory,
        agentToolMcpRunSessionDeactivator: recording.deactivator,
      });
      const promise = operation === "create"
        ? manager.beginActivation({ kind: "new", ...({ runId: "run-post-activation", config: createConfig() }) }).prepare()
        : manager.beginActivation({ kind: "restore", context: new AgentRunContext({
            runId: "run-post-activation",
            config: createConfig(),
            runtimeContext: null,
          }) }).prepare();

      await expect(promise).rejects.toBe(providerFailure);
      expect(recording.getDeactivatedRunIds()).toEqual(["run-post-activation"]);
    },
  );

  it("quarantines with primary then deactivation cleanup evidence", async () => {
    const primary = new Error("provider failed after activation");
    const cleanup = new Error("session deactivation failed");
    const deactivator = {
      deactivateForRun: vi.fn(() => { throw cleanup; }),
    };
    const manager = createManager({
      codexBackendFactory: {
        createBackend: vi.fn(async () => { throw primary; }),
        restoreBackend: vi.fn(),
      },
      agentToolMcpRunSessionDeactivator: deactivator,
    });

    const error = await manager.beginActivation({ kind: "new", ...({
      runId: "run-cleanup-failure",
      config: createConfig(),
    }) }).prepare().catch((caught: unknown) => caught as Error & { cause?: AggregateError });
    expect(error).toBeInstanceOf(AggregateError);
    expect((error as AggregateError).errors[0]).toBe(primary);
    expect((error as AggregateError).errors[1]).toMatchObject({ errors: [cleanup] });
    expect(deactivator.deactivateForRun).toHaveBeenCalledWith("run-cleanup-failure");
  });

  it("rejects another candidate after publication without replacing the active run", async () => {
    const codexBackendFactory = {
      createBackend: vi.fn(async () => createBackend({ runId: "run-active" })),
      restoreBackend: vi.fn(),
    };
    const manager = createManager({ codexBackendFactory });
    const config = createConfig();
    const candidate = await manager.beginActivation({ kind: "new", ...({ runId: "run-active", config }) }).prepare();
    const published = candidate.commitPublication();

    await expect(Promise.resolve().then(() => manager.beginActivation({ kind: "new", ...({ runId: "run-active", config }) }).prepare()))
      .rejects.toMatchObject({ code: "AGENT_RUN_ACTIVATION_IN_PROGRESS_CONFLICT" });
    expect(codexBackendFactory.createBackend).toHaveBeenCalledOnce();
    expect(manager.getActiveRun("run-active")).toBe(published);
  });

  it("detaches run resources and invokes exact-run MCP cleanup after accepted termination", async () => {
    const detachRunFiles = vi.fn();
    const detachArtifacts = vi.fn();
    const detachMemory = vi.fn();
    const codexBackendFactory = {
      createBackend: vi.fn(async () => createBackend({ runId: "run-with-mcp" })),
      restoreBackend: vi.fn(),
    };
    const recording = createRecordingAgentToolMcpRunSessionDeactivator();
    const manager = createManager({
      codexBackendFactory,
      runFileChangeService: { attachToRun: vi.fn(() => detachRunFiles) },
      publishedArtifactRelayService: { attachToRun: vi.fn(() => detachArtifacts) },
      memoryRecorder: {
        attachToRun: vi.fn(() => detachMemory),
        onUserMessageForwarded: vi.fn(),
      },
      agentToolMcpRunSessionDeactivator: recording.deactivator,
    });
    const candidate = await manager.beginActivation({ kind: "new", ...({
      runId: "run-with-mcp",
      config: createConfig(),
    }) }).prepare();
    candidate.commitPublication();

    const prepareTermination = vi.spyOn(manager, "prepareAgentRunTermination");

    await expect(manager.terminateAgentRun("run-with-mcp")).resolves.toBe(true);

    expect(detachRunFiles).toHaveBeenCalledOnce();
    expect(detachArtifacts).toHaveBeenCalledOnce();
    expect(detachMemory).toHaveBeenCalledOnce();
    expect(recording.getDeactivatedRunIds()).toEqual(["run-with-mcp"]);
    expect(prepareTermination).toHaveBeenCalledOnce();
  });
});

describe("AgentRunManager execution profiles (autobyteus-80 UC-006, UC-010, UC-014, UC-024)", () => {
  const applicationContext = {
    applicationId: "app-lead-radar", bindingId: "binding-1",
    producer: { agentRunId: "run-app", displayName: "Lead Radar" },
  };
  const applicationConfig = () => new AgentRunConfig({
    runtimeKind: RuntimeKind.CODEX_APP_SERVER, agentDefinitionId: "agent-def-1", llmModelIdentifier: "gpt-5.3-codex",
    autoExecuteTools: false, workspaceId: "workspace-1", llmConfig: null, applicationExecutionContext: applicationContext,
  });
  const codexFactory = (runId: string) => {
    const definition = { createBackend: vi.fn(async () => createBackend({ runId })), restoreBackend: vi.fn() };
    return { definition, factory: testBackendFactory(definition) as AgentRunBackendFactory };
  };
  const applicationProfile = (factory: AgentRunBackendFactory, inputPreface?: AgentRunInputPreface) =>
    testExecutionProfile({ kind: "application", factories: { [RuntimeKind.CODEX_APP_SERVER]: factory }, inputPreface });

  it("decides the profile from the run's own config: an application execution context means the Application profile", () => {
    expect(profileKindOf(createConfig())).toBe("general");
    expect(profileKindOf(applicationConfig())).toBe("application");
  });

  it("builds a person's run with the General profile and stamps it 'general'", async () => {
    const general = codexFactory("run-user");
    const manager = createManager({ codexBackendFactory: general.definition });
    const app = codexFactory("run-user");
    manager.attachApplicationProfile(applicationProfile(app.factory));

    const run = (await manager.beginActivation({ kind: "new", runId: "run-user", config: createConfig() }).prepare()).commitPublication();

    expect(run.executionProfileKind).toBe("general");
    expect(general.definition.createBackend).toHaveBeenCalledOnce();
    expect(app.definition.createBackend).not.toHaveBeenCalled();
  });

  it("builds an application's run with the attached Application profile and stamps it 'application'", async () => {
    const general = codexFactory("run-app");
    const manager = createManager({ codexBackendFactory: general.definition });
    const app = codexFactory("run-app");
    const takePreface = vi.fn(async () => null);
    manager.attachApplicationProfile(applicationProfile(app.factory,
      { takePreface, prefaceDelivered: vi.fn(), prefaceReturned: vi.fn() }));

    const run = (await manager.beginActivation({ kind: "new", runId: "run-app", config: applicationConfig() }).prepare()).commitPublication();

    expect(run.executionProfileKind).toBe("application");
    expect(app.definition.createBackend).toHaveBeenCalledOnce();
    expect(general.definition.createBackend).not.toHaveBeenCalled();
    await run.postUserMessage(new AgentInputUserMessage("hello"));
    expect(takePreface).toHaveBeenCalledWith(run, expect.anything());
  });

  it("refuses an application's run while no Application profile is attached, never falling back to General", async () => {
    const general = codexFactory("run-app");
    const manager = createManager({ codexBackendFactory: general.definition });

    expect(() => manager.beginActivation({ kind: "new", runId: "run-app", config: applicationConfig() }))
      .toThrow(ApplicationExecutionUnavailableError);
    expect(general.definition.createBackend).not.toHaveBeenCalled();
    expect(manager.getActiveRun("run-app")).toBeNull();
  });

  it("accepts one Application profile at a time; after its detach an application's run is refused again", async () => {
    const manager = createManager({});
    const app = codexFactory("run-app");
    expect(() => manager.attachApplicationProfile(testExecutionProfile())).toThrow("Only an 'application' profile");
    const detach = manager.attachApplicationProfile(applicationProfile(app.factory));
    expect(() => manager.attachApplicationProfile(applicationProfile(app.factory))).toThrow("already attached");

    detach();
    expect(() => manager.beginActivation({ kind: "new", runId: "run-app", config: applicationConfig() }))
      .toThrow(ApplicationExecutionUnavailableError);
    expect(() => manager.attachApplicationProfile(applicationProfile(app.factory))).not.toThrow();
  });

  it("UC-024: a removed app's run continued from the studio is restored with the Application profile, and is not running for a user's agent", async () => {
    const general = codexFactory("run-app");
    const manager = createManager({ codexBackendFactory: general.definition });
    const app = { createBackend: vi.fn(), restoreBackend: vi.fn(async () => createBackend({ runId: "run-app" })) };
    manager.attachApplicationProfile(applicationProfile(testBackendFactory(app) as AgentRunBackendFactory));

    // The run's record still holds its application context: the restore takes the profile from it, not from the app.
    const run = (await manager.beginActivation({ kind: "restore", context: new AgentRunContext({
      runId: "run-app", config: applicationConfig(), runtimeContext: null,
    }) }).prepare()).commitPublication();

    expect(run.executionProfileKind).toBe("application");
    expect(app.restoreBackend).toHaveBeenCalledOnce();
    expect(general.definition.restoreBackend).not.toHaveBeenCalled();
    // A user's agent messaging it by run ID: the node's collaboration leaves it out (the process wiring of RunningAgents).
    const running = new RunningAgents({ roots: new ActiveCollaborationRootDirectory(), statuses: () => ({ runAgentStatuses: () => [] }),
      executionProfileKindOf: (id) => manager.getActiveRun(id)?.executionProfileKind ?? null });
    const router = new GlobalAgentRunMessageRouter({ crossRun: { route: async () => null, admitPeerRun: async () => "not_peer" as const },
      nodes: { check: async () => null }, outgoing: { send: async () => ({ ok: true as const, files: [] }) },
      coordinators: { teamCoordinatorOf: async () => null }, channel: () => null, agentRunManager: manager, running });
    const userAgent = buildAgentRunMessageSenderContext({ senderRunId: "user-run", senderName: "Planner", runtimeKind: RuntimeKind.CODEX_APP_SERVER });
    await expect(router.deliver({ sender: userAgent, targetAgentRunId: "run-app", content: "Are you there?" }))
      .resolves.toMatchObject({ accepted: false, code: "TARGET_AGENT_RUN_NOT_ACTIVE" });
  });

  it("requires its General profile to be of kind 'general'", () => {
    expect(() => new AgentRunManager({
      general: testExecutionProfile({ kind: "application" }),
      activationRegistry: new AgentRunActivationRegistry({} as never),
      providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
      runPasses: null,
    })).toThrow("must be of kind 'general'");
  });
});

describe("AgentRunManager published-run termination", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const publish = async (input: {
    runId: string;
    backend?: ReturnType<typeof createBackend>;
    deactivator?: AgentToolMcpRunSessionDeactivator;
  }) => {
    const backend = input.backend ?? createBackend({ runId: input.runId });
    const fixture = createManagerFixture({
      codexBackendFactory: {
        createBackend: vi.fn(async () => backend),
        restoreBackend: vi.fn(),
      },
      agentToolMcpRunSessionDeactivator: input.deactivator,
    });
    const candidate = await fixture.manager.beginActivation({ kind: "new",
      runId: input.runId,
      config: createConfig(),
    }).prepare();
    return { ...fixture, backend, run: candidate.commitPublication() };
  };

  it("allows only one non-waiting quiescence preparation attempt per exact run", async () => {
    const { manager, run } = await publish({ runId: "run-quiescent-attempt" });
    let resolve!: (value: null) => void;
    const pending = new Promise<null>((settle) => { resolve = settle; });
    const tryPrepare = vi.spyOn(run, "tryPrepareTerminationIfQuiescent")
      .mockReturnValue(pending);

    const first = manager.tryPrepareAgentRunTerminationIfQuiescent(run);
    await expect(manager.tryPrepareAgentRunTerminationIfQuiescent(run)).resolves.toBeNull();
    expect(tryPrepare).toHaveBeenCalledOnce();

    resolve(null);
    await expect(first).resolves.toBeNull();
    await expect(manager.tryPrepareAgentRunTerminationIfQuiescent(run)).resolves.toBeNull();
    expect(tryPrepare).toHaveBeenCalledTimes(2);
  });

  it("cancels through the exact run without releasing it and permits a fresh preparation", async () => {
    const recording = createRecordingAgentToolMcpRunSessionDeactivator();
    const { manager, run, backend } = await publish({
      runId: "run-cancel",
      deactivator: recording.deactivator,
    });
    const prepared = await manager.prepareAgentRunTermination(run);

    prepared.cancel();

    expect(() => prepared.commit()).toThrow("was cancelled");
    await expect(run.postUserMessage(new AgentInputUserMessage("after cancellation")))
      .resolves.toMatchObject({ accepted: true });
    expect(manager.getActiveRun(run.runId)).toBe(run);
    expect(recording.getDeactivatedRunIds()).toEqual([]);
    expect(backend.terminate).not.toHaveBeenCalled();
    await expect(manager.terminateAgentRun(run.runId)).resolves.toBe(true);
  });

  it("retries only after a rejected finish and releases once after acceptance", async () => {
    const rejected = {
      accepted: false,
      code: "TERMINATION_REJECTED",
      message: "still busy",
    } as const;
    const recording = createRecordingAgentToolMcpRunSessionDeactivator();
    const backend = createBackend({
      runId: "run-retry-finish",
      terminationResults: [rejected, { accepted: true }],
    });
    const { manager, run } = await publish({
      runId: "run-retry-finish",
      backend,
      deactivator: recording.deactivator,
    });
    const committed = (await manager.prepareAgentRunTermination(run)).commit();

    await expect(committed.finish()).resolves.toEqual(rejected);
    expect(manager.getActiveRun(run.runId)).toBe(run);
    expect(recording.getDeactivatedRunIds()).toEqual([]);
    await expect(committed.finish()).resolves.toEqual({ accepted: true });

    expect(backend.terminate).toHaveBeenCalledTimes(2);
    expect(recording.getDeactivatedRunIds()).toEqual([run.runId]);
    expect(manager.getActiveRun(run.runId)).toBeNull();
  });

  it("coalesces one committed finish attempt and caches successful finalization", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const recording = createRecordingAgentToolMcpRunSessionDeactivator();
    const backend = createBackend({ runId: "run-coalesced" });
    backend.terminate.mockImplementation(async () => {
      await gate;
      backend.setActive(false);
      return { accepted: true };
    });
    const { manager, run } = await publish({
      runId: "run-coalesced",
      backend,
      deactivator: recording.deactivator,
    });
    const firstPreparation = manager.prepareAgentRunTermination(run);
    const secondPreparation = manager.prepareAgentRunTermination(run);
    expect(secondPreparation).toBe(firstPreparation);
    const firstPrepared = await firstPreparation;
    const secondPrepared = await secondPreparation;
    expect(secondPrepared).toBe(firstPrepared);
    const committed = firstPrepared.commit();
    expect(secondPrepared.commit()).toBe(committed);

    const first = committed.finish();
    const second = committed.finish();
    expect(second).toBe(first);
    release();
    await expect(first).resolves.toEqual({ accepted: true });
    expect(committed.finish()).toBe(first);
    expect(backend.terminate).toHaveBeenCalledOnce();
    expect(recording.getDeactivatedRunIds()).toEqual([run.runId]);
  });

  it("retains accepted-but-active failure without removing the exact run", async () => {
    const recording = createRecordingAgentToolMcpRunSessionDeactivator();
    const backend = createBackend({
      runId: "run-remained-active",
      terminateMakesInactive: false,
    });
    const { manager, run } = await publish({
      runId: "run-remained-active",
      backend,
      deactivator: recording.deactivator,
    });
    const committed = (await manager.prepareAgentRunTermination(run)).commit();

    const first = committed.finish();
    await expect(first).rejects.toThrow("accepted termination but remained active");
    await expect(committed.finish()).rejects.toThrow("accepted termination but remained active");
    expect(backend.terminate).toHaveBeenCalledOnce();
    expect(manager.getActiveRun(run.runId)).toBe(run);
    expect(recording.getDeactivatedRunIds()).toEqual([]);
  });

  it("retries exact retained component cleanup after physical release without stopping twice", async () => {
    const cleanup = new Error("session cleanup failed");
    const deactivateForRun = vi.fn(() => { throw cleanup; });
    const { manager, run, backend } = await publish({
      runId: "run-cleanup-terminal",
      deactivator: { deactivateForRun },
    });
    const committed = (await manager.prepareAgentRunTermination(run)).commit();

    const first = committed.finish();
    await expect(first).rejects.toMatchObject({
      name: "AgentRunRemovalCleanupError",
      errors: [cleanup],
    });
    deactivateForRun.mockImplementation(() => 0);
    await expect(committed.finish()).resolves.toEqual({ accepted: true });
    expect(backend.terminate).toHaveBeenCalledOnce();
    expect(deactivateForRun.mock.calls.length).toBeGreaterThan(1);
    await expect(committed.finish()).resolves.toEqual({ accepted: true });
  });

  it.each(["not_found", "identity_mismatch"] as const)(
    "treats exact-current removal %s as terminal without resource cleanup",
    async (kind) => {
      const recording = createRecordingAgentToolMcpRunSessionDeactivator();
      const { manager, activationRegistry, run, backend } = await publish({
        runId: `run-${kind}`,
        deactivator: recording.deactivator,
      });
      const removal = kind === "not_found"
        ? { kind, runId: run.runId, reason: "explicit_termination" as const }
        : {
            kind,
            runId: run.runId,
            expectedRun: run,
            currentRun: { runId: run.runId } as never,
            reason: "explicit_termination" as const,
          };
      vi.spyOn(activationRegistry, "removeIfCurrent").mockReturnValue(removal);
      const committed = (await manager.prepareAgentRunTermination(run)).commit();

      const first = committed.finish();
      await expect(first).rejects.toThrow("is no longer the current published run");
      await expect(committed.finish()).rejects.toThrow("is no longer the current published run");
      expect(backend.terminate).toHaveBeenCalledOnce();
      expect(recording.getDeactivatedRunIds()).toEqual([]);
    },
  );

  it("rejects a missing or different exact instance before lower-level preparation", async () => {
    const { manager, run } = await publish({ runId: "run-exact-instance" });
    const prepareTermination = vi.fn();
    const impostor = { runId: run.runId, prepareTermination };

    await expect(manager.prepareAgentRunTermination(impostor as never))
      .rejects.toThrow("is not the current published run");
    expect(prepareTermination).not.toHaveBeenCalled();

    await manager.terminateAgentRun(run.runId);
    await expect((await manager.prepareAgentRunTermination(run)).commit().finish()).resolves.toEqual({ accepted: true });
  });

  describe("releaseRetiredRun", () => {
    const publishThenGoOffline = async (input: { runId: string; backend: ReturnType<typeof createBackend> }) => {
      const restored = createBackend({ runId: input.runId });
      const restoreBackend = vi.fn(async () => restored);
      const fixture = createManagerFixture({
        codexBackendFactory: { createBackend: vi.fn(async () => input.backend), restoreBackend },
      });
      const run = (await fixture.manager.beginActivation({ kind: "new", runId: input.runId, config: createConfig() })
        .prepare()).commitPublication();
      input.backend.setActive(false);
      expect(fixture.manager.getActiveRun(input.runId)).toBeNull();
      const restore = () => fixture.manager.beginActivation({ kind: "restore", context: new AgentRunContext({
        runId: input.runId, config: createConfig(), runtimeContext: null,
      }) }).prepare();
      return { ...fixture, run, restore, restoreBackend };
    };

    it("does nothing for an unknown id or a live published run", async () => {
      const { manager, run, backend } = await publish({ runId: "run-live-release" });

      await expect(manager.releaseRetiredRun("unknown-run")).resolves.toBeUndefined();
      await expect(manager.releaseRetiredRun(run.runId)).resolves.toBeUndefined();

      expect(backend.terminate).not.toHaveBeenCalled();
      expect(manager.getActiveRun(run.runId)).toBe(run);
    });

    it("exact-releases a run that went offline so its replacement can be claimed (AC-003)", async () => {
      const backend = createBackend({ runId: "run-offline" });
      const { manager, activationRegistry, run, restore } = await publishThenGoOffline({ runId: "run-offline", backend });
      await expect(Promise.resolve().then(restore)).rejects.toMatchObject({
        code: "AGENT_RUN_PREVIOUS_RUNTIME_RELEASE_PENDING",
      });

      await expect(manager.releaseRetiredRun(` ${run.runId} `)).resolves.toBeUndefined();

      expect(backend.terminate).toHaveBeenCalledOnce();
      expect(activationRegistry.getRetiredRun(run.runId)).toBeNull();
      const replacement = (await restore()).commitPublication();
      expect(replacement).not.toBe(run);
      expect(manager.getActiveRun(run.runId)).toBe(replacement);
      await expect(manager.releaseRetiredRun(run.runId)).resolves.toBeUndefined();
      expect(manager.getActiveRun(run.runId)).toBe(replacement);
    });

    it.each([
      ["throws", (backend: ReturnType<typeof createBackend>) =>
        backend.terminate.mockRejectedValueOnce(new Error("provider stop unconfirmed"))],
      ["is not accepted", (backend: ReturnType<typeof createBackend>) =>
        backend.terminate.mockResolvedValueOnce({ accepted: false, code: "BUSY", message: "still stopping" })],
    ] as const)("keeps the release owed and retryable when the previous runtime's stop %s (AC-008)", async (_label, failOnce) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const backend = createBackend({ runId: "run-release-retry" });
      const { manager, activationRegistry, run, restore } = await publishThenGoOffline({ runId: "run-release-retry", backend });
      failOnce(backend);

      const failure = await manager.releaseRetiredRun(run.runId).catch((error: unknown) => error);
      expect(failure).toBeInstanceOf(PreviousRuntimeReleasePendingError);
      expect(isAgentRunActivationQuarantineError(failure)).toBe(false);
      expect((failure as Error).message).toMatch(/send it again/);
      expect(activationRegistry.getRetiredRun(run.runId)).toBe(run);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("AGENT_RUN_PREVIOUS_RUNTIME_RELEASE_PENDING"));

      await expect(manager.releaseRetiredRun(run.runId)).resolves.toBeUndefined();
      expect(backend.terminate).toHaveBeenCalledTimes(2);
      expect(activationRegistry.getRetiredRun(run.runId)).toBeNull();
      expect((await restore()).commitPublication().runId).toBe(run.runId);
    });

    it("joins an in-flight release instead of stopping the previous runtime twice (AC-005)", async () => {
      let finishStop!: () => void;
      const stopped = new Promise<void>((resolve) => { finishStop = resolve; });
      const backend = createBackend({ runId: "run-release-join" });
      backend.terminate.mockImplementation(async () => { await stopped; return { accepted: true }; });
      const { manager, activationRegistry, run } = await publishThenGoOffline({ runId: "run-release-join", backend });

      const first = manager.releaseRetiredRun(run.runId);
      const second = manager.releaseRetiredRun(run.runId);
      await Promise.resolve();
      expect(activationRegistry.getRetiredRun(run.runId)).toBe(run);
      finishStop();

      await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
      expect(backend.terminate).toHaveBeenCalledOnce();
      expect(activationRegistry.getRetiredRun(run.runId)).toBeNull();
    });

    it("leaves a run being stopped to its stop: a read takes nothing, and a send waits for that same stop (autobyteus-784)", async () => {
      let finishStop!: () => void;
      const stopped = new Promise<void>((resolve) => { finishStop = resolve; });
      const backend = createBackend({ runId: "run-stopping-read" });
      backend.terminate.mockImplementation(async () => { backend.setActive(false); await stopped; return { accepted: true }; });
      const { manager, activationRegistry, run } = await publish({ runId: "run-stopping-read", backend });
      const termination = manager.terminateAgentRun(run.runId);
      await vi.waitFor(() => expect(backend.terminate).toHaveBeenCalledOnce());

      expect(manager.getActiveRun(run.runId)).toBeNull();
      expect(activationRegistry.peekPublishedRun(run.runId)).toBe(run);
      let released = false;
      const send = manager.releaseRetiredRun(run.runId).then(() => { released = true; });
      await new Promise((resolve) => setImmediate(resolve));
      expect(released).toBe(false);
      finishStop();

      await expect(termination).resolves.toBe(true);
      await send;
      expect(backend.terminate).toHaveBeenCalledOnce();
      expect(activationRegistry.peekPublishedRun(run.runId)).toBeNull();
      expect(activationRegistry.getRetiredRun(run.runId)).toBeNull();
    });
  });

  it("fences (interrupts) the run before preparing termination", async () => {
    const { manager, run, backend } = await publish({ runId: "run-fence-first" });
    const fence = vi.spyOn(run, "fenceInputAndInterruptForRootShutdown");
    const prepare = vi.spyOn(manager, "prepareAgentRunTermination");

    await expect(manager.terminateAgentRun(run.runId)).resolves.toBe(true);

    expect(fence).toHaveBeenCalledOnce();
    expect(fence.mock.invocationCallOrder[0]).toBeLessThan(prepare.mock.invocationCallOrder[0]!);
    expect(backend.terminate).toHaveBeenCalledOnce();
  });

  it("an accepted termination resolves only with the run gone from hasActiveRun; one still active rejects and stays (autobyteus-752 SR-006)", async () => {
    // ComputerManager's record-write check (isRunActive = hasActiveRun) rests on this for every runtime kind.
    const { manager, run, backend } = await publish({ runId: "run-ends" });
    let activeDuringTerminate: boolean | null = null;
    const terminate = backend.terminate.getMockImplementation()!;
    backend.terminate.mockImplementationOnce(async () => {
      activeDuringTerminate = manager.hasActiveRun(run.runId);
      return terminate();
    });
    expect(manager.hasActiveRun(run.runId)).toBe(true);

    await expect(manager.terminateAgentRun(run.runId)).resolves.toBe(true);

    expect(activeDuringTerminate).toBe(true);
    expect(manager.hasActiveRun(run.runId)).toBe(false);

    const stuck = await publish({ runId: "run-stays", backend: createBackend({ runId: "run-stays", terminateMakesInactive: false }) });
    const fenced = vi.fn();
    await expect(stuck.manager.terminateAgentRun(stuck.run.runId, fenced)).rejects.toThrow("accepted termination but remained active");
    expect(fenced).toHaveBeenCalledOnce();
    expect(stuck.manager.hasActiveRun(stuck.run.runId)).toBe(true);
  });

  it("interrupts a busy turn and finishes once the turn ends, instead of waiting for it", async () => {
    const backend = createBackend({ runId: "run-busy" });
    let currentTurn: { kind: "NONE" } | { kind: "IDENTIFIED"; turnId: string } = { kind: "IDENTIFIED", turnId: "turn-busy" };
    let publishSource: ((events: AgentRunEvent[]) => Promise<void> | void) | null = null;
    const busyBackend = Object.assign(backend, {
      getLifecycleSnapshot: () => ({ availability: "active" as const, phase: "running" as const, currentTurn }),
      subscribeToSourceEventBatches: (listener: typeof publishSource) => { publishSource = listener; return () => undefined; },
    });
    const { manager, run } = await publish({ runId: "run-busy", backend: busyBackend });

    let settled = false;
    const terminating = manager.terminateAgentRun(run.runId).then((result) => { settled = true; return result; });
    await vi.waitFor(() => expect(backend.interrupt).toHaveBeenCalledWith("turn-busy"));
    expect(settled).toBe(false);
    expect(backend.terminate).not.toHaveBeenCalled();

    currentTurn = { kind: "NONE" };
    await publishSource!([{ eventType: AgentRunEventType.TURN_INTERRUPTED, runId: run.runId,
      payload: { turn_id: "turn-busy" }, statusHint: null }]);
    await expect(terminating).resolves.toBe(true);
    expect(backend.terminate).toHaveBeenCalledOnce();
  });

  it("returns false without preparing when the fence is not accepted, leaving the run active", async () => {
    const { manager, run, backend } = await publish({ runId: "run-fence-rejected" });
    vi.spyOn(run, "fenceInputAndInterruptForRootShutdown")
      .mockResolvedValue({ accepted: false, code: "INTERRUPT_REJECTED", message: "busy" });
    const prepare = vi.spyOn(manager, "prepareAgentRunTermination");

    const fenced = vi.fn();
    await expect(manager.terminateAgentRun(run.runId, fenced)).resolves.toBe(false);
    expect(fenced).not.toHaveBeenCalled();

    expect(prepare).not.toHaveBeenCalled();
    expect(backend.terminate).not.toHaveBeenCalled();
    expect(manager.getActiveRun(run.runId)).toBe(run);
  });

  it("fences every run concurrently before finishing any, then finishes them in order", async () => {
    const backends = [createBackend({ runId: "run-all-a" }), createBackend({ runId: "run-all-b" })];
    const createBackendFn = vi.fn().mockResolvedValueOnce(backends[0]).mockResolvedValueOnce(backends[1]);
    const { manager } = createManagerFixture({ codexBackendFactory: { createBackend: createBackendFn, restoreBackend: vi.fn() } });
    const runs = [];
    for (const runId of ["run-all-a", "run-all-b"]) {
      runs.push((await manager.beginActivation({ kind: "new", runId, config: createConfig() }).prepare()).commitPublication());
    }
    const releases: Array<() => void> = [];
    const fences = runs.map((run) => vi.spyOn(run, "fenceInputAndInterruptForRootShutdown").mockImplementation(
      () => new Promise((resolve) => { releases.push(() => resolve({ accepted: true })); })));
    const prepare = vi.spyOn(manager, "prepareAgentRunTermination");

    const stopping = manager.stopAllAgentRuns();
    await vi.waitFor(() => expect(releases).toHaveLength(2));
    expect(fences[0]).toHaveBeenCalledOnce();
    expect(fences[1]).toHaveBeenCalledOnce();
    expect(prepare).not.toHaveBeenCalled();
    for (const release of releases) release();
    await expect(stopping).resolves.toBeUndefined();

    expect(prepare.mock.calls.map(([run]) => run)).toEqual(runs);
    expect(backends[0]!.terminate).toHaveBeenCalledOnce();
    expect(backends[1]!.terminate).toHaveBeenCalledOnce();
    expect(manager.listActiveRuns()).toEqual([]);
  });

  it("stops the other runs and reports a run whose stop fence fails or is not accepted", async () => {
    const backends = ["run-x", "run-y", "run-z"].map((runId) => createBackend({ runId }));
    const createBackendFn = vi.fn();
    for (const backend of backends) createBackendFn.mockResolvedValueOnce(backend);
    const { manager } = createManagerFixture({ codexBackendFactory: { createBackend: createBackendFn, restoreBackend: vi.fn() } });
    const runs = [];
    for (const backend of backends) {
      runs.push((await manager.beginActivation({ kind: "new", runId: backend.runId, config: createConfig() }).prepare()).commitPublication());
    }
    vi.spyOn(runs[0]!, "fenceInputAndInterruptForRootShutdown").mockRejectedValue(new Error("fence broke"));
    vi.spyOn(runs[1]!, "fenceInputAndInterruptForRootShutdown").mockResolvedValue({ accepted: false, message: "busy" });

    const failure = await manager.stopAllAgentRuns().catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(AggregateError);
    expect((failure as AggregateError).errors.map(String)).toEqual([
      "Error: fence broke",
      "Error: Agent run 'run-y' did not accept the stop fence: busy",
    ]);
    expect(backends[0]!.terminate).not.toHaveBeenCalled();
    expect(backends[1]!.terminate).not.toHaveBeenCalled();
    expect(backends[2]!.terminate).toHaveBeenCalledOnce();
  });

  it("autobyteus-498: a stop after an account change interrupts the turn, then ends the run, without a record of a Terminate", async () => {
    const recordTerminated = vi.spyOn(AgentRunHistoryCatalogService.prototype, "recordRunTerminated");
    const { manager, run, backend } = await publish({ runId: "run-account" });
    const fence = vi.spyOn(run, "fenceInputAndInterruptForRootShutdown");
    await expect(manager.stopForAccountChange(run)).resolves.toBe(true);
    expect(fence.mock.invocationCallOrder[0]).toBeLessThan(backend.terminate.mock.invocationCallOrder[0]!);
    expect(manager.getActiveRun(run.runId)).toBeNull();
    expect(recordTerminated).not.toHaveBeenCalled();
  });

  it.each(["never answers", "refuses", "fails"])("autobyteus-498: a program that %s its interrupt doesn't hold the stop: the run is released after a bounded time", async (answer) => {
    const { manager, run, backend } = await publish({ runId: "run-silent" });
    vi.spyOn(run, "fenceInputAndInterruptForRootShutdown").mockImplementation(() => answer === "never answers" ? new Promise(() => {})
      : answer === "refuses" ? Promise.resolve({ accepted: false, code: "INTERRUPT_REJECTED", message: "busy" }) : Promise.reject(new Error("broken")));
    const release = vi.spyOn(manager, "releaseExactRun").mockImplementation(async () => { await backend.terminate(); return { accepted: true }; });
    vi.useFakeTimers();
    try {
      const stopping = manager.stopForAccountChange(run);
      await vi.advanceTimersByTimeAsync(0);
      if (answer === "never answers") {
        await vi.advanceTimersByTimeAsync(9_999);
        expect(release).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
      }
      await expect(stopping).resolves.toBe(true);
      expect(release).toHaveBeenCalledExactlyOnceWith(run);
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it("records no terminated history when stopping all runs (shutdown is not Terminate)", async () => {
    const recordTerminated = vi.spyOn(AgentRunHistoryCatalogService.prototype, "recordRunTerminated");
    const { manager, run } = await publish({ runId: "run-stop-all-history" });

    await expect(manager.stopAllAgentRuns()).resolves.toBeUndefined();

    expect(manager.getActiveRun(run.runId)).toBeNull();
    expect(recordTerminated).not.toHaveBeenCalled();
  });

  it("routes stop-all active runs through the managed prepared boundary", async () => {
    const { manager, run } = await publish({ runId: "run-stop-all" });
    const prepareTermination = vi.spyOn(manager, "prepareAgentRunTermination");

    await expect(manager.stopAllAgentRuns()).resolves.toBeUndefined();

    expect(prepareTermination).toHaveBeenCalledWith(run);
    expect(manager.listActiveRuns()).toEqual([]);
  });
});
