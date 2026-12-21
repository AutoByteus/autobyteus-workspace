const ATTACHMENT_MIGRATION_ID = "20260926_team_context_file_execution_locators_v1";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OutgoingFiles } from "../../../src/agent-collaboration/execution/remote/outgoing-files.js";
import { RuntimeSwitchRecorder } from "../../../src/agent-memory/services/runtime-switch-recorder.js";
import { RuntimeHandoverNoticeService } from "../../../src/runtime-handover-notices/services/runtime-handover-notice-service.js";

const TOKEN_MIGRATION_ID = "token-usage-v1";
const TEAM_MIGRATION_ID = "team-run-v1";
const READABLE_MIGRATION_ID = "readable-provider-v1";

const mocks = vi.hoisted(() => {
  // The platform's answers the host's late application host binds to (autobyteus-80 AR-013).
  const applicationHostManagement = {
    applicationRunOf: vi.fn(async (runId: string) => ({ runId, applicationId: "brief-studio" })),
    runOwners: { ownersOfRuns: vi.fn(async () => new Map()), folderOwner: vi.fn(async () => null) },
  };
  const applicationLifecycle = {
    prepareBeforeListen: vi.fn(async () => undefined),
    recoverAfterListen: vi.fn(async () => undefined),
  };
  const app = {
    addHook: vi.fn(),
    listen: vi.fn(async () => "http://127.0.0.1:43210"),
    close: vi.fn(async () => undefined),
    server: {
      address: vi.fn(() => ({ address: "127.0.0.1", family: "IPv4", port: 43210 })),
    },
  };
  const appConfig = {
    initialize: vi.fn(),
    getLogsDir: () => "/tmp/standalone-lifecycle/logs",
    getMemoryDir: () => "/tmp/standalone-lifecycle/memory",
    getTempWorkspaceDir: () => "/tmp/standalone-lifecycle/temp_workspace",
    getAppDataDir: () => "/tmp/standalone-lifecycle",
    get: () => undefined,
    getBaseUrl: () => "http://localhost:8000",
    getAppRootDir: () => "/tmp/standalone-lifecycle",
    getOperationalDatabaseUrl: () => "file:/tmp/standalone-lifecycle/operational.db",
    getOperationalDatabaseLocation: () => ({
      databasePath: "/tmp/standalone-lifecycle/operational.db",
      rootKeyPath: "/tmp/standalone-lifecycle/root.key",
      databaseUrl: "file:/tmp/standalone-lifecycle/operational.db",
    }),
  };
  // The supervisor begins and completes the General authority itself (autobyteus-80 SR-005).
  const mcpHost = {
    sessionAuthorities: { begin: vi.fn() },
    listen: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
  };
  const providerFactoryBuilder = {};
  // autobyteus-80: the run machinery's one input to the application platform.
  const processRunSupervisor = { close: vi.fn(async () => undefined), applicationRunAccess: { access: "process" } };
  const hostDefinitionServices = {
    agentDefinitionService: {},
    agentTeamDefinitionService: {},
    agentOrgDefinitionService: {},
    definitionAdmissionService: { scan: vi.fn(async () => []) },
    agentDefinitionChanges: { subscribe: vi.fn(() => () => undefined) },
    close: vi.fn(),
  };
  const workspaceManager = { useApplicationRunVisibility: vi.fn() };
  const runtimeAvailabilityService = {};
  const modelCatalogService = {
    resolveExactCurrentLlmModel: vi.fn(async () => null),
    runtimeModelSelectionCatalog: vi.fn(async () => ({ offeredModels: [], findExactCurrent: () => null })),
  };
  const modelAvailabilityService = { loadOnDemandModel: async () => "not_on_demand" as const };
  const llmProviderService = {};
  const codexClientManager = {};
  return {
    app,
    appConfig,
    proxy: { listen: vi.fn(async () => {}), close: vi.fn(async () => {}), providerRelayAccess: {}, runPasses: {} },
    applicationLifecycle,
    applicationHostManagement,
    mcpHost,
    providerFactoryBuilder,
    processRunSupervisor,
    hostDefinitionServices,
    workspaceManager,
    runtimeAvailabilityService,
    modelCatalogService,
    modelAvailabilityService,
    llmProviderService,
    codexClientManager,
    requireCurrentModelIdentifier: vi.fn(async () => undefined),
    materializeConfig: vi.fn(async () => undefined),
    validatePackage: vi.fn(async () => ({
      selection: { applicationId: "local-package::brief-studio" },
      bundleService: {},
    })),
    initializePrisma: vi.fn(async () => undefined),
    disableEnvironmentKeySource: vi.fn(),
    shutdownPrisma: vi.fn(async () => undefined),
    runDatabaseMigrations: vi.fn(),
    assertTokenUsageCurrentSchema: vi.fn(async () => undefined),
    configureTokenUsageCapability: vi.fn(),
    initializeSecretVault: vi.fn(async () => undefined),
    closeSecretVault: vi.fn(async () => undefined),
    runPending: vi.fn(),
    capabilityReadiness: vi.fn(),
    rebuildTeamRunCatalog: vi.fn(async () => undefined),
    resetEventPipeline: vi.fn(async () => undefined),
    stopEventPipeline: vi.fn(async () => undefined),
    createHostDefinitionServices: vi.fn(() => hostDefinitionServices),
    createMcpHost: vi.fn(() => mcpHost),
    createProviderFactoryBuilder: vi.fn(() => providerFactoryBuilder),
    createProcessRunSupervisor: vi.fn(() => processRunSupervisor),
    buildApplicationPlatformRuntime: vi.fn(() => ({ lifecycle: applicationLifecycle, hostManagement: applicationHostManagement })),
    buildStandaloneApplicationServer: vi.fn(async () => app),
    configureDeniedPaths: vi.fn(),
    loggerWarn: vi.fn(),
    initializeAppConfigProvider: vi.fn(() => appConfig),
    initializeRuntimeLoggerBootstrap: vi.fn(() => ({ logFilePath: "/tmp/standalone.log" })),
    initializeServerAppLogger: vi.fn(),
  };
});

