import { RuntimeAccountRunMover } from "../../../../src/agent-execution/services/runtime-account-run-mover.js";
import { keepAccount } from "../../../helpers/runtime-account-fixtures.js";
import type { StoredModelOfferCheck } from "../../../../src/llm-management/services/run-model-selection-service.js";
import type { StoredModelStartChecks } from "../../../../src/llm-management/services/run-model-selection-refusal.js";
import { testActivationManager, testBackendFactory } from "../../../fixtures/agent-run-preparation-fixtures.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunManager } from "../../../../src/agent-execution/services/agent-run-manager.js";
import { AgentRunResourceManager } from "../../../../src/agent-execution/services/agent-run-resource-manager.js";
import { AgentRunActivationRegistry } from "../../../../src/agent-execution/runtime/agent-run-activation-registry.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { StandaloneAgentRunLifecycleService } from "../../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { AgentRunService } from "../../../../src/agent-execution/services/agent-run-service.js";
import { AgentRunCommandCoordinator } from "../../../../src/agent-execution/services/agent-run-command-coordinator.js";
import { AgentRunCommandRegistry } from "../../../../src/agent-execution/services/agent-run-command-registry.js";
import { AgentRunCommandStatusOverlayStore } from "../../../../src/agent-execution/services/agent-run-command-status-overlay-store.js";
import { configureTokenUsageCapability } from "../../../../src/token-usage/providers/token-usage-capability.js";
import type { StandaloneRunCommandPort } from "../../../../src/agent-execution/services/standalone-run-ports.js";
import { PreviousRuntimeReleasePendingError } from "../../../../src/agent-execution/errors.js";
import type { RuntimeSwitching } from "../../../../src/agent-execution/domain/runtime-switch-memory-port.js";
import { EXISTING_AGENT_DEFINITIONS, NO_ELIGIBLE_STANDALONE_RUNS, OFFERED_STORED_MODEL_CHECKS, OFFERED_STORED_MODEL_OFFER, OFFERED_STORED_MODELS } from "../../../helpers/explicit-host-collaborators.js";
import { factoriesOf, testExecutionProfile } from "../../../fixtures/agent-run-execution-profile-fixtures.js";
import { NO_ROUTED_RUNS } from "../../../helpers/run-routing-fakes.js";

vi.mock("../../../../src/run-history/services/root-run-package-readiness-index.js", () => ({
  RootRunPackageReadinessIndex: class { assertAdmitted = async () => undefined; },
}));
const RUN_ID = "standalone-run-1";
/** The member context a run's root builds for its (collaboration-eligible) host. */
const HOST_CONTEXT = { identity: { agentRunId: RUN_ID }, teamScoped: false } as never;
const HOST = { memberExecutionContext: HOST_CONTEXT };
const CLAUDE_SESSION_ID = "22222222-2222-4222-8222-222222222222";

const metadata = (overrides: Partial<AgentRunMetadata> = {}): AgentRunMetadata => ({
  runId: RUN_ID,
  agentDefinitionId: "agent-1",
  workspaceRootPath: "/tmp/standalone-workspace",
  memoryDir: "/tmp/standalone-memory",
  llmModelIdentifier: "haiku",
  llmConfig: null,
  autoExecuteTools: false,
  runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
  platformAgentRunId: null,
  preparedAt: "2026-08-17T20:00:00.000Z",
  preparedExpiresAt: null,
  startedAt: null,
  applicationExecutionContext: null,
  ...overrides,
});

/** An application-owned run: it is not collaboration-eligible, so it runs without a member context. */
const APPLICATION_OWNED = {
  applicationExecutionContext: { applicationId: "app", bindingId: "binding", producer: { agentRunId: "producer-run", displayName: "Producer" } } as never,
} satisfies Partial<AgentRunMetadata>;

const candidate = (input: {
  runtimeKind?: RuntimeKind;
  platformAgentRunId?: string | null;
  run?: unknown;
  abortResult?: { kind: "aborted" } | { kind: "quarantined"; error: Error };
  order?: string[];
} = {}) => {
  const run = input.run ?? { runId: RUN_ID };
  return {
    runId: RUN_ID,
    runtimeKind: input.runtimeKind ?? RuntimeKind.CLAUDE_AGENT_SDK,
    platformAgentRunId: Object.prototype.hasOwnProperty.call(input, "platformAgentRunId")
      ? input.platformAgentRunId ?? null
      : CLAUDE_SESSION_ID,
    commitPublication: vi.fn(() => {
      input.order?.push("publish");
      return run;
    }),
    abort: vi.fn(async () => input.abortResult ?? { kind: "aborted" as const }),
  };
};

/** What `recordRunStarted` is called with: the target metadata and the explicit flag; it returns the metadata it wrote. */
type StartedInput = AgentRunMetadata & { clearPendingRuntimeSwitch?: boolean };
const startedMetadata = (input: StartedInput): AgentRunMetadata => {
  const { clearPendingRuntimeSwitch: _flag, ...written } = input;
  return written;
};

const harness = (input: {
  accountMover?: typeof keepAccount;
  metadataStates: unknown[];
  preparedCandidate?: ReturnType<typeof candidate>;
  restoredCandidate?: ReturnType<typeof candidate>;
  recordRunStarted?: ReturnType<typeof vi.fn>;
  getCatalogRow?: ReturnType<typeof vi.fn>;
  standingOf?: ReturnType<typeof vi.fn>;
  commitRunRuntimeSwitch?: ReturnType<typeof vi.fn>;
  validateModelConfig?: ReturnType<typeof vi.fn>;
  switching?: RuntimeSwitching | null;
  storedModels?: StoredModelOfferCheck;
  agentDefinitions?: StoredModelStartChecks["agentDefinitions"];
}) => {
  const states = [...input.metadataStates];
  const metadataService = {
    readMetadataState: vi.fn(async () => states.length > 1 ? states.shift() : states[0]),
  };
  const preparations = {
    getActiveRun: vi.fn((): unknown => null),
    newPreparation: vi.fn(async () => input.preparedCandidate),
    platformPreparation: vi.fn(async () => input.restoredCandidate),
    restorePreparation: vi.fn(async () => input.restoredCandidate),
  };
  const agentRunManager = { ...testActivationManager(preparations), ...preparations };
  const historyCatalogService = {
    recordRunStarted: input.recordRunStarted ?? vi.fn(async (input: StartedInput) => startedMetadata(input)),
    recordRunSummary: vi.fn(async () => undefined),
    getCatalogRow: input.getCatalogRow ?? vi.fn(async () => ({ archivedAt: null })), // a person's Settings save of a stopped run
    standingOf: input.standingOf ?? vi.fn(async () => "present"), // the automatic switch
    commitRunRuntimeSwitch: input.commitRunRuntimeSwitch ?? vi.fn(),
  };
  const workspaceManager = {
    ensureWorkspaceByRootPath: vi.fn(async () => ({ workspaceId: "workspace-1" })),
  };
  const service = new StandaloneAgentRunLifecycleService("/unused", { accountMover: input.accountMover ?? keepAccount, placeOf: () => null,
    storedModelChecks: { agentDefinitions: input.agentDefinitions ?? EXISTING_AGENT_DEFINITIONS,
      storedModels: input.storedModels ?? OFFERED_STORED_MODELS },
    metadataService: metadataService as never,
    agentRunManager: agentRunManager as never,
    historyCatalogService: historyCatalogService as never,
    workspaceManager: workspaceManager as never,
    switching: input.switching ?? null,
    modelSelectionValidator: {
      validateMany: vi.fn(),
      validate: input.validateModelConfig ?? vi.fn(async ({ selection }: { selection: unknown }) => ({
        kind: "valid" as const,
        selection, continuation: "same_session",
      })),
    } as never,
  });
  return { service, metadataService, agentRunManager, historyCatalogService, workspaceManager };
};

const commandReadyRun = () => ({
  runId: RUN_ID,
  runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
  isActive: () => true,
  subscribeToEvents: vi.fn(() => () => undefined),
  postUserMessage: vi.fn(async (_message, options) => {
    options.lifecycleObserver({ kind: "admitted" });
    options.lifecycleObserver({
      kind: "forwarded",
      dispatchKind: "start_turn",
      turnId: "external-turn-1",
    });
    return { accepted: true, turnId: "external-turn-1" };
  }),
});

/** The eligible run's root, reduced to its host-command order: ready, bind, post. */
const rootCommandPort = (current: ReturnType<typeof harness>): StandaloneRunCommandPort => ({
  inputRefusal: async () => null,
  postUserMessage: async (input) => {
    const { run } = await current.service.activateRunAgent(input.runId, HOST);
    input.onActiveRunReady?.(run);
    return { kind: "posted", run, post: await run.postUserMessage(input.message, input.postOptions) };
  },
});

const runServiceFor = (current: ReturnType<typeof harness>) =>
  new AgentRunService("/unused", { ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
    agentRunManager: current.agentRunManager as never,
    metadataService: current.metadataService as never,
    historyCatalogService: current.historyCatalogService as never,
    workspaceManager: current.workspaceManager as never,
    provisioningService: {} as never,
    lifecycleService: current.service,
  });

const exactCommandCoordinator = (
  current: ReturnType<typeof harness>,
  standaloneRuns: StandaloneRunCommandPort = rootCommandPort(current),
): AgentRunCommandCoordinator => {
  return new AgentRunCommandCoordinator({
    agentRunService: runServiceFor(current),
    registry: new AgentRunCommandRegistry(),
    overlayStore: new AgentRunCommandStatusOverlayStore(),
    projectionService: {
      getRunStatusProjection: vi.fn(async () => ({
        statusPayload: { status: "running", agent_id: RUN_ID },
      })),
    } as never,
    broadcaster: { publishToRun: vi.fn(() => 1) } as never,
    standaloneRuns,
  });
};

describe("StandaloneAgentRunLifecycleService", () => {
  it.each(["omitted", null, undefined] as const)(
    "rejects a %s root-selected model validator",
    (value) => {
      const deps: Record<string, unknown> = {
        agentRunManager: {},
        accountMover: keepAccount, placeOf: () => null,
        metadataService: {},
        historyCatalogService: {},
        workspaceManager: {},
        tokenUsageReadiness: {},
        modelSelectionValidator: { validate: vi.fn(), validateMany: vi.fn() },
        storedModelChecks: OFFERED_STORED_MODEL_CHECKS,
      };
      if (value === "omitted") delete deps.modelSelectionValidator;
      else deps.modelSelectionValidator = value;
      expect(() => Reflect.construct(
        StandaloneAgentRunLifecycleService,
        ["/unused", deps],
      )).toThrow("modelSelectionValidator is required.");
    },
  );

  it("rejects a pre-existing run before any provider candidate is constructed while history is degraded", async () => {
    configureTokenUsageCapability({ kind: "HISTORY_MIGRATION_PENDING" });
    try {
      const started = metadata({ platformAgentRunId: CLAUDE_SESSION_ID, startedAt: "2026-08-17T20:05:00.000Z" });
      const current = harness({ metadataStates: [{ kind: "present", metadata: started }] });
      await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toMatchObject({
        code: "TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED",
      });
      expect(current.agentRunManager.platformPreparation).not.toHaveBeenCalled();
      expect(current.workspaceManager.ensureWorkspaceByRootPath).not.toHaveBeenCalled();
    } finally {
      configureTokenUsageCapability({ kind: "READY" });
    }
  });

  it("shares one prepared activation and durably records the provider UUID before publication", async () => {
    const order: string[] = [];
    const prepared = metadata();
    const run = { runId: RUN_ID };
    const preparedCandidate = candidate({ run, order });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const recordRunStarted = vi.fn(async (target: StartedInput) => {
      order.push("persist-start");
      await gate;
      order.push("persist-finish");
      return startedMetadata(target);
    });
    const current = harness({
      metadataStates: [{ kind: "present", metadata: prepared }],
      preparedCandidate,
      recordRunStarted,
    });
    preparedCandidate.commitPublication.mockImplementation(() => {
      order.push("publish");
      current.agentRunManager.getActiveRun.mockReturnValue(run);
      return run;
    });

    const first = current.service.activateRunAgent(RUN_ID, HOST).then((result) => result.run);
    const second = current.service.activateRunAgent(RUN_ID, HOST).then((result) => result.run);
    await vi.waitFor(() => expect(recordRunStarted).toHaveBeenCalledOnce());
    expect(preparedCandidate.commitPublication).not.toHaveBeenCalled();
    release();

    await expect(Promise.all([first, second])).resolves.toEqual([run, run]);
    expect(current.metadataService.readMetadataState).toHaveBeenCalledTimes(2);
    expect(current.agentRunManager.newPreparation).toHaveBeenCalledOnce();
    expect(current.agentRunManager.newPreparation).toHaveBeenCalledWith({
      runId: RUN_ID,
      config: expect.objectContaining({ workspaceId: "workspace-1" }),
    });
    expect(recordRunStarted).toHaveBeenCalledWith(expect.objectContaining({
      runId: RUN_ID,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      platformAgentRunId: CLAUDE_SESSION_ID,
      startedAt: expect.any(String),
    }));
    expect(order).toEqual(["persist-start", "persist-finish", "publish"]);
  });

  it("attaches the root-built agent member context at config build and requires it for an eligible run (AR-003)", async () => {
    const order: string[] = [];
    const run = { runId: RUN_ID };
    const preparedCandidate = candidate({ run, order });
    const current = harness({ metadataStates: [{ kind: "present", metadata: metadata() }], preparedCandidate });

    await expect(current.service.activateRunAgent(RUN_ID, { memberExecutionContext: null }))
      .rejects.toThrow("is activated only by its standalone run root");
    expect(current.agentRunManager.newPreparation).not.toHaveBeenCalled();

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).resolves.toMatchObject({ run });
    expect(current.agentRunManager.newPreparation).toHaveBeenCalledWith({
      runId: RUN_ID,
      config: expect.objectContaining({ memberExecutionContext: HOST_CONTEXT }),
    });
    expect(order).toEqual(["publish"]);
  });

  it("activates application-owned runs without a member context and refuses one", async () => {
    const run = { runId: RUN_ID };
    const applicationOwned = metadata(APPLICATION_OWNED);
    const current = harness({ metadataStates: [{ kind: "present", metadata: applicationOwned }], preparedCandidate: candidate({ run }) });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("is not collaboration-eligible");
    await expect(current.service.activateRunAgent(RUN_ID, { memberExecutionContext: null })).resolves.toMatchObject({ run });
    expect(current.agentRunManager.newPreparation).toHaveBeenCalledWith({
      runId: RUN_ID,
      config: expect.objectContaining({ memberExecutionContext: null }),
    });
  });

  it("stops a live host and records it terminated; a host that is not running is left as is", async () => {
    const current = harness({ metadataStates: [{ kind: "present", metadata: metadata() }] });
    Object.assign(current.agentRunManager, { terminateAgentRun: vi.fn(async () => true) });
    Object.assign(current.historyCatalogService, { recordRunTerminated: vi.fn(async () => undefined) });
    await expect(current.service.terminateRunAgent(RUN_ID)).resolves.toEqual({ outcome: "not_active", runtimeKind: null });
    current.agentRunManager.getActiveRun.mockReturnValue({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK } as never);
    await expect(current.service.terminateRunAgent(RUN_ID)).resolves.toEqual({ outcome: "terminated", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK });
    expect((current.historyCatalogService as unknown as { recordRunTerminated: ReturnType<typeof vi.fn> }).recordRunTerminated).toHaveBeenCalledOnce();
  });

  it("restores a started external run from only its exact durable provider identity", async () => {
    const started = metadata({ platformAgentRunId: CLAUDE_SESSION_ID, startedAt: "2026-08-17T20:05:00.000Z" });
    const restoredCandidate = candidate();
    const current = harness({
      metadataStates: [{ kind: "present", metadata: started }],
      restoredCandidate,
    });

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).resolves.toMatchObject({
      run: { runId: RUN_ID },
      metadata: { platformAgentRunId: CLAUDE_SESSION_ID },
    });
    expect(current.agentRunManager.platformPreparation).toHaveBeenCalledWith({
      runId: RUN_ID,
      config: expect.objectContaining({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK }),
      platformAgentRunId: CLAUDE_SESSION_ID,
    });
    expect(current.agentRunManager.newPreparation).not.toHaveBeenCalled();
    expect(restoredCandidate.commitPublication).toHaveBeenCalledOnce();
  });

  it("G-5 (b): a started run whose saved model its runtime no longer offers is refused at restore; nothing starts", async () => {
    const started = metadata({ platformAgentRunId: CLAUDE_SESSION_ID, startedAt: "2026-08-17T20:05:00.000Z" });
    const storedModelOffer = vi.fn(async () => "not_offered" as const);
    const current = harness({ metadataStates: [{ kind: "present", metadata: started }], restoredCandidate: candidate(), storedModels: { storedModelOffer } });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toMatchObject({ code: "RUN_MODEL_NOT_OFFERED",
      message: expect.stringContaining("can't start: its saved model") });
    expect(storedModelOffer).toHaveBeenCalledWith(expect.objectContaining({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK }));
    const manager = current.agentRunManager as unknown as Record<"platformPreparation" | "restorePreparation", ReturnType<typeof vi.fn>>;
    expect(manager.platformPreparation).not.toHaveBeenCalled();
    expect(manager.restorePreparation).not.toHaveBeenCalled();
  });

  it("G-5 R2 (SR-015, F-1 / E-002): the run of a retired agent answers as at base, its own not-found, not the model refusal", async () => {
    const started = metadata({ platformAgentRunId: CLAUDE_SESSION_ID, startedAt: "2026-08-17T20:05:00.000Z" });
    const storedModelOffer = vi.fn(async () => "not_offered" as const);
    const getAgentDefinitionById = vi.fn(async () => null);
    const current = harness({ metadataStates: [{ kind: "present", metadata: started }], restoredCandidate: candidate(),
      storedModels: { storedModelOffer }, agentDefinitions: { getAgentDefinitionById } });
    const manager = current.agentRunManager as unknown as Record<"platformPreparation" | "restorePreparation", ReturnType<typeof vi.fn>>;
    const notFound = new Error(`Agent definition '${started.agentDefinitionId}' not found.`);
    manager.platformPreparation.mockRejectedValue(notFound);
    manager.restorePreparation.mockRejectedValue(notFound);
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("not found");
    expect(getAgentDefinitionById).toHaveBeenCalledWith(started.agentDefinitionId);
    expect(storedModelOffer).not.toHaveBeenCalled();
  });

  it.each(["offered", "list_unreadable"] as const)("G-5 (c, d): a stored model that is %s restores as before", async (answer) => {
    const started = metadata({ platformAgentRunId: CLAUDE_SESSION_ID, startedAt: "2026-08-17T20:05:00.000Z" });
    const current = harness({ metadataStates: [{ kind: "present", metadata: started }], restoredCandidate: candidate(),
      storedModels: { storedModelOffer: async () => answer } });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).resolves.toMatchObject({ run: { runId: RUN_ID } });
  });

  it.each([null, RUN_ID])("fails closed for an invalid external provider identity %s", async (platformAgentRunId) => {
    const started = metadata({ platformAgentRunId, startedAt: "2026-08-17T20:05:00.000Z" });
    const current = harness({ metadataStates: [{ kind: "present", metadata: started }] });

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toMatchObject({
      code: "PLATFORM_AGENT_RUN_BINDING_INVALID",
    });
    expect(current.agentRunManager.platformPreparation).not.toHaveBeenCalled();
    expect(current.agentRunManager.newPreparation).not.toHaveBeenCalled();
  });

  it("restores native local state through the generic path and clears a legacy self binding", async () => {
    const started = metadata({
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      llmModelIdentifier: "deepseek-v4-flash",
      platformAgentRunId: RUN_ID,
      startedAt: "2026-08-17T20:05:00.000Z",
    });
    const restoredCandidate = candidate({
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      platformAgentRunId: null,
    });
    const current = harness({
      metadataStates: [{ kind: "present", metadata: started }],
      restoredCandidate,
    });

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).resolves.toMatchObject({
      metadata: { runtimeKind: RuntimeKind.AUTOBYTEUS, platformAgentRunId: null },
    });
    expect(current.agentRunManager.restorePreparation).toHaveBeenCalledWith(
      expect.objectContaining({ runId: RUN_ID }),
    );
    expect(current.agentRunManager.platformPreparation).not.toHaveBeenCalled();
    expect(current.historyCatalogService.recordRunStarted).toHaveBeenCalledWith(
      expect.objectContaining({ platformAgentRunId: null }),
    );
  });

  it("aborts a prepared candidate and permits retry only when unchanged prepared metadata is confirmed", async () => {
    const prepared = metadata();
    const firstCandidate = candidate();
    const secondCandidate = candidate();
    const recordRunStarted = vi.fn()
      .mockResolvedValueOnce(null)
      .mockImplementationOnce(async (target: StartedInput) => startedMetadata(target));
    const current = harness({
      metadataStates: [
        { kind: "present", metadata: prepared },
        { kind: "present", metadata: prepared },
      ],
      preparedCandidate: firstCandidate,
      recordRunStarted,
    });
    current.agentRunManager.newPreparation
      .mockResolvedValueOnce(firstCandidate)
      .mockResolvedValueOnce(secondCandidate);

    await expect(current.service.activateRunAgent(RUN_ID, HOST).then((result) => result.run))
      .rejects.toThrow("activation metadata did not commit");
    expect(firstCandidate.abort).toHaveBeenCalledOnce();

    await expect(current.service.activateRunAgent(RUN_ID, HOST).then((result) => result.run)).resolves.toMatchObject({ runId: RUN_ID });
    expect(current.agentRunManager.newPreparation).toHaveBeenCalledTimes(2);
    expect(secondCandidate.commitPublication).toHaveBeenCalledOnce();
  });

  it("quarantines an indeterminate started commit and never creates a replacement in-process", async () => {
    const started = metadata({ platformAgentRunId: CLAUDE_SESSION_ID, startedAt: "2026-08-17T20:05:00.000Z" });
    const restoredCandidate = candidate();
    const current = harness({
      metadataStates: [
        { kind: "present", metadata: started },
        { kind: "unreadable", error: new Error("partial metadata") },
      ],
      restoredCandidate,
      recordRunStarted: vi.fn(async () => null),
    });

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toMatchObject({
      code: "STANDALONE_AGENT_RUN_ACTIVATION_COMMIT_INDETERMINATE",
    });
    expect(restoredCandidate.abort).toHaveBeenCalledOnce();
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toMatchObject({
      code: "STANDALONE_AGENT_RUN_ACTIVATION_COMMIT_INDETERMINATE",
    });
    expect(current.agentRunManager.platformPreparation).toHaveBeenCalledOnce();
  });

  it("validates and commits only the model configuration of an inactive run", async () => {
    const stopped = metadata({
      startedAt: "2026-08-17T20:05:00.000Z",
      llmConfig: { effort: "low" },
    });
    const updated = metadata({
      llmModelIdentifier: "sonnet",
      startedAt: "2026-08-17T20:05:00.000Z",
      llmConfig: { effort: "high" },
    });
    const commitRunRuntimeSwitch = vi.fn(async () => ({
      kind: "committed" as const,
      metadata: updated,
    }));
    const validateModelConfig = vi.fn(async () => ({
      kind: "valid" as const,
      selection: { llmModelIdentifier: "sonnet", llmConfig: { effort: "high" } },
      continuation: "same_session" as const,
    }));
    const current = harness({
      metadataStates: [{ kind: "present", metadata: stopped }],
      commitRunRuntimeSwitch,
      validateModelConfig,
    });

    await expect(current.service.updateStoppedSelection({
      agentRunId: RUN_ID,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      llmModelIdentifier: "sonnet",
      llmConfig: { effort: "high" },
    })).resolves.toMatchObject({
      success: true,
      outcome: "UPDATED",
      canonical: updated,
      editability: { editable: true },
    });
    expect(validateModelConfig).toHaveBeenCalledWith({
      context: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, currentModelIdentifier: "haiku", workspaceRootPath: stopped.workspaceRootPath, handOver: "available" },
      selection: { llmModelIdentifier: "sonnet", llmConfig: { effort: "high" } },
    });
    expect(commitRunRuntimeSwitch).toHaveBeenCalledWith({
      runId: RUN_ID,
      selection: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "sonnet", llmConfig: { effort: "high" }, continuation: "same_session" },
      switchId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
  });

  it("refuses a model-configuration update when the run became active", async () => {
    const stopped = metadata({ startedAt: "2026-08-17T20:05:00.000Z" });
    const validateModelConfig = vi.fn();
    const commitRunRuntimeSwitch = vi.fn();
    const current = harness({
      metadataStates: [{ kind: "present", metadata: stopped }],
      commitRunRuntimeSwitch,
      validateModelConfig,
    });
    current.agentRunManager.getActiveRun.mockReturnValue({ runId: RUN_ID });

    await expect(current.service.updateStoppedSelection({
      agentRunId: RUN_ID,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      llmModelIdentifier: "sonnet",
      llmConfig: { effort: "high" },
    })).resolves.toMatchObject({
      success: false,
      outcome: "RUN_ACTIVE",
      isActive: true,
      editability: { editable: false, reason: "RUN_ACTIVE" },
    });
    expect(validateModelConfig).not.toHaveBeenCalled();
    expect(commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("holds restore behind a stopped-model-config commit in the same per-run lane", async () => {
    const stopped = metadata({
      startedAt: "2026-08-17T20:05:00.000Z",
      platformAgentRunId: CLAUDE_SESSION_ID,
      llmConfig: { effort: "low" },
    });
    const updated = metadata({
      llmModelIdentifier: "sonnet",
      startedAt: "2026-08-17T20:05:00.000Z",
      platformAgentRunId: CLAUDE_SESSION_ID,
      llmConfig: { effort: "high" },
    });
    let releaseValidation!: () => void;
    const validationBarrier = new Promise<void>((resolve) => { releaseValidation = resolve; });
    const validateModelConfig = vi.fn(async () => {
      await validationBarrier;
      return { kind: "valid" as const, selection: { llmModelIdentifier: "sonnet", llmConfig: { effort: "high" } } };
    });
    const commitRunRuntimeSwitch = vi.fn(async () => ({
      kind: "committed" as const,
      metadata: updated,
    }));
    const restoredCandidate = candidate();
    const current = harness({
      metadataStates: [
        { kind: "present", metadata: stopped },
        { kind: "present", metadata: updated },
      ],
      restoredCandidate,
      commitRunRuntimeSwitch,
      validateModelConfig,
    });

    const save = current.service.updateStoppedSelection({
      agentRunId: RUN_ID,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      llmModelIdentifier: "sonnet",
      llmConfig: { effort: "high" },
    });
    await vi.waitFor(() => expect(validateModelConfig).toHaveBeenCalledOnce());
    const restore = current.service.activateRunAgent(RUN_ID, HOST);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(current.agentRunManager.platformPreparation).not.toHaveBeenCalled();

    releaseValidation();
    await expect(save).resolves.toMatchObject({ outcome: "UPDATED", canonical: updated });
    await expect(restore).resolves.toMatchObject({ metadata: updated });
    expect(commitRunRuntimeSwitch).toHaveBeenCalledOnce();
    expect(current.agentRunManager.platformPreparation).toHaveBeenCalledWith({
      runId: RUN_ID,
      config: expect.objectContaining({ llmModelIdentifier: "sonnet", llmConfig: { effort: "high" } }),
      platformAgentRunId: CLAUDE_SESSION_ID,
    });
  });

  it("orders the exact external command resolver after a stopped Save and restores the committed config", async () => {
    const stopped = metadata({
      startedAt: "2026-08-17T20:05:00.000Z",
      platformAgentRunId: CLAUDE_SESSION_ID,
      llmConfig: { effort: "low" },
    });
    const updated = metadata({
      llmModelIdentifier: "sonnet",
      startedAt: "2026-08-17T20:05:00.000Z",
      platformAgentRunId: CLAUDE_SESSION_ID,
      llmConfig: { effort: "high" },
    });
    let releaseValidation!: () => void;
    const validationBarrier = new Promise<void>((resolve) => { releaseValidation = resolve; });
    const validateModelConfig = vi.fn(async () => {
      await validationBarrier;
      return { kind: "valid" as const, selection: { llmModelIdentifier: "sonnet", llmConfig: { effort: "high" } } };
    });
    const commitRunRuntimeSwitch = vi.fn(async () => ({
      kind: "committed" as const,
      metadata: updated,
    }));
    const activeRun = commandReadyRun();
    const restoredCandidate = candidate({ run: activeRun });
    const current = harness({
      metadataStates: [
        { kind: "present", metadata: stopped },
        { kind: "present", metadata: updated },
      ],
      restoredCandidate,
      commitRunRuntimeSwitch,
      validateModelConfig,
    });
    restoredCandidate.commitPublication.mockImplementation(() => {
      current.agentRunManager.getActiveRun.mockReturnValue(activeRun);
      return activeRun;
    });
    const coordinator = exactCommandCoordinator(current);

    const save = current.service.updateStoppedSelection({
      agentRunId: RUN_ID,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      llmModelIdentifier: "sonnet",
      llmConfig: { effort: "high" },
    });
    await vi.waitFor(() => expect(validateModelConfig).toHaveBeenCalledOnce());
    const dispatch = coordinator.postUserMessage({
      runId: RUN_ID,
      messageId: "external-message-save-first",
      dedupeKey: "user-command:save-first",
      message: new AgentInputUserMessage("external message after Save enters"),
    });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(current.agentRunManager.platformPreparation).not.toHaveBeenCalled();

    releaseValidation();
    await expect(save).resolves.toMatchObject({ outcome: "UPDATED", canonical: updated });
    await expect(dispatch).resolves.toMatchObject({
      ack: { accepted: true, state: "accepted" },
      turnId: "external-turn-1",
    });
    expect(current.agentRunManager.platformPreparation).toHaveBeenCalledWith({
      runId: RUN_ID,
      config: expect.objectContaining({ llmModelIdentifier: "sonnet", llmConfig: { effort: "high" } }),
      platformAgentRunId: CLAUDE_SESSION_ID,
    });
    expect(activeRun.postUserMessage).toHaveBeenCalledOnce();
  });

  it("returns RUN_ACTIVE when the exact external command resolver activates before Save", async () => {
    const stopped = metadata({
      startedAt: "2026-08-17T20:05:00.000Z",
      platformAgentRunId: CLAUDE_SESSION_ID,
      llmConfig: { effort: "low" },
    });
    const activeRun = commandReadyRun();
    const restoredCandidate = candidate({ run: activeRun });
    const validateModelConfig = vi.fn();
    const commitRunRuntimeSwitch = vi.fn();
    const current = harness({
      metadataStates: [{ kind: "present", metadata: stopped }],
      restoredCandidate,
      validateModelConfig,
      commitRunRuntimeSwitch,
    });
    restoredCandidate.commitPublication.mockImplementation(() => {
      current.agentRunManager.getActiveRun.mockReturnValue(activeRun);
      return activeRun;
    });
    const coordinator = exactCommandCoordinator(current);

    await expect(coordinator.postUserMessage({
      runId: RUN_ID,
      messageId: "external-message-restore-first",
      dedupeKey: "user-command:restore-first",
      message: new AgentInputUserMessage("external message before Save"),
    })).resolves.toMatchObject({
      ack: { accepted: true, state: "accepted" },
      turnId: "external-turn-1",
    });

    await expect(current.service.updateStoppedSelection({
      agentRunId: RUN_ID,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      llmModelIdentifier: "sonnet",
      llmConfig: { effort: "high" },
    })).resolves.toMatchObject({
      success: false,
      outcome: "RUN_ACTIVE",
      canonical: stopped,
      isActive: true,
    });
    expect(validateModelConfig).not.toHaveBeenCalled();
    expect(commitRunRuntimeSwitch).not.toHaveBeenCalled();
  });

  it("hands mentions to the run's root and maps its admission outcome to the command ack", async () => {
    const activeRun = commandReadyRun();
    const current = harness({ metadataStates: [{ kind: "present", metadata: metadata({ startedAt: "2026-08-17T20:01:00.000Z" }) }] });
    current.agentRunManager.getActiveRun.mockReturnValue(activeRun);
    const mentions = [{ kind: "agent_team" as const, definitionId: "product-team" }];
    const port = (outcome: "posted" | "rejected" | "failed"): StandaloneRunCommandPort => ({
      inputRefusal: async () => null,
      postUserMessage: vi.fn<StandaloneRunCommandPort["postUserMessage"]>(async (input) => {
        expect(input.mentions).toEqual(mentions);
        input.onActiveRunReady?.(activeRun as never);
        if (outcome === "rejected") return { kind: "admission_rejected", run: activeRun as never,
          admission: { admitted: false as const, code: "COLLABORATOR_MENTION_UNAVAILABLE" as const, message: "Product Team is already in this run." } };
        if (outcome === "failed") return { kind: "admission_failed", run: activeRun as never, message: "catalog unavailable" };
        return { kind: "posted", run: activeRun as never, post: await activeRun.postUserMessage(input.message, input.postOptions) };
      }),
    });
    await expect(exactCommandCoordinator(current, port("posted")).postUserMessage({
      runId: RUN_ID, messageId: "m-1", dedupeKey: "d-1", message: new AgentInputUserMessage("Ask @Product Team"), mentions,
    })).resolves.toMatchObject({ ack: { accepted: true } });
    expect(activeRun.postUserMessage.mock.calls[0]![0].metadata).toMatchObject({ message_id: "m-1", dedupe_key: "d-1" });

    await expect(exactCommandCoordinator(current, port("rejected")).postUserMessage({
      runId: RUN_ID, messageId: "m-2", dedupeKey: "d-2", message: new AgentInputUserMessage("again"), mentions,
    })).resolves.toMatchObject({ ack: { accepted: false, state: "rejected", code: "COLLABORATOR_MENTION_UNAVAILABLE" } });
    await expect(exactCommandCoordinator(current, port("failed")).postUserMessage({
      runId: RUN_ID, messageId: "m-3", dedupeKey: "d-3", message: new AgentInputUserMessage("again"), mentions,
    })).resolves.toMatchObject({ ack: { accepted: false, state: "failed", code: "COLLABORATOR_ADMISSION_FAILED" } });
    expect(activeRun.postUserMessage).toHaveBeenCalledOnce();
  });

  it("returns the plain retryable error as the command ack and accepts the next send (AC-004, AC-008)", async () => {
    const activeRun = commandReadyRun();
    const started = metadata({ platformAgentRunId: CLAUDE_SESSION_ID, startedAt: "2026-08-17T20:05:00.000Z" });
    const restoredCandidate = candidate({ run: activeRun });
    const current = harness({ metadataStates: [{ kind: "present", metadata: started }], restoredCandidate });
    restoredCandidate.commitPublication.mockImplementation(() => {
      current.agentRunManager.getActiveRun.mockReturnValue(activeRun);
      return activeRun;
    });
    current.agentRunManager.releaseRetiredRun.mockRejectedValueOnce(
      new PreviousRuntimeReleasePendingError(new Error("provider stop unconfirmed")),
    );
    const coordinator = exactCommandCoordinator(current);
    const send = (id: string) => coordinator.postUserMessage({
      runId: RUN_ID, messageId: id, dedupeKey: `d-${id}`, message: new AgentInputUserMessage("continue"),
    });

    const refused = await send("m-1");
    expect(refused.ack).toMatchObject({ accepted: false, code: "ACTIVATION_FAILED" });
    expect(refused.ack.message).toMatch(/still shutting down.*send it again/);
    expect(refused.ack.message).not.toMatch(/retired|quarantin|standalone-run-1/i);
    expect(current.agentRunManager.platformPreparation).not.toHaveBeenCalled();

    await expect(send("m-2")).resolves.toMatchObject({ ack: { accepted: true } });
    expect(current.agentRunManager.releaseRetiredRun).toHaveBeenCalledTimes(2);
    expect(activeRun.postUserMessage).toHaveBeenCalledOnce();
  });

  it("never quarantines a reclaim refused while the previous runtime still owes its release", async () => {
    const started = metadata({ platformAgentRunId: CLAUDE_SESSION_ID, startedAt: "2026-08-17T20:05:00.000Z" });
    const restoredCandidate = candidate();
    const current = harness({ metadataStates: [{ kind: "present", metadata: started }], restoredCandidate });
    current.agentRunManager.platformPreparation
      .mockRejectedValueOnce(new PreviousRuntimeReleasePendingError())
      .mockResolvedValueOnce(restoredCandidate);

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toMatchObject({
      code: "AGENT_RUN_PREVIOUS_RUNTIME_RELEASE_PENDING",
    });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).resolves.toMatchObject({ run: { runId: RUN_ID } });
    expect(current.agentRunManager.platformPreparation).toHaveBeenCalledTimes(2);
  });

  it("keeps application-owned runs on the plain path: a mention is unavailable and nothing is posted", async () => {
    const activeRun = commandReadyRun();
    const current = harness({ metadataStates: [{ kind: "present", metadata: metadata({ ...APPLICATION_OWNED, startedAt: "2026-08-17T20:01:00.000Z" }) }] });
    current.agentRunManager.getActiveRun.mockReturnValue(activeRun);
    const plain: StandaloneRunCommandPort = { inputRefusal: async () => null, postUserMessage: vi.fn(async () => null) };
    await expect(exactCommandCoordinator(current, plain).postUserMessage({
      runId: RUN_ID, messageId: "m-1", dedupeKey: "d-1", message: new AgentInputUserMessage("Ask @Product Team"),
      mentions: [{ kind: "agent_team", definitionId: "product-team" }],
    })).resolves.toMatchObject({ ack: { accepted: false, state: "rejected", code: "COLLABORATOR_MENTION_UNAVAILABLE" } });
    await expect(exactCommandCoordinator(current, plain).postUserMessage({
      runId: RUN_ID, messageId: "m-2", dedupeKey: "d-2", message: new AgentInputUserMessage("hello"),
    })).resolves.toMatchObject({ ack: { accepted: true } });
    expect(activeRun.postUserMessage).toHaveBeenCalledOnce();
  });
});