vi.mock("autobyteus-ts/secrets/provider-api-key-resolver.js", async (importOriginal) => ({
  ...await importOriginal<typeof import("autobyteus-ts/secrets/provider-api-key-resolver.js")>(),
  disableEnvironmentProviderApiKeySource: mocks.disableEnvironmentKeySource,
}));
vi.mock("../../../src/compositions/standalone-credential-proxy.js", () => ({
  composeStandaloneCredentialProxy: () => mocks.proxy,
}));
vi.mock("repository_prisma", async (importOriginal) => ({
  ...await importOriginal<typeof import("repository_prisma")>(),
  initializePrisma: mocks.initializePrisma,
  shutdownPrisma: mocks.shutdownPrisma,
}));
vi.mock("../../../src/config/app-config-provider.js", () => ({
  appConfigProvider: {
    config: mocks.appConfig,
    initialize: mocks.initializeAppConfigProvider,
  },
}));
vi.mock("../../../src/config/logging-config.js", () => ({
  getLoggingConfigFromEnv: vi.fn(() => ({
    level: "silent",
    httpAccessLogMode: "off",
    includeNoisyHttpAccessRoutes: false,
  })),
}));
vi.mock("../../../src/logging/runtime-logger-bootstrap.js", () => ({
  initializeRuntimeLoggerBootstrap: mocks.initializeRuntimeLoggerBootstrap,
}));
vi.mock("../../../src/logging/server-app-logger.js", () => ({
  createServerLogger: () => ({
    info: vi.fn(),
    error: vi.fn(),
    warn: mocks.loggerWarn,
    debug: vi.fn(),
  }),
  initializeServerAppLogger: mocks.initializeServerAppLogger,
}));
vi.mock("../../../src/startup/migrations.js", () => ({
  runMigrations: mocks.runDatabaseMigrations,
}));
vi.mock("../../../src/startup/token-usage-current-schema-readiness.js", () => ({
  assertTokenUsageCurrentSchema: mocks.assertTokenUsageCurrentSchema,
}));
vi.mock("../../../src/token-usage/providers/token-usage-capability.js", () => ({
  configureTokenUsageCapability: mocks.configureTokenUsageCapability,
}));
vi.mock("../../../src/secret-management/secret-vault-runtime.js", () => ({
  getSecretVaultRuntime: () => ({
    initialize: mocks.initializeSecretVault,
    close: mocks.closeSecretVault,
  }),
}));
vi.mock("../../../src/app-data-migrations/app-data-migration-runner.js", () => ({
  getAppDataMigrationRunner: () => ({ runPending: mocks.runPending, capabilityReadiness: mocks.capabilityReadiness }),
}));
vi.mock("../../../src/run-history/services/root-run-package-readiness-index.js", () => ({
  RootRunPackageReadinessIndex: class {
    rebuild = mocks.rebuildTeamRunCatalog;
  },
}));
vi.mock("../../../src/agent-execution/events/default-agent-run-event-pipeline.js", () => ({
  resetDefaultAgentRunEventPipeline: mocks.resetEventPipeline,
  stopDefaultAgentRunEventPipeline: mocks.stopEventPipeline,
}));
vi.mock("../../../src/standalone-application-host/config/standalone-host-config-materializer.js", () => ({
  materializeStandaloneHostConfig: mocks.materializeConfig,
}));
vi.mock("../../../src/application-platform/launch-configuration/application-standalone-package-validator.js", () => ({
  validateStandaloneApplicationPackage: mocks.validatePackage,
}));
vi.mock("../../../src/compositions/host-definition-services.js", () => ({
  createHostDefinitionServices: mocks.createHostDefinitionServices,
}));
vi.mock("../../../src/agent-tools/mcp/agent-tools-mcp-host.js", () => ({
  createAgentToolsMcpHost: mocks.createMcpHost,
}));
vi.mock("../../../src/compositions/create-process-agent-provider-factory-builder.js", () => ({
  createProcessAgentProviderFactoryBuilder: mocks.createProviderFactoryBuilder,
}));
vi.mock("../../../src/agent-execution/runtime/process-run-supervisor.js", () => ({
  createProcessRunSupervisor: mocks.createProcessRunSupervisor,
}));
// Steps 1–2 run for real; steps 4–8 need the run services this test fakes (SR-047, SR-052: the same steps as the studio).
const collaborationTasks = vi.hoisted(() => ({ taskTitleOf: vi.fn(async () => null) }));
const composeCollaboration = vi.hoisted(() => vi.fn(async () => ({ release: vi.fn(), tasks: collaborationTasks })));
// autobyteus-493: the episodic catalogs of the host's memory folder (faked: this test reads no memory folder).
const episodicCatalog = vi.hoisted(() => ({ runDeleted: vi.fn(), start: vi.fn(), stop: vi.fn(async () => undefined) }));
const createEpisodicCatalog = vi.hoisted(() => vi.fn(() => episodicCatalog));
vi.mock("../../../src/agent-episodic-catalog/services/episodic-catalog.js", () => ({
  createEpisodicCatalog, setProcessEpisodicCatalog: vi.fn(), releaseProcessEpisodicCatalog: vi.fn(),
}));
vi.mock("../../../src/compositions/collaboration-composition.js", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../../src/compositions/collaboration-composition.js")>(), composeCollaboration,
}));
vi.mock("../../../src/workspaces/workspace-manager.js", () => ({
  getWorkspaceManager: () => mocks.workspaceManager,
}));
vi.mock("../../../src/runtime-management/runtime-availability-service.js", () => ({
  getRuntimeAvailabilityService: () => mocks.runtimeAvailabilityService,
}));
vi.mock("../../../src/llm-management/services/model-catalog-service.js", () => ({
  getModelCatalogService: () => mocks.modelCatalogService,
}));
vi.mock("../../../src/llm-management/services/model-availability-service.js", () => ({
  getModelAvailabilityService: () => mocks.modelAvailabilityService,
}));
vi.mock("../../../src/llm-management/llm-providers/services/llm-provider-service.js", () => ({
  getLlmProviderService: () => mocks.llmProviderService,
}));
vi.mock("../../../src/runtime-management/codex/client/codex-app-server-client-manager.js", () => ({
  getCodexAppServerClientManager: () => mocks.codexClientManager,
}));
vi.mock("autobyteus-ts/llm/llm-factory.js", () => ({
  LLMFactory: {
    requireCurrentModelIdentifier: mocks.requireCurrentModelIdentifier,
  },
}));
vi.mock("../../../src/application-platform/runtime/build-application-platform-runtime.js", () => ({
  buildApplicationPlatformRuntime: mocks.buildApplicationPlatformRuntime,
}));
vi.mock("../../../src/compositions/build-standalone-application-server.js", () => ({
  buildStandaloneApplicationServer: mocks.buildStandaloneApplicationServer,
}));
vi.mock("autobyteus-ts/tools/file/workspace-path-utils.js", () => ({
  configureFileToolDeniedPaths: mocks.configureDeniedPaths,
}));