/**
 * A real AgentRunManager and activation registry with fake Codex backends: a published run whose runtime
 * stops by itself (crash, exit, or an Antigravity interrupt) must be released before its replacement starts.
 */
describe("StandaloneAgentRunLifecycleService previous runtime release", () => {
  const THREAD_ID = "thread-offline-1";
  const started = metadata({
    runtimeKind: RuntimeKind.CODEX_APP_SERVER,
    llmModelIdentifier: "gpt-5.3-codex",
    platformAgentRunId: THREAD_ID,
    startedAt: "2026-08-17T20:05:00.000Z",
    ...APPLICATION_OWNED,
  });
  const HELPER = { memberExecutionContext: null };
  afterEach(() => { vi.restoreAllMocks(); });

  const fakeCodexBackend = (context: AgentRunContext<never>) => {
    let active = true;
    let stopGate: Promise<void> | null = null;
    return {
      runId: context.runId,
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      inputCapabilities: { activeTurnAppend: "unsupported" },
      compactionRecovery: { kind: "unsupported" }, backgroundTaskInspection: { kind: "unsupported" } as const,
      getContext: () => context,
      getPlatformAgentRunId: () => THREAD_ID,
      isActive: () => active,
      getLifecycleSnapshot: () => ({
        availability: active ? "active" as const : "inactive" as const,
        phase: active ? "running" as const : "terminated" as const,
        currentTurn: { kind: "NONE" as const },
      }),
      subscribeToSourceEventBatches: () => () => undefined,
      postUserMessage: vi.fn(async () => ({ accepted: true })),
      approveToolInvocation: vi.fn(async () => ({ accepted: true })),
      interrupt: vi.fn(async () => ({ accepted: true })),
      terminate: vi.fn(async () => {
        if (stopGate) await stopGate;
        active = false;
        return { accepted: true };
      }),
      /** The runtime went offline on its own; its provider stop has not been proven yet. */
      goOffline: (gate?: Promise<void>) => { active = false; stopGate = gate ?? null; },
    };
  };

  const realManagerHarness = async () => {
    const backends: ReturnType<typeof fakeCodexBackend>[] = [];
    const restoreBackend = vi.fn(async (context: AgentRunContext<never>) => {
      const backend = fakeCodexBackend(context);
      backends.push(backend);
      return backend;
    });
    const noop = { attachToRun: vi.fn(() => vi.fn()) };
    const memoryRecorder = { attachToRun: vi.fn(() => vi.fn()), onUserMessageForwarded: vi.fn() };
    const runSessions = { deactivateForRun: vi.fn(() => 0) };
    const activationRegistry = new AgentRunActivationRegistry(new AgentRunResourceManager({
      runFileChangeService: noop as never,
      memoryRecorder: memoryRecorder as never,
      streamSequences: { attachToRun: vi.fn(() => vi.fn()) },
      workJournalUpdater: noop as never,
      mcpServerInstances: { cleanupMcpServerInstancesForAgent: async () => undefined },
      runPasses: null,
    }));
    const manager = new AgentRunManager({
      general: testExecutionProfile({ runSessions }),
      activationRegistry,
      providerInputNormalizer: { normalizeForProvider: (dispatch) => dispatch },
      runPasses: null,
    });
    // The run is an application's (autobyteus-80): it runs with the Application profile the platform attaches.
    manager.attachApplicationProfile(testExecutionProfile({ kind: "application", runSessions,
      factories: factoriesOf({ codex: testBackendFactory({ createBackend: vi.fn(), restoreBackend }) as never }) }));
    const service = new StandaloneAgentRunLifecycleService("/unused", { accountMover: keepAccount, placeOf: () => null,
      storedModelChecks: OFFERED_STORED_MODEL_CHECKS,
      agentRunManager: manager,
      metadataService: { readMetadataState: vi.fn(async () => ({ kind: "present", metadata: started })) } as never,
      historyCatalogService: { recordRunStarted: vi.fn(async (target: AgentRunMetadata) => target) } as never,
      workspaceManager: { ensureWorkspaceByRootPath: vi.fn(async () => ({ workspaceId: "workspace-1" })) } as never,
      modelSelectionValidator: { validate: vi.fn(), validateMany: vi.fn() },
    });
    const beginActivation = vi.spyOn(manager, "beginActivation");
    const previous = (await service.activateRunAgent(RUN_ID, HELPER)).run;
    beginActivation.mockClear();
    return { service, manager, activationRegistry, restoreBackend, backends, beginActivation, previous };
  };

  it("releases a runtime that stopped by itself, then restores the same conversation (AC-002, AC-003)", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const current = await realManagerHarness();
    current.backends[0]!.goOffline();

    const { run } = await current.service.activateRunAgent(RUN_ID, HELPER);

    expect(run).not.toBe(current.previous);
    expect(run.getPlatformAgentRunId()).toBe(THREAD_ID);
    expect(current.manager.getActiveRun(RUN_ID)).toBe(run);
    expect(current.backends[0]!.terminate).toHaveBeenCalledOnce();
    expect(current.activationRegistry.getRetiredRun(RUN_ID)).toBeNull();
    expect(current.restoreBackend).toHaveBeenCalledTimes(2);
  });

  it("starts exactly one replacement, only after the previous runtime has stopped (AC-005)", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const current = await realManagerHarness();
    let stop!: () => void;
    current.backends[0]!.goOffline(new Promise<void>((resolve) => { stop = resolve; }));
    expect(current.manager.getActiveRun(RUN_ID)).toBeNull();

    const first = current.service.activateRunAgent(RUN_ID, HELPER);
    const second = current.service.activateRunAgent(RUN_ID, HELPER);
    await vi.waitFor(() => expect(current.backends[0]!.terminate).toHaveBeenCalledOnce());
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(current.beginActivation).not.toHaveBeenCalled();
    expect(current.activationRegistry.getRetiredRun(RUN_ID)).toBe(current.previous);
    stop();

    const [a, b] = await Promise.all([first, second]);
    expect(a.run).toBe(b.run);
    expect(current.beginActivation).toHaveBeenCalledOnce();
    expect(current.backends).toHaveLength(2);
    expect(current.backends[0]!.terminate).toHaveBeenCalledOnce();
  });

  it("stops waiting after 30 s with the retryable error; a later send finds the finished release (QR-001)", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const current = await realManagerHarness();
    let stop!: () => void;
    current.backends[0]!.goOffline(new Promise<void>((resolve) => { stop = resolve; }));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const waiting = current.service.activateRunAgent(RUN_ID, HELPER).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(29_999);
      expect(current.beginActivation).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);

      const timedOut = await waiting;
      expect(timedOut).toBeInstanceOf(PreviousRuntimeReleasePendingError);
      expect(current.beginActivation).not.toHaveBeenCalled();
      expect(current.activationRegistry.getRetiredRun(RUN_ID)).toBe(current.previous);
    } finally {
      vi.useRealTimers();
    }

    stop();
    await vi.waitFor(() => expect(current.activationRegistry.getRetiredRun(RUN_ID)).toBeNull());
    const { run } = await current.service.activateRunAgent(RUN_ID, HELPER);
    expect(current.manager.getActiveRun(RUN_ID)).toBe(run);
    expect(current.backends[0]!.terminate).toHaveBeenCalledOnce();
    expect(current.beginActivation).toHaveBeenCalledOnce();
  });

  it("a later send joins a release still in flight after a timed-out wait", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const current = await realManagerHarness();
    let stop!: () => void;
    current.backends[0]!.goOffline(new Promise<void>((resolve) => { stop = resolve; }));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const waiting = current.service.activateRunAgent(RUN_ID, HELPER).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(30_000);
      await expect(waiting).resolves.toBeInstanceOf(PreviousRuntimeReleasePendingError);
    } finally {
      vi.useRealTimers();
    }

    const retry = current.service.activateRunAgent(RUN_ID, HELPER);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(current.beginActivation).not.toHaveBeenCalled();
    stop();

    const { run } = await retry;
    expect(current.manager.getActiveRun(RUN_ID)).toBe(run);
    expect(current.backends[0]!.terminate).toHaveBeenCalledOnce();
    expect(current.beginActivation).toHaveBeenCalledOnce();
  });

  it("a failed release is not quarantined and the next send retries it (AC-004, AC-008)", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const current = await realManagerHarness();
    current.backends[0]!.goOffline();
    current.backends[0]!.terminate.mockRejectedValueOnce(new Error("provider stop unconfirmed"));

    await expect(current.service.activateRunAgent(RUN_ID, HELPER)).rejects.toBeInstanceOf(PreviousRuntimeReleasePendingError);
    expect(current.beginActivation).not.toHaveBeenCalled();
    expect(current.activationRegistry.getRetiredRun(RUN_ID)).toBe(current.previous);

    const { run } = await current.service.activateRunAgent(RUN_ID, HELPER);
    expect(current.manager.getActiveRun(RUN_ID)).toBe(run);
    expect(current.backends[0]!.terminate).toHaveBeenCalledTimes(2);
  });
});

describe("StandaloneAgentRunLifecycleService agent runtime switch (autobyteus-316)", () => {
  const SWITCH_ID = "switch-uuid-1";
  const switchedMetadata = (overrides: Partial<AgentRunMetadata> = {}): AgentRunMetadata => metadata({
    preparedAt: null, startedAt: "2026-10-29T09:00:00.000Z", runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-5", platformAgentRunId: null,
    pendingRuntimeSwitch: { switchId: SWITCH_ID,
      from: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "haiku", llmConfig: null, platformAgentRunId: CLAUDE_SESSION_ID } },
    ...overrides,
  });
  const THREAD_ID = "33333333-3333-4333-8333-333333333333";
  const WATERMARK = "rt_last_record_of_the_previous_agent";

  /** The memory port: every call is noted in `order` so a test can read the activation sequence. */
  const ports = (order: string[] = []) => {
    const memory = {
      begin: vi.fn((_dir: string, runtimeSwitch: { key: string }) => { order.push("begin"); return { runtimeSwitch, watermarkTraceId: WATERMARK }; }),
      record: vi.fn((_dir: string, ticket: { runtimeSwitch: { key: string } }) => { order.push(`record:${ticket.runtimeSwitch.key}`); }),
      discard: vi.fn((_dir: string, _ticket: unknown) => { order.push("discard"); }),
    };
    return { memory, switching: { memory } as unknown as RuntimeSwitching };
  };
  const codexCandidate = (order: string[] = [], extra: Parameters<typeof candidate>[0] = {}) =>
    candidate({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, platformAgentRunId: THREAD_ID, order, ...extra });
  const withoutPending = (value: AgentRunMetadata): AgentRunMetadata => { const { pendingRuntimeSwitch: _p, ...rest } = value; return rest; };

  it("takes a ticket, starts a fresh session of the new agent runtime, records the marker, commits without the pending switch and publishes (AC-002)", async () => {
    const order: string[] = [];
    const { memory, switching } = ports(order);
    const fresh = codexCandidate(order);
    const recordRunStarted = vi.fn(async (input: StartedInput) => { order.push("commit"); return startedMetadata(input); });
    const current = harness({ metadataStates: [{ kind: "present", metadata: switchedMetadata() }], recordRunStarted, switching });
    current.agentRunManager.newPreparation.mockImplementation(async () => { order.push("prepare"); return fresh; });

    const result = await current.service.activateRunAgent(RUN_ID, HOST);

    // The ticket comes first, before the candidate can write anything; the notice is not registered (it is derived later).
    expect(order).toEqual(["begin", "prepare", `record:runtime_switch:${RUN_ID}:${SWITCH_ID}`, "commit", "publish"]);
    expect(current.agentRunManager.newPreparation).toHaveBeenCalledOnce();
    expect(current.agentRunManager.restorePreparation).not.toHaveBeenCalled();
    expect(current.agentRunManager.platformPreparation).not.toHaveBeenCalled();
    expect(memory.begin).toHaveBeenCalledWith("/tmp/standalone-memory", expect.objectContaining({
      markerText: "Agent runtime changed from Claude Agent SDK (haiku) to Codex App Server (gpt-5).",
      from: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "haiku" }, to: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5" } }));
    expect(memory.record).toHaveBeenCalledWith("/tmp/standalone-memory", expect.objectContaining({ watermarkTraceId: WATERMARK }));
    expect(memory.discard).not.toHaveBeenCalled();
    expect(recordRunStarted).toHaveBeenCalledWith(expect.objectContaining({
      runtimeKind: RuntimeKind.CODEX_APP_SERVER, platformAgentRunId: THREAD_ID, startedAt: "2026-10-29T09:00:00.000Z", clearPendingRuntimeSwitch: true }));
    expect(Object.hasOwn(result.metadata, "pendingRuntimeSwitch")).toBe(false);
    expect(result.metadata).toMatchObject({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, platformAgentRunId: THREAD_ID, startedAt: "2026-10-29T09:00:00.000Z" });
  });

  it("the explicit pending field decides, not the missing session ID: a started run with no pending switch and no session is not a switch", async () => {
    const { memory, switching } = ports();
    const current = harness({
      metadataStates: [{ kind: "present", metadata: withoutPending(switchedMetadata({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK })) }],
      restoredCandidate: candidate(), switching,
    });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("provider conversation identity");
    expect(memory.begin).not.toHaveBeenCalled();
    expect(memory.record).not.toHaveBeenCalled();
    expect(current.agentRunManager.newPreparation).not.toHaveBeenCalled();
  });

  it("a failure to start the new session leaves nothing: the records it wrote are discarded, no marker, no commit", async () => {
    const order: string[] = [];
    const { memory, switching } = ports(order);
    const current = harness({ metadataStates: [{ kind: "present", metadata: switchedMetadata() }], switching });
    current.agentRunManager.newPreparation.mockRejectedValueOnce(new Error("grok failed after its instruction was written"));
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("instruction was written");
    expect(order).toEqual(["begin", "discard"]);
    expect(memory.discard).toHaveBeenCalledWith("/tmp/standalone-memory", expect.objectContaining({ watermarkTraceId: WATERMARK }));
    expect(memory.record).not.toHaveBeenCalled();
    expect(current.historyCatalogService.recordRunStarted).not.toHaveBeenCalled();
  });

  it("a candidate for another agent runtime is aborted and discarded before the archive step", async () => {
    const order: string[] = [];
    const { memory, switching } = ports(order);
    const wrong = candidate({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, order });
    const current = harness({ metadataStates: [{ kind: "present", metadata: switchedMetadata() }], preparedCandidate: wrong, switching });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("identity does not match");
    expect(wrong.abort).toHaveBeenCalledOnce();
    expect(memory.record).not.toHaveBeenCalled();
    expect(memory.discard).toHaveBeenCalledOnce();
    expect(order).toEqual(["begin", "discard"]);
  });

  it("a failure of the archive step aborts the candidate first and only then discards; sending again completes the switch with a new ticket", async () => {
    const order: string[] = [];
    const { memory, switching } = ports(order);
    const first = codexCandidate(order);
    const second = codexCandidate(order);
    first.abort.mockImplementation(async () => { order.push("abort"); return { kind: "aborted" as const }; });
    memory.record.mockImplementationOnce(() => { order.push("record"); throw new Error("disk full"); });
    const current = harness({ metadataStates: [{ kind: "present", metadata: switchedMetadata() }], preparedCandidate: first, switching });
    current.agentRunManager.newPreparation.mockResolvedValueOnce(first).mockResolvedValueOnce(second);

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("disk full");
    expect(order).toEqual(["begin", "record", "abort", "discard"]);
    expect(current.historyCatalogService.recordRunStarted).not.toHaveBeenCalled();

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).resolves.toMatchObject({ metadata: { platformAgentRunId: THREAD_ID } });
    expect(memory.begin).toHaveBeenCalledTimes(2);
    expect(memory.record).toHaveBeenCalledTimes(2);
    expect(memory.record.mock.calls[0]![1]).toEqual(memory.record.mock.calls[1]![1]);
    expect(memory.discard).toHaveBeenCalledOnce();
  });

  it("nothing is discarded when the candidate's release cannot be confirmed: it may still write", async () => {
    const { memory, switching } = ports();
    const stuck = codexCandidate([], { abortResult: { kind: "quarantined", error: new Error("provider stop unconfirmed") } });
    memory.record.mockImplementationOnce(() => { throw new Error("disk full"); });
    const current = harness({ metadataStates: [{ kind: "present", metadata: switchedMetadata() }], preparedCandidate: stuck, switching });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toMatchObject({ code: "AGENT_RUN_ACTIVATION_CLEANUP_FAILED" });
    expect(memory.discard).not.toHaveBeenCalled();
  });

  it("when the preparation threw and its own cleanup is not confirmed, nothing is discarded", async () => {
    const { memory, switching } = ports();
    const current = harness({ metadataStates: [{ kind: "present", metadata: switchedMetadata() }], switching });
    current.agentRunManager.beginActivation.mockReturnValueOnce({
      prepare: () => Promise.reject(new AggregateError([new Error("start failed"), new Error("cleanup failed")], "AgentRun preparation and cleanup failed.")),
      inspect: () => "closing",
      cancel: () => undefined,
      releasePrivate: async () => ({ kind: "quarantined", error: new Error("cleanup failed") }),
    });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("cleanup failed");
    expect(memory.begin).toHaveBeenCalledOnce();
    expect(memory.discard).not.toHaveBeenCalled();
    expect(memory.record).not.toHaveBeenCalled();
  });

  it("a commit that did not land leaves the marker and the pending original: the candidate is aborted, nothing is discarded, sending again retries (generalized retry rule)", async () => {
    const { memory, switching } = ports();
    const pending = switchedMetadata();
    const first = codexCandidate();
    const second = codexCandidate();
    const recordRunStarted = vi.fn().mockResolvedValueOnce(null).mockImplementationOnce(async (input: StartedInput) => startedMetadata(input));
    const current = harness({
      metadataStates: [{ kind: "present", metadata: pending }, { kind: "present", metadata: pending }],
      preparedCandidate: first, recordRunStarted, switching,
    });
    current.agentRunManager.newPreparation.mockResolvedValueOnce(first).mockResolvedValueOnce(second);

    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("activation metadata did not commit");
    expect(first.abort).toHaveBeenCalledOnce();
    expect(memory.discard).not.toHaveBeenCalled();
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).resolves.toMatchObject({ run: expect.anything() });
    expect(memory.record).toHaveBeenCalledTimes(2);
    expect(memory.discard).not.toHaveBeenCalled();
  });

  it("an existing restore whose commit did not land is still indeterminate, never retried as unchanged (the retry flag is false for a plain restore)", async () => {
    const started = metadata({ preparedAt: null, startedAt: "2026-10-29T09:00:00.000Z", platformAgentRunId: CLAUDE_SESSION_ID });
    // The restored session has another ID than the stored one, so the stored metadata is the unchanged original, not the target.
    const restored = candidate({ platformAgentRunId: "44444444-4444-4444-8444-444444444444" });
    const current = harness({
      metadataStates: [{ kind: "present", metadata: started }], restoredCandidate: restored, recordRunStarted: vi.fn(async () => null),
    });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toMatchObject({ code: "STANDALONE_AGENT_RUN_ACTIVATION_COMMIT_INDETERMINATE" });
    expect(restored.abort).toHaveBeenCalledOnce();
  });

  it("a lifecycle built without the port fails closed on a pending switch before anything changes", async () => {
    const current = harness({ metadataStates: [{ kind: "present", metadata: switchedMetadata() }] });
    await expect(current.service.activateRunAgent(RUN_ID, HOST)).rejects.toThrow("cannot make");
    expect(current.agentRunManager.newPreparation).not.toHaveBeenCalled();
  });
});