import { startStandaloneApplicationHost } from "../../../src/standalone-application-host/start-standalone-application-host.js";
import { CustomLlmProviderStore } from "../../../src/llm-management/llm-providers/stores/custom-llm-provider-store.js";
import { AgentRunMemoryRecorder } from "../../../src/agent-memory/services/agent-run-memory-recorder.js";
import { RuntimeAccountRunMover } from "../../../src/agent-execution/services/runtime-account-run-mover.js";
import { TurnFailureClaims } from "../../../src/agent-execution/turn-failures/turn-failure-claims.js";

const status = (
  migrationId: string,
  migrationStatus: "SUCCEEDED" | "SUCCEEDED_WITH_WARNINGS" | "FAILED" | "RUNNING",
  extra: Record<string, unknown> = {},
) => ({ migrationId, status: migrationStatus, ...extra });

const successfulStatuses = () => [
  status(ATTACHMENT_MIGRATION_ID, "SUCCEEDED"),
  status(TOKEN_MIGRATION_ID, "SUCCEEDED"),
  status(TEAM_MIGRATION_ID, "SUCCEEDED"),
  status(READABLE_MIGRATION_ID, "SUCCEEDED_WITH_WARNINGS"),
];

const input = {
  packageRoot: "/tmp/standalone-package",
  localApplicationId: "brief-studio",
  appDataDir: "/tmp/standalone-data",
  host: "127.0.0.1",
  port: 0,
};