it("refuses the next input without ending the active conversation when the account selection becomes unreadable", async () => {
  const active = { runId: RUN_ID, runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, processAccount: { accountId: "default", signInRevision: 0 } };
  const error = new Error("Cannot read runtime accounts.");
  const accountMover = new RuntimeAccountRunMover({
    isCurrent: () => { throw error; }, activeEnvironment: () => { throw error; },
  }, async () => "none", () => [active], () => ({ busy: false }));
  const current = harness({ accountMover, metadataStates: [{ kind: "present", metadata: metadata(APPLICATION_OWNED) }] });
  const quiet = vi.fn();
  Object.assign(current.agentRunManager, { getActiveRun: () => active, tryPrepareAgentRunTerminationIfQuiescent: quiet });
  await expect(current.service.resolveInputReadyAgentRun(RUN_ID)).rejects.toBe(error);
  expect(quiet).not.toHaveBeenCalled();
});

it("serializes two inputs across one inactive-account quiet end and activation", async () => {
  const old = { runId: RUN_ID, runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, processAccount: { accountId: "default", signInRevision: 0 } };
  const next = { ...old, processAccount: { accountId: "work", signInRevision: 0 } };
  let live: typeof old | null = old;
  const mover = new RuntimeAccountRunMover({ isCurrent: (_kind, a) => a.accountId === "work", activeEnvironment: () => ({ accountId: "work" }) },
    async () => "none", () => live ? [live] : [], () => ({ busy: false }));
  const prepared = candidate({ run: next });
  const current = harness({ accountMover: mover, metadataStates: [{ kind: "present", metadata: metadata(APPLICATION_OWNED) }],
    preparedCandidate: prepared });
  const quiet = vi.fn(async () => ({ commit: () => ({ finish: async () => { live = null; return { accepted: true }; } }) }));
  Object.assign(current.agentRunManager, { getActiveRun: () => live, tryPrepareAgentRunTerminationIfQuiescent: quiet });
  prepared.commitPublication.mockImplementation(() => { live = next; return next; });
  const runs = await Promise.all([current.service.resolveInputReadyAgentRun(RUN_ID), current.service.resolveInputReadyAgentRun(RUN_ID)]);
  expect(runs).toEqual([next, next]);
  expect(quiet).toHaveBeenCalledExactlyOnceWith(old);
  expect(prepared.commitPublication).toHaveBeenCalledOnce();
});

describe("Remove and an application's owner share the account move lane", () => {
  afterEach(() => { vi.restoreAllMocks(); });

  const setup = (executionProfileKind = "application") => {
    const first = { ...commandReadyRun(), executionProfileKind };
    const next = { ...commandReadyRun(), executionProfileKind };
    let live: typeof first | null = first;
    const started = metadata({
      ...APPLICATION_OWNED, startedAt: "2026-08-17T20:01:00.000Z", platformAgentRunId: CLAUDE_SESSION_ID,
    });
    const restore = candidate({ run: next });
    const current = harness({ metadataStates: [{ kind: "present", metadata: started }], restoredCandidate: restore });
    const recorded = vi.fn();
    Object.assign(current.historyCatalogService, { recordRunTerminated: recorded });
    const quiet = vi.fn(async (run: typeof first) => run !== live ? null : ({
      commit: () => ({ finish: async () => { live = null; return { accepted: true }; } }),
    }));
    const stop = vi.fn(async () => { live = null; return true; });
    Object.assign(current.agentRunManager, {
      getActiveRun: () => live, tryPrepareAgentRunTerminationIfQuiescent: quiet, terminateAgentRun: stop,
    });
    restore.commitPublication.mockImplementation(() => { live = next; return next; });
    const owner = runServiceFor(current);
    const prepare = current.agentRunManager.platformPreparation;
    const pauseRestore = async () => {
      let entered!: () => void;
      let release!: () => void;
      const restoring = new Promise<void>(resolve => { entered = resolve; });
      const resume = new Promise<void>(resolve => { release = resolve; });
      prepare.mockImplementationOnce(async () => { entered(); await resume; return restore; });
      const removed = owner.endIfQuiet(RUN_ID);
      await restoring;
      expect(live).toBeNull();
      return { removed, release };
    };
    return { owner, first, next, quiet, stop, recorded, live: () => live, prepare, pauseRestore };
  };

  it("restores the same conversation immediately; an input during Remove gets the replacement", async () => {
    const h = setup();
    const { removed, release } = await h.pauseRestore();
    const input = h.owner.resolveInputReadyAgentRun(RUN_ID);
    release();
    await expect(removed).resolves.toBe(true);
    expect(h.live()).toBe(h.next);
    await expect(input).resolves.toBe(h.next);
    expect(h.prepare).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ platformAgentRunId: CLAUDE_SESSION_ID }));
    expect(h.quiet).toHaveBeenCalledExactlyOnceWith(h.first);
    expect(h.recorded).not.toHaveBeenCalled();
  });

  it("Stop during Remove waits for the replacement and leaves no live run", async () => {
    const h = setup();
    const { removed, release } = await h.pauseRestore();
    const stopping = h.owner.terminateAgentRunAsOwner(RUN_ID);
    await Promise.resolve();
    expect(h.stop).not.toHaveBeenCalled();
    release();
    await expect(removed).resolves.toBe(true);
    await expect(stopping).resolves.toMatchObject({ success: true });
    expect(h.stop).toHaveBeenCalledOnce();
    expect(h.recorded).toHaveBeenCalledExactlyOnceWith({ runId: RUN_ID });
    expect(h.live()).toBeNull();
  });

  it("Remove after Stop never re-activates the stopped run", async () => {
    const h = setup();
    await h.owner.terminateAgentRunAsOwner(RUN_ID);
    await expect(h.owner.endIfQuiet(RUN_ID)).resolves.toBe(true);
    expect(h.live()).toBeNull();
    expect(h.prepare).not.toHaveBeenCalled();
  });

  it("idle shutdown during Remove prepares the replacement, not the retired run", async () => {
    const h = setup();
    const { removed, release } = await h.pauseRestore();
    const idle = h.owner.prepareIdleShutdownAsOwner(RUN_ID);
    release();
    await expect(removed).resolves.toBe(true);
    const prepared = await idle;
    expect(h.quiet.mock.calls).toEqual([[h.first], [h.next]]);
    if (prepared.kind !== "prepared") throw new Error("Missing replacement");
    await expect(prepared.finish()).resolves.toBe(true);
    expect(h.live()).toBeNull();
  });

  it("a failed restore leaves the run ended, warns by id only and does not undo Remove", async () => {
    const h = setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    h.prepare.mockRejectedValueOnce(new Error("not for logs"));
    await expect(h.owner.endIfQuiet(RUN_ID)).resolves.toBe(true);
    await h.owner.whenSettled(RUN_ID);
    expect(h.live()).toBeNull();
    expect(warn).toHaveBeenCalledExactlyOnceWith(`RUNTIME_ACCOUNT_MOVE_RESTORE_FAILED:${RUN_ID}`);
    await expect(h.owner.resolveInputReadyAgentRun(RUN_ID)).resolves.toBe(h.next);
  });

  it("refuses a run that is no longer quiet without stopping or restoring it", async () => {
    const h = setup();
    h.quiet.mockResolvedValueOnce(null);
    await expect(h.owner.endIfQuiet(RUN_ID)).resolves.toBe(false);
    expect(h.live()).toBe(h.first);
    expect(h.prepare).not.toHaveBeenCalled();
  });

  it("does not restore a helper during Remove", async () => {
    const h = setup("general");
    await expect(h.owner.endIfQuiet(RUN_ID)).resolves.toBe(true);
    expect(h.live()).toBeNull();
    expect(h.prepare).not.toHaveBeenCalled();
  });
});