describe("standalone application host latest-Personal prerequisite lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.runPending.mockResolvedValue(successfulStatuses());
    mocks.capabilityReadiness.mockResolvedValue({ token_usage_history: true, custom_llm_providers: true, node_identity: true, memory_sync: true, application_storage: true });
  });

  it("opens the data dir in the host's order (design case 39): Part 1, logging, Part 2, file-tool paths, Prisma, token usage, vault, app data", async () => {
    const handle = await startStandaloneApplicationHost(input);

    const order = [
      mocks.validatePackage,
      // Part 1: the data dir and its .env, then the app config.
      mocks.materializeConfig,
      mocks.initializeAppConfigProvider,
      mocks.appConfig.initialize,
      // Logging, between the parts.
      mocks.initializeRuntimeLoggerBootstrap,
      mocks.initializeServerAppLogger,
      // Part 2: the database migrations (the vault is selected right after them).
      mocks.runDatabaseMigrations,
      // The host's own steps after the parts.
      mocks.configureDeniedPaths,
      mocks.initializePrisma,
      mocks.assertTokenUsageCurrentSchema,
      mocks.initializeSecretVault,
      mocks.runPending,
    ].map((step) => {
      expect(step).toHaveBeenCalledTimes(1);
      return step.mock.invocationCallOrder[0]!;
    });
    expect(order).toEqual([...order].sort((left, right) => left - right));
    // Part 2 writes the Prisma CLI's lines where the host always has: inherited (only the config command moves them).
    expect(mocks.runDatabaseMigrations).toHaveBeenCalledWith({
      appRoot: "/tmp/standalone-lifecycle",
      databaseUrl: "file:/tmp/standalone-lifecycle/operational.db",
      output: undefined,
    });
    await handle.close();
  });

  it("runs phases 5-10 in order before event-pipeline and application construction", async () => {
    const handle = await startStandaloneApplicationHost(input);

    expect(mocks.assertTokenUsageCurrentSchema).toHaveBeenCalledTimes(1);
    expect(mocks.configureTokenUsageCapability).toHaveBeenNthCalledWith(1, {
      kind: "HISTORY_MIGRATION_PENDING",
    });
    expect(mocks.configureTokenUsageCapability).toHaveBeenNthCalledWith(2, {
      kind: "READY",
    });
    expect(mocks.runPending).toHaveBeenCalledTimes(1);
    expect(mocks.rebuildTeamRunCatalog).toHaveBeenCalledTimes(1);
    expect(mocks.assertTokenUsageCurrentSchema.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.initializeSecretVault.mock.invocationCallOrder[0]!);
    // AC-018: the host owns its vault; the autobyteus-ts environment default is off first.
    expect(mocks.disableEnvironmentKeySource).toHaveBeenCalledTimes(1);
    expect(mocks.disableEnvironmentKeySource.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.runDatabaseMigrations.mock.invocationCallOrder[0]!);
    expect(mocks.initializeSecretVault.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.runPending.mock.invocationCallOrder[0]!);
    expect(mocks.runPending.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.capabilityReadiness.mock.invocationCallOrder[0]!);
    expect(mocks.configureTokenUsageCapability.mock.invocationCallOrder[1])
      .toBeLessThan(mocks.rebuildTeamRunCatalog.mock.invocationCallOrder[0]!);
    expect(mocks.runPending.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.rebuildTeamRunCatalog.mock.invocationCallOrder[0]!);
    expect(mocks.rebuildTeamRunCatalog.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.resetEventPipeline.mock.invocationCallOrder[0]!);
    expect(mocks.resetEventPipeline.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.createHostDefinitionServices.mock.invocationCallOrder[0]!);
    expect(mocks.createHostDefinitionServices.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.createMcpHost.mock.invocationCallOrder[0]!);
    expect(mocks.createMcpHost.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.createProcessRunSupervisor.mock.invocationCallOrder[0]!);
    expect(mocks.createProcessRunSupervisor.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.buildApplicationPlatformRuntime.mock.invocationCallOrder[0]!);
    expect(mocks.createHostDefinitionServices).toHaveBeenCalledWith({
      appConfig: mocks.appConfig,
      bundleService: {},
    });
    expect(mocks.createProcessRunSupervisor).toHaveBeenCalledWith({
      accountMover: expect.any(RuntimeAccountRunMover),
      memoryDir: "/tmp/standalone-lifecycle/memory",
      // The host records its application runs' traces, their failed turns among them, with its own memory recorder (autobyteus-83).
      memoryRecorder: expect.any(AgentRunMemoryRecorder),
      // One claim per failed turn, for the application's Continue (autobyteus-844).
      turnFailureClaims: expect.any(TurnFailureClaims),
      contextFilePathEnvironment: {
        appDataDir: "/tmp/standalone-lifecycle",
        baseUrl: "http://localhost:8000",
      },
      agentDefinitionService: mocks.hostDefinitionServices.agentDefinitionService,
      agentTeamDefinitionService: mocks.hostDefinitionServices.agentTeamDefinitionService,
      agentOrgDefinitionService: mocks.hostDefinitionServices.agentOrgDefinitionService,
      definitionAdmissionService: mocks.hostDefinitionServices.definitionAdmissionService,
      workspaceManager: mocks.workspaceManager,
      agentProviderFactoryBuilder: mocks.providerFactoryBuilder,
      agentToolMcpSessionAuthorities: mocks.mcpHost.sessionAuthorities,
      // A standalone application host has provider relays and passes but no integration variables.
      integrationRunAccess: null,
      providerRelayAccess: mocks.proxy.providerRelayAccess,
      runPasses: mocks.proxy.runPasses,
      remoteChannel: expect.any(Function),
      peerDiscovery: expect.any(Function),
      // autobyteus-587 (CR-587-07): the node's received files, placed by the roots and swept after a history delete.
      receivedFiles: expect.objectContaining({ planFor: expect.any(Function), sweep: expect.any(Function) }),
      modelSelectionValidator: expect.anything(),
      taskRecords: expect.objectContaining({ isOpen: expect.any(Function), statusChanged: expect.any(Function) }),
      delegationIndex: expect.objectContaining({ openChildrenOf: expect.any(Function), parentOf: expect.any(Function) }),
      // Each run's one view stream, from the composition root (SR-062).
      viewStreams: expect.objectContaining({ streamOf: expect.any(Function) }),
      episodicCatalog,
      platformInputNotices: expect.objectContaining({
        takePreface: expect.any(Function), runPublished: expect.any(Function), runReleased: expect.any(Function),
      }),
      // A live Team run follows its definition: the definition changes it listens to and the notices it records.
      definitionChanges: mocks.hostDefinitionServices.agentDefinitionChanges,
      teamChangeNotices: expect.objectContaining({ recordChange: expect.any(Function), takePreface: expect.any(Function) }),
      // autobyteus-599 (DEC-007): the fresh-session steps of a session renewal, with the hand-over notice first (below).
      runtimeSwitching: { memory: expect.any(RuntimeSwitchRecorder) },
      // autobyteus-80 AR-013: the host's one late application host.
      applicationHost: expect.objectContaining({ applicationRunOf: expect.any(Function), runVisibility: expect.anything() }),
    });
    const noticeSources = (mocks.createProcessRunSupervisor.mock.calls[0] as unknown as [{ platformInputNotices: { sources: unknown[] } }])[0]
      .platformInputNotices.sources;
    expect(noticeSources[0]).toBeInstanceOf(RuntimeHandoverNoticeService);
    expect(noticeSources.filter((source) => source instanceof RuntimeHandoverNoticeService)).toHaveLength(1);
    // SR-052: the application host composes the same steps 4–8 with its run services; it has no peer nodes.
    expect(composeCollaboration).toHaveBeenCalledWith(expect.objectContaining({ memoryDir: "/tmp/standalone-lifecycle/memory",
      runs: mocks.createProcessRunSupervisor.mock.results[0]!.value }));
    expect((composeCollaboration.mock.calls[0] as unknown as [{ remoteChannel: () => unknown }])[0].remoteChannel()).toBeNull();
    // autobyteus-587 (CR-587-07, CR-587-09): one received-files owner for the host, the supervisor's (its roots place files,
    // its history delete sweeps them) and the platform runtime's; the collaboration gets the outgoing files (the router's
    // node path and the delegation upload them).
    // autobyteus-80: the platform's run access is the supervisor's (the one run manager); the supervisor and the run
    // history get the same late application host.
    const supervisorHost = (mocks.createProcessRunSupervisor.mock.calls[0] as unknown as [{ applicationHost: unknown }])[0].applicationHost;
    expect((composeCollaboration.mock.calls[0] as unknown as [{ applicationHost: unknown }])[0].applicationHost).toBe(supervisorHost);
    expect((mocks.buildApplicationPlatformRuntime.mock.calls[0] as unknown as [{ applicationRunAccess: unknown }])[0].applicationRunAccess)
      .toBe(mocks.processRunSupervisor.applicationRunAccess);
    expect((composeCollaboration.mock.calls[0] as unknown as [{ outgoingFiles: unknown }])[0].outgoingFiles).toBeInstanceOf(OutgoingFiles);
    // autobyteus-493: created for the host's memory folder before step 3, given to steps 3–8, started after step 8.
    expect(createEpisodicCatalog).toHaveBeenCalledWith(expect.objectContaining({ memoryDir: "/tmp/standalone-lifecycle/memory" }));
    expect(createEpisodicCatalog.mock.invocationCallOrder[0]).toBeLessThan(mocks.createProcessRunSupervisor.mock.invocationCallOrder[0]!);
    expect(composeCollaboration).toHaveBeenCalledWith(expect.objectContaining({ episodicCatalog }));
    expect(episodicCatalog.start).toHaveBeenCalledWith({ taskTitles: collaborationTasks });
    expect(episodicCatalog.start.mock.invocationCallOrder[0]).toBeGreaterThan(composeCollaboration.mock.invocationCallOrder[0]!);
    expect(mocks.buildApplicationPlatformRuntime).toHaveBeenCalledWith(expect.objectContaining({
      agentDefinitionService: mocks.hostDefinitionServices.agentDefinitionService,
      agentTeamDefinitionService: mocks.hostDefinitionServices.agentTeamDefinitionService,
      agentToolMcpSessionAuthorities: mocks.mcpHost.sessionAuthorities,
      agentProviderFactoryBuilder: mocks.providerFactoryBuilder,
      workspaceManager: mocks.workspaceManager,
      providerRelayAccess: mocks.proxy.providerRelayAccess,
      peerDiscovery: expect.any(Function),
      runtimeAvailabilityService: mocks.runtimeAvailabilityService,
      modelCatalogService: mocks.modelCatalogService,
      modelAvailabilityService: mocks.modelAvailabilityService,
      llmProviderService: mocks.llmProviderService,
      codexClientManager: mocks.codexClientManager,
      requireCurrentModelIdentifier: expect.any(Function),
    }));
    const platformInput = mocks.buildApplicationPlatformRuntime.mock.calls[0]![0];
    await platformInput.requireCurrentModelIdentifier("model-1");
    expect(mocks.requireCurrentModelIdentifier).toHaveBeenCalledWith("model-1");
    expect(mocks.applicationLifecycle.prepareBeforeListen.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.mcpHost.listen.mock.invocationCallOrder[0]!);
    expect(mocks.mcpHost.listen.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.app.listen.mock.invocationCallOrder[0]!);
    expect(mocks.app.listen.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.applicationLifecycle.recoverAfterListen.mock.invocationCallOrder[0]!);
    expect(mocks.applicationLifecycle.recoverAfterListen).toHaveBeenCalledTimes(1);

    await handle.close();
    expect(mocks.processRunSupervisor.close).toHaveBeenCalledTimes(1);
    expect(episodicCatalog.stop).toHaveBeenCalledTimes(1);
    expect(episodicCatalog.stop.mock.invocationCallOrder[0]).toBeLessThan(mocks.processRunSupervisor.close.mock.invocationCallOrder[0]!);
    expect(mocks.mcpHost.close).toHaveBeenCalledTimes(1);
    expect(mocks.app.close.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.processRunSupervisor.close.mock.invocationCallOrder[0]!);
    expect(mocks.processRunSupervisor.close.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.mcpHost.close.mock.invocationCallOrder[0]!);
    expect(mocks.hostDefinitionServices.close).toHaveBeenCalledTimes(1);
    expect(mocks.hostDefinitionServices.close.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.closeSecretVault.mock.invocationCallOrder[0]!);
    expect(mocks.closeSecretVault).toHaveBeenCalledTimes(1);
    expect(mocks.shutdownPrisma).toHaveBeenCalledTimes(1);
  });

  it("marks current-schema failure critical and unwinds Prisma before later phases", async () => {
    mocks.assertTokenUsageCurrentSchema.mockRejectedValueOnce(new Error("missing current table"));

    await expect(startStandaloneApplicationHost(input))
      .rejects.toThrow("Required current token-usage schema is unavailable");

    expect(mocks.configureTokenUsageCapability).toHaveBeenCalledWith(expect.objectContaining({
      kind: "CRITICAL_CURRENT_SCHEMA_FAILURE",
      reason: expect.stringContaining("missing current table"),
    }));
    expect(mocks.initializeSecretVault).not.toHaveBeenCalled();
    expect(mocks.runPending).not.toHaveBeenCalled();
    expect(mocks.rebuildTeamRunCatalog).not.toHaveBeenCalled();
    expect(mocks.shutdownPrisma).toHaveBeenCalledTimes(1);
  });

  it("treats vault initialization failure as fatal and unwinds the started vault and Prisma owners", async () => {
    mocks.initializeSecretVault.mockRejectedValueOnce(new Error("vault unavailable"));

    await expect(startStandaloneApplicationHost(input)).rejects.toThrow("vault unavailable");

    expect(mocks.runPending).not.toHaveBeenCalled();
    expect(mocks.rebuildTeamRunCatalog).not.toHaveBeenCalled();
    expect(mocks.closeSecretVault).toHaveBeenCalledTimes(1);
    expect(mocks.shutdownPrisma).toHaveBeenCalledTimes(1);
  });

  it("treats migration runner failure as fatal before catalog rebuild and unwinds repository owners", async () => {
    mocks.runPending.mockRejectedValueOnce(new Error("migration state unavailable"));

    await expect(startStandaloneApplicationHost(input)).rejects.toThrow("migration state unavailable");

    expect(mocks.rebuildTeamRunCatalog).not.toHaveBeenCalled();
    expect(mocks.resetEventPipeline).not.toHaveBeenCalled();
    expect(mocks.closeSecretVault).toHaveBeenCalledTimes(1);
    expect(mocks.shutdownPrisma).toHaveBeenCalledTimes(1);
  });

  it("keeps token history held back and strict TeamRun admission without blocking a current-schema run", async () => {
    mocks.runPending.mockResolvedValueOnce([
      status(ATTACHMENT_MIGRATION_ID, "SUCCEEDED"),
      status(TOKEN_MIGRATION_ID, "FAILED", { logPath: "/tmp/token.log", errorMessage: "history failed" }),
      status(TEAM_MIGRATION_ID, "FAILED", { logPath: "/tmp/team.log", errorMessage: "legacy package" }),
      status(READABLE_MIGRATION_ID, "SUCCEEDED"),
    ]);
    mocks.capabilityReadiness.mockResolvedValueOnce({ token_usage_history: false, custom_llm_providers: true, node_identity: true, memory_sync: true, application_storage: true });

    const handle = await startStandaloneApplicationHost(input);

    expect(mocks.configureTokenUsageCapability).toHaveBeenLastCalledWith({ kind: "HISTORY_MIGRATION_PENDING" });
    expect(mocks.rebuildTeamRunCatalog).toHaveBeenCalledTimes(1);
    expect(mocks.loggerWarn).toHaveBeenCalledWith(expect.stringContaining(
      "Standalone app-data migration '" + TEAM_MIGRATION_ID + "' is FAILED: legacy package",
    ));
    expect(mocks.app.listen).toHaveBeenCalledTimes(1);

    await handle.close();
  });

  it.each([
    ["missing", []],
    ["running", [status(READABLE_MIGRATION_ID, "RUNNING", { logPath: "/tmp/readable-running.log" })]],
    ["failed", [status(READABLE_MIGRATION_ID, "FAILED", { logPath: "/tmp/readable-failed.log" })]],
  ] as const)(
    "starts with only custom providers held back while readable-provider identity is %s (AC-004)",
    async (_label, statuses) => {
      mocks.runPending.mockResolvedValueOnce([status(ATTACHMENT_MIGRATION_ID, "SUCCEEDED"), ...statuses]);
      mocks.capabilityReadiness.mockResolvedValueOnce({ token_usage_history: true, custom_llm_providers: false, node_identity: true, memory_sync: true, application_storage: true });

      const handle = await startStandaloneApplicationHost(input);

      expect(mocks.rebuildTeamRunCatalog).toHaveBeenCalledTimes(1);
      expect(mocks.buildApplicationPlatformRuntime).toHaveBeenCalledTimes(1);
      expect(mocks.app.listen).toHaveBeenCalledTimes(1);
      await expect(new CustomLlmProviderStore("/tmp/standalone-data/no-such-data").listProviders())
        .rejects.toMatchObject({ code: "CUSTOM_PROVIDERS_MIGRATION_PENDING" });
      await handle.close();
    },
  );

  it("treats catalog rebuild failure as fatal and still unwinds repository resources", async () => {
    mocks.rebuildTeamRunCatalog.mockRejectedValueOnce(new Error("catalog unavailable"));

    await expect(startStandaloneApplicationHost(input)).rejects.toThrow("catalog unavailable");

    expect(mocks.resetEventPipeline).not.toHaveBeenCalled();
    expect(mocks.buildApplicationPlatformRuntime).not.toHaveBeenCalled();
    expect(mocks.closeSecretVault).toHaveBeenCalledTimes(1);
    expect(mocks.shutdownPrisma).toHaveBeenCalledTimes(1);
  });

  it("unwinds the bound definition and Agent Tools owners when general run assembly fails", async () => {
    mocks.createProcessRunSupervisor.mockImplementationOnce(() => {
      throw new Error("general run assembly failed");
    });

    await expect(startStandaloneApplicationHost(input))
      .rejects.toThrow("general run assembly failed");

    expect(mocks.buildApplicationPlatformRuntime).not.toHaveBeenCalled();
    expect(mocks.mcpHost.close).toHaveBeenCalledTimes(1);
    expect(mocks.hostDefinitionServices.close).toHaveBeenCalledTimes(1);
    expect(mocks.stopEventPipeline).toHaveBeenCalledTimes(1);
    expect(mocks.closeSecretVault).toHaveBeenCalledTimes(1);
    expect(mocks.shutdownPrisma).toHaveBeenCalledTimes(1);
  });

  it("autobyteus-80 AR-013: binds its one late application host after the platform build, before recovery, and releases it after the platform stops", async () => {
    type Host = { applicationRunOf: (runId: string) => Promise<unknown> };
    const hostOf = (): Host => (mocks.createProcessRunSupervisor.mock.calls[0] as unknown as [{ applicationHost: Host }])[0].applicationHost;
    const seen: Record<string, unknown> = {};
    mocks.buildApplicationPlatformRuntime.mockImplementationOnce(() => {
      // During the build (the Application profile is attached here) the host is not yet bound.
      seen.duringBuild = hostOf().applicationRunOf("app-run");
      return { lifecycle: mocks.applicationLifecycle, hostManagement: mocks.applicationHostManagement };
    });
    mocks.applicationLifecycle.recoverAfterListen.mockImplementationOnce(async () => {
      seen.duringRecovery = await hostOf().applicationRunOf("app-run");
    });
    mocks.app.close.mockImplementationOnce(async () => {
      // The platform stops with the app's close: still bound while its runs stop.
      seen.duringPlatformStop = await hostOf().applicationRunOf("app-run");
    });
    const handle = await startStandaloneApplicationHost(input);
    await expect(seen.duringBuild).resolves.toBeNull();
    expect(seen.duringRecovery).toEqual({ runId: "app-run", applicationId: "brief-studio" });
    await handle.close();
    expect(seen.duringPlatformStop).toEqual({ runId: "app-run", applicationId: "brief-studio" });
    await expect(hostOf().applicationRunOf("app-run")).resolves.toBeNull();
    // One late host: the same one Workspaces got its visibility from.
    expect(mocks.workspaceManager.useApplicationRunVisibility).toHaveBeenCalledTimes(1);
  });

  it("unwinds general, Agent Tools, and definition owners when application assembly fails", async () => {
    mocks.buildApplicationPlatformRuntime.mockImplementationOnce(() => {
      throw new Error("application assembly failed");
    });

    await expect(startStandaloneApplicationHost(input))
      .rejects.toThrow("application assembly failed");

    expect(mocks.processRunSupervisor.close).toHaveBeenCalledTimes(1);
    expect(mocks.mcpHost.close).toHaveBeenCalledTimes(1);
    expect(mocks.hostDefinitionServices.close).toHaveBeenCalledTimes(1);
    expect(mocks.stopEventPipeline).toHaveBeenCalledTimes(1);
    expect(mocks.closeSecretVault).toHaveBeenCalledTimes(1);
    expect(mocks.shutdownPrisma).toHaveBeenCalledTimes(1);
  });
  it.each(["MISSING", "NOT_RUN", "RUNNING", "FAILED", "SUCCEEDED_WITH_WARNINGS", "SUCCEEDED"])("uses independent package admission for attachment status %s", async (value) => {
    mocks.runPending.mockResolvedValueOnce([...successfulStatuses().filter((entry) => entry.migrationId !== ATTACHMENT_MIGRATION_ID),
      ...(value === "MISSING" ? [] : [{ migrationId: ATTACHMENT_MIGRATION_ID, status: value }])]);
    const host = await startStandaloneApplicationHost(input);
    expect(mocks.rebuildTeamRunCatalog).toHaveBeenCalledTimes(1);
    expect(mocks.rebuildTeamRunCatalog.mock.invocationCallOrder[0]).toBeLessThan(mocks.buildApplicationPlatformRuntime.mock.invocationCallOrder[0]!);
    expect(mocks.app.listen).toHaveBeenCalledTimes(1);
    await host.close();
  });
});