describe("a delegated agent's Save inside its activation lane", () => {
  const change = (mayStop: "idle" | "all", model = "sonnet") => ({
    agentRunId: RUN_ID, mayStop, launchSource: { origin: "delegator", chooser: "lead", fallbacks: [] } as const,
    runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: model, llmConfig: null,
  });
  const fixture = (busy: boolean, failWrite = false) => {
    const before = metadata({ startedAt: "2026-08-17T20:05:00.000Z", platformAgentRunId: CLAUDE_SESSION_ID });
    const updated = { ...before, llmModelIdentifier: "sonnet" };
    const commit = vi.fn(async () => failWrite ? { kind: "not_committed" } : { kind: "committed", metadata: updated });
    const h = harness({ metadataStates: [before, before, updated].map(metadata => ({ kind: "present", metadata })),
      restoredCandidate: candidate(), commitRunRuntimeSwitch: commit });
    const recorded = vi.fn(async () => {});
    const stop = vi.fn(async (_id?: string, fenced?: () => void) => {
      fenced?.();
      h.agentRunManager.getActiveRun.mockReturnValue(null);
      return true;
    });
    const prepare = vi.fn(async () => busy ? null : { commit: () => ({ finish: async () => ({ accepted: await stop() }) }) });
    Object.assign(h.historyCatalogService, { recordRunTerminated: recorded });
    Object.assign(h.agentRunManager, { terminateAgentRun: stop, tryPrepareAgentRunTerminationIfQuiescent: prepare });
    h.agentRunManager.getActiveRun.mockReturnValue({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      getStatusSnapshot: () => ({ status: busy ? "processing" : "idle", background_tasks_running: 0 }) } as never);
    return { ...h, recorded, stop, prepare, commit };
  };

  it("does not interrupt for an unchanged choice, or without permission", async () => {
    const h = fixture(true);
    expect(await h.service.updateSelection(change("all", "haiku"))).toMatchObject({ outcome: "UNCHANGED", interrupted: false });
    expect(await h.service.updateSelection(change("idle"))).toMatchObject({ outcome: "RUN_ACTIVE", interrupted: false });
    expect(h.stop).not.toHaveBeenCalled();
    expect(h.commit).not.toHaveBeenCalled();
  });

  it.each(["idle", "all"] as const)("stops (%s) and orders a waiting restore after the one commit", async mode => {
    const h = fixture(mode === "all");
    let waiting!: ReturnType<typeof h.service.activateRunAgent>;
    h.recorded.mockImplementationOnce(async () => {
      waiting = h.service.activateRunAgent(RUN_ID, HOST);
      await Promise.resolve();
      expect(h.agentRunManager.platformPreparation).not.toHaveBeenCalled();
    });
    expect(await h.service.updateSelection(change(mode))).toMatchObject({ outcome: "UPDATED", interrupted: mode === "all" });
    expect(h.commit).toHaveBeenCalledWith(expect.objectContaining({ launchSource: change(mode).launchSource }));
    expect(h.stop).toHaveBeenCalledOnce();
    expect(await waiting).toMatchObject({ metadata: { llmModelIdentifier: "sonnet" } });
    expect(h.commit).toHaveBeenCalledOnce();
  });

  it("reports the interruption after a failed write and skips the write after a failed stop", async () => {
    const h = fixture(true, true);
    expect(await h.service.updateSelection(change("all"))).toMatchObject({ outcome: "PERSISTENCE_FAILED", interrupted: true });
    expect(h.recorded).toHaveBeenCalledOnce();
  });

  it.each(["fence", "finish", "throw", "record"])("keeps the interruption if a later step failed (%s)", async stage => {
    const h = fixture(true);
    if (stage === "record") h.recorded.mockRejectedValueOnce(new Error("record failed"));
    else h.stop.mockImplementationOnce(async (_id, fenced) => {
      if (stage !== "fence") fenced?.();
      if (stage === "throw") throw new Error("release failed");
      return false;
    });
    expect(await h.service.updateSelection(change("all"))).toMatchObject({ outcome: "STOP_FAILED", interrupted: stage !== "fence" });
    expect(h.commit).not.toHaveBeenCalled();
  });
});
