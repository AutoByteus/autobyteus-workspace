import { setRuntimeAccounts, RuntimeAccounts } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import { testVaultAccessKeyPath } from "autobyteus-ts/secrets/test-shared-vault.js";
import { nodeCertificateDirectory } from "../node-https/node-certificate.js";
import { NativeCommandShutdown } from "../compositions/native-command-shutdown.js";
import { composeStandaloneCredentialProxy, type StandaloneCredentialProxy } from "../compositions/standalone-credential-proxy.js";
import { composeRemoteFiles } from "../compositions/remote-files-composition.js";
import { composeFileShares } from "../compositions/file-shares-composition.js";
import { getNodeIdentityService } from "../remote-access/services/node-identity-service.js";
import { REMOTE_COLLABORATION_OFF_DISCOVERY } from "../agent-tools/agent-discovery/agent-discovery-refusal.js";
import "reflect-metadata";
import type { FastifyInstance } from "fastify";
import { initializePrisma } from "repository_prisma";
import { configureFileToolDeniedPaths } from "autobyteus-ts/tools/file/workspace-path-utils.js";
import { appConfigProvider } from "../config/app-config-provider.js";
import { getLoggingConfigFromEnv } from "../config/logging-config.js";
import {
  initializeRuntimeLoggerBootstrap,
} from "../logging/runtime-logger-bootstrap.js";
import {
  createServerLogger,
  initializeServerAppLogger,
} from "../logging/server-app-logger.js";
import { disableEnvironmentProviderApiKeySource } from "autobyteus-ts/secrets/provider-api-key-resolver.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";
import { getAppDataMigrationRunner } from "../app-data-migrations/app-data-migration-runner.js";
import {
  resetDefaultAgentRunEventPipeline,
  stopDefaultAgentRunEventPipeline,
} from "../agent-execution/events/default-agent-run-event-pipeline.js";
import { buildApplicationPlatformRuntime } from "../application-platform/runtime/build-application-platform-runtime.js";
import { buildStandaloneApplicationServer } from "../compositions/build-standalone-application-server.js";
import {
  resolveStandaloneApplicationHostConfig,
  type StandaloneApplicationHostConfig,
  type StandaloneApplicationHostConfigInput,
} from "./config/standalone-application-host-config.js";
import {
  closeStandaloneDataDir,
  loadStandaloneDataDirConfig,
  migrateStandaloneDatabase,
} from "./standalone-data-dir.js";
import { validateStandaloneApplicationPackage } from "../application-platform/launch-configuration/application-standalone-package-validator.js";
import {
  createAgentToolsMcpHost,
  type AgentToolsMcpHost,
} from "../agent-tools/mcp/agent-tools-mcp-host.js";
import {
  createProcessRunSupervisor,
  type ProcessRunSupervisor,
} from "../agent-execution/runtime/process-run-supervisor.js";
import { assertTokenUsageCurrentSchema } from "../startup/token-usage-current-schema-readiness.js";
import { createContextFilePathEnvironment } from "../context-files/domain/context-file-path-environment.js";
import { configureTokenUsageCapability } from "../token-usage/providers/token-usage-capability.js";
import { applyCapabilityReadiness, markCapabilitiesPending } from "../startup/app-data-capability-readiness.js";
import { bindApplicationMemory } from "../compositions/application-memory-composition.js";
import { RootRunPackageReadinessIndex } from "../run-history/services/root-run-package-readiness-index.js";
import {
  createHostDefinitionServices,
  type HostDefinitionServices,
} from "../compositions/host-definition-services.js";
import { getWorkspaceManager } from "../workspaces/workspace-manager.js";
import { getRuntimeAvailabilityService } from "../runtime-management/runtime-availability-service.js";
import { getModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import { RunModelSelectionService } from "../llm-management/services/run-model-selection-service.js";
import { getModelAvailabilityService } from "../llm-management/services/model-availability-service.js";
import { getLlmProviderService } from "../llm-management/llm-providers/services/llm-provider-service.js";
import { getCodexAppServerClientManager } from "../runtime-management/codex/client/codex-app-server-client-manager.js";
import { LLMFactory } from "autobyteus-ts/llm/llm-factory.js";
import { createProcessAgentProviderFactoryBuilder } from "../compositions/create-process-agent-provider-factory-builder.js";
import { createLateApplicationHost } from "../compositions/late-application-host.js";
import { composeCollaboration, composeTaskSide, type Collaboration } from "../compositions/collaboration-composition.js";
import { NO_WAITING_RUNS } from "../run-history/services/agent-run-history-service.js";
import { NO_CLOSED_DELEGATIONS } from "../remote-collaboration/inbound/closed-delegations.js";
import {
  createEpisodicCatalog, releaseProcessEpisodicCatalog, setProcessEpisodicCatalog, type EpisodicCatalog,
} from "../agent-episodic-catalog/services/episodic-catalog.js";
import { getWorkJournalService } from "../agent-work-journal/services/work-journal-service.js";
import { createCollaborationRootResolver } from "../compositions/collaboration-root-resolver.js";
import { composeRunningAgents } from "../compositions/running-agents-composition.js";
import { getActiveCollaborationRootDirectory } from "../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { createPlatformNoticeSources, type PlatformNoticeSources } from "../compositions/platform-notice-sources.js";
import { NO_CONFIGURED_MCP_TOOL_CHANGES } from "../mcp-server-management/services/configured-mcp-tool-change-signal.js";
import { setProcessExtensionAgentKits } from "../extensions/agent-kits/extension-agent-kits-process-binding.js";
import { NO_EXTENSION_AGENT_KITS } from "../extensions/agent-kits/extension-agent-kits.js";
import { AgentRunPlatformNotices } from "../agent-execution/domain/agent-run-platform-notices.js";
import { readPendingRuntimeHandover } from "../agent-memory/services/runtime-handover-reader.js";
import { RuntimeSwitchRecorder } from "../agent-memory/services/runtime-switch-recorder.js";
import { RuntimeHandoverNoticeService } from "../runtime-handover-notices/services/runtime-handover-notice-service.js";
import { AgentRunMemoryRecorder } from "../agent-memory/services/agent-run-memory-recorder.js";
import { TurnFailureClaims } from "../agent-execution/turn-failures/turn-failure-claims.js";
import { standaloneConversationSwitchSources } from "../compositions/conversation-switch-sources-composition.js";

const logger = createServerLogger("standalone.application-host");

export type StandaloneApplicationHostHandle = Readonly<{
  config: StandaloneApplicationHostConfig;
  applicationId: string;
  url: string;
  close: () => Promise<void>;
}>;

type StandaloneProcessResources = Readonly<{
  appConfig: ReturnType<typeof appConfigProvider.initialize>;
  loggingConfig: ReturnType<typeof getLoggingConfigFromEnv>;
  close: () => Promise<void>;
}>;

const initializeStandaloneProcessResources = async (
  config: StandaloneApplicationHostConfig,
): Promise<StandaloneProcessResources> => {
  // The host owns its vault: autobyteus-ts must never read AUTOBYTEUS_TEST_VAULT itself here.
  disableEnvironmentProviderApiKeySource();
  let prismaInitializationStarted = false;
  let vaultInitializationStarted = false;
  try {
    // The host's order (design case 39): Part 1, logging, Part 2, file-tool paths, Prisma, token usage, vault, app data.
    const appConfig = await loadStandaloneDataDirConfig(config);
    const loggingConfig = getLoggingConfigFromEnv(process.env);
    setRuntimeAccounts(new RuntimeAccounts(appConfig.getAppDataDir()));
    initializeRuntimeLoggerBootstrap({
      logsDir: appConfig.getLogsDir(),
      loggingConfig,
    });
    initializeServerAppLogger(loggingConfig);
    const { databaseLocation, vaultSource } = migrateStandaloneDatabase(appConfig);
    configureFileToolDeniedPaths([
      databaseLocation.databasePath,
      databaseLocation.rootKeyPath,
      `${databaseLocation.databasePath}-wal`,
      `${databaseLocation.databasePath}-shm`,
      `${databaseLocation.databasePath}-journal`,
      nodeCertificateDirectory(appConfig.getAppDataDir()),
      testVaultAccessKeyPath(),
    ]);
    prismaInitializationStarted = true;
    await initializePrisma({ datasourceUrl: databaseLocation.databaseUrl });
    try {
      await assertTokenUsageCurrentSchema();
      markCapabilitiesPending();
    } catch (error) {
      const reason = `Required current token-usage schema is unavailable: ${String(error)}`;
      configureTokenUsageCapability({
        kind: "CRITICAL_CURRENT_SCHEMA_FAILURE",
        reason,
      });
      throw new Error(reason, { cause: error });
    }
    vaultInitializationStarted = true;
    await getSecretVaultRuntime().initialize(vaultSource);
    const runner = getAppDataMigrationRunner();
    const statuses = await runner.runPending();
    for (const migration of statuses) {
      if (migration.status === "FAILED" || migration.status === "RUNNING") {
        logger.warn(
          `Standalone app-data migration '${migration.migrationId}' is ${migration.status}: `
          + `${migration.errorMessage ?? "no detail"}`,
        );
      }
    }
    applyCapabilityReadiness(await runner.capabilityReadiness());
    bindApplicationMemory(appConfig);
    await new RootRunPackageReadinessIndex(appConfig.getMemoryDir()).rebuild();
    let closePromise: Promise<void> | null = null;
    return {
      appConfig,
      loggingConfig,
      close: () => {
        closePromise ??= closeStandaloneDataDir({
          vaultInitializationStarted,
          prismaInitializationStarted,
        });
        return closePromise;
      },
    };
  } catch (error) {
    await closeStandaloneDataDir({
      vaultInitializationStarted,
      prismaInitializationStarted,
    });
    throw error;
  }
};

export const startStandaloneApplicationHost = async (
  input: StandaloneApplicationHostConfigInput,
): Promise<StandaloneApplicationHostHandle> => {
  const config = resolveStandaloneApplicationHostConfig(input);
  const validatedPackage = await validateStandaloneApplicationPackage({
    packageRoot: config.packageRoot,
    localApplicationId: config.localApplicationId,
  });
  const nativeShutdown = new NativeCommandShutdown();
  let app: FastifyInstance | null = null;
  let processResources: StandaloneProcessResources | null = null;
  let agentToolsMcpHost: AgentToolsMcpHost | null = null;
  let credentialProxy: StandaloneCredentialProxy | null = null;
  /** After the runs ended: what resolved their extensions' tools, and the local servers they called. */
  const closeRunServers = async (): Promise<void> => {
    setProcessExtensionAgentKits(null);
    try {
      await credentialProxy?.close();
    } finally {
      await agentToolsMcpHost?.close();
    }
  };
  let releaseApplicationHost: (() => void) | null = null;
  let processRunSupervisor:
    ProcessRunSupervisor | null = null;
  let platformNotices: PlatformNoticeSources | null = null;
  let collaboration: Collaboration | null = null;
  let episodicCatalog: EpisodicCatalog | null = null;
  let hostDefinitionServices: HostDefinitionServices | null = null;
  try {
    processResources = await initializeStandaloneProcessResources(config);
    await resetDefaultAgentRunEventPipeline();
    const { selection, bundleService } = validatedPackage;
    hostDefinitionServices = createHostDefinitionServices({
      appConfig: processResources.appConfig,
      bundleService,
    });
    const definitionProblems = (await hostDefinitionServices.definitionAdmissionService.scan())
      .filter((result) => result.status === "unavailable");
    for (const diagnostic of definitionProblems) {
      console.warn(`DEFINITION_ADMISSION_UNAVAILABLE:${diagnostic.subjectKind}:${diagnostic.definitionId ?? "unknown"}:${diagnostic.code}:${diagnostic.definitionPath}`);
    }
    const workspaceManager = getWorkspaceManager();
    // autobyteus-834: this host has no extensions, so it has no file shares.
    const fileShares = composeFileShares({ extensions: null, ownNodeId: () => getNodeIdentityService().getNodeId(),
      workspaces: workspaceManager, dataDir: processResources.appConfig.getAppDataDir() });
    // autobyteus-587: this host has no peers, so its roots' file transfer refuses any file (its channel answers null).
    const files = composeRemoteFiles({ appDataDir: processResources.appConfig.getAppDataDir(),
      memoryDir: processResources.appConfig.getMemoryDir(), channel: () => null, fileShares: () => fileShares,
      workspaces: workspaceManager });
    const contextFilePathEnvironment = createContextFilePathEnvironment({
      appDataDir: processResources.appConfig.getAppDataDir(),
      baseUrl: processResources.appConfig.getBaseUrl(),
    });
    agentToolsMcpHost = createAgentToolsMcpHost({
      // This host composes no remote collaboration (autobyteus-500 FU-011: an explicit value, not a missing binding).
      peerDiscovery: () => REMOTE_COLLABORATION_OFF_DISCOVERY,
      loggingConfig: processResources.loggingConfig,
    });
    // Before it listens, as in the studio: the model catalog and the runtimes' launches read its provider relays.
    const currentCredentialProxy = credentialProxy = composeStandaloneCredentialProxy();
    const agentProviderFactoryBuilder = createProcessAgentProviderFactoryBuilder({
      workspaceManager, nativeCommandProcessScope: nativeShutdown.scope,
    });
    const modelCatalogService = getModelCatalogService();
    const modelSelectionValidator = new RunModelSelectionService(modelCatalogService, getModelAvailabilityService());
    // The application platform's answers for the run services, run history and Workspaces, as in the studio (autobyteus-80
    // AR-010, AR-013): bound to the platform once it is built, released when the host closes.
    const applicationHost = createLateApplicationHost(workspaceManager);
    // autobyteus-461 SR-047, SR-052: the same composition steps as the studio. Steps 1–2 here; 4–8 after the run services.
    const taskSide = await composeTaskSide({ appDataDir: processResources.appConfig.getAppDataDir(), memoryDir: processResources.appConfig.getMemoryDir() });
    // autobyteus-493: the episodic catalogs of this host's own memory folder, as in the studio (started after step 8).
    const currentEpisodicCatalog = episodicCatalog = createEpisodicCatalog({ memoryDir: processResources.appConfig.getMemoryDir(),
      journals: getWorkJournalService(), tasks: taskSide.tree });
    // autobyteus-554: the Memory page's explorer reads it per request (set before the HTTP server serves; released at close).
    setProcessEpisodicCatalog(currentEpisodicCatalog);
    // This host has no extensions: an agent with ticks gets none of their tools and skills.
    setProcessExtensionAgentKits(NO_EXTENSION_AGENT_KITS);
    platformNotices = createPlatformNoticeSources({
      extensionAgentKits: NO_EXTENSION_AGENT_KITS,
      agentDefinitionService: hostDefinitionServices.agentDefinitionService,
      definitionChanges: hostDefinitionServices.agentDefinitionChanges,
      // This host registers no configured MCP tools: they are always settled and never change.
      configuredMcpTools: NO_CONFIGURED_MCP_TOOL_CHANGES,
      // This host's runs use no integration.
      integrationRunAccess: null,
    });
    // Application runs record their failed turns too (autobyteus-83); the application continues them (autobyteus-844).
    const memoryRecorder = new AgentRunMemoryRecorder();
    processRunSupervisor =
      createProcessRunSupervisor({
        memoryDir: processResources.appConfig.getMemoryDir(),
        memoryRecorder, turnFailureClaims: new TurnFailureClaims(memoryRecorder),
        contextFilePathEnvironment,
        agentDefinitionService: hostDefinitionServices.agentDefinitionService,
        agentTeamDefinitionService: hostDefinitionServices.agentTeamDefinitionService,
        agentOrgDefinitionService: hostDefinitionServices.agentOrgDefinitionService,
        definitionAdmissionService: hostDefinitionServices.definitionAdmissionService,
        workspaceManager,
        agentProviderFactoryBuilder,
        integrationRunAccess: null,
        providerRelayAccess: currentCredentialProxy.providerRelayAccess,
        runPasses: currentCredentialProxy.runPasses,
        agentToolMcpSessionAuthorities: agentToolsMcpHost.sessionAuthorities,
        modelSelectionValidator,
        taskRecords: taskSide.taskRecords,
        delegationIndex: taskSide.tree, viewStreams: taskSide.viewStreams,
        episodicCatalog: currentEpisodicCatalog,
        // One notice slot, as the studio orders it: the agent runtime hand-over first (a session renewal's notice must not wait
        // one input; autobyteus-599, DEC-007), then tool list updates, skill notices and background task notices.
        platformInputNotices: new AgentRunPlatformNotices([
          new RuntimeHandoverNoticeService({ journals: getWorkJournalService(), readPending: readPendingRuntimeHandover }),
          ...platformNotices.sources, taskSide.agentActivity,
        ]),
        definitionChanges: hostDefinitionServices.agentDefinitionChanges, teamChangeNotices: platformNotices.teamChangeNotices,
        // The fresh-session steps of a session renewal and of the application's runtime switch (autobyteus-844).
        runtimeSwitching: { memory: new RuntimeSwitchRecorder() },
        // No peer nodes on this host (ARCH-REV-027; autobyteus-500 FU-011): its file transfer refuses any file.
        remoteChannel: () => null,
        peerDiscovery: () => REMOTE_COLLABORATION_OFF_DISCOVERY,
        receivedFiles: files.receivedFiles, applicationHost,
        runsPutAway: async () => {}, // Application agents cannot ask the user.
      });
    collaboration = await composeCollaboration({ appDataDir: processResources.appConfig.getAppDataDir(),
      memoryDir: processResources.appConfig.getMemoryDir(), taskSide, runs: processRunSupervisor,
      rootResolver: createCollaborationRootResolver({ standaloneRoots: processRunSupervisor.standaloneRootManager,
        teamRuns: processRunSupervisor.teamRunService, orgRuns: processRunSupervisor.agentOrgRunService }),
      activeRoots: getActiveCollaborationRootDirectory(),
      // This host has no peer nodes (ARCH-REV-027: its real equivalent, as at base), so no peer closed a run of it.
      remoteChannel: () => null, closedDelegations: NO_CLOSED_DELEGATIONS, waitingRuns: NO_WAITING_RUNS,
      outgoingFiles: files.outgoingFiles,
      episodicCatalog: currentEpisodicCatalog, applicationHost,
      // autobyteus-492: this node's running agents (messages by run ID and list_running_agents).
      running: composeRunningAgents({ memoryDir: processResources.appConfig.getMemoryDir(), tempWorkspaceDir: processResources.appConfig.getTempWorkspaceDir(),
        activeRoots: getActiveCollaborationRootDirectory(), runs: processRunSupervisor, agentDefinitions: hostDefinitionServices.agentDefinitionService }) });
    currentEpisodicCatalog.start({ taskTitles: collaboration.tasks });
    const applicationRuntime = buildApplicationPlatformRuntime({
      appConfig: processResources.appConfig,
      applicationRunAccess: processRunSupervisor.applicationRunAccess,
      applicationRunRemoval: collaboration.applicationRunRemoval,
      bundleService,
      agentDefinitionService: hostDefinitionServices.agentDefinitionService,
      agentTeamDefinitionService: hostDefinitionServices.agentTeamDefinitionService,
      agentToolMcpSessionAuthorities: agentToolsMcpHost.sessionAuthorities,
      agentProviderFactoryBuilder,
      workspaceManager,
      runtimeAvailabilityService: getRuntimeAvailabilityService(),
      modelCatalogService,
      providerRelayAccess: currentCredentialProxy.providerRelayAccess,
      // No peer nodes on this host (autobyteus-500 FU-011).
      peerDiscovery: () => REMOTE_COLLABORATION_OFF_DISCOVERY,
      // No Model Routing on this host: its applications' runs stop at a usage limit as before autobyteus-646.
      platformNoticeSources: [platformNotices.teamChangeNotices],
      modelAvailabilityService: getModelAvailabilityService(),
      llmProviderService: getLlmProviderService(),
      codexClientManager: getCodexAppServerClientManager(),
      requireCurrentModelIdentifier: (modelIdentifier) =>
        LLMFactory.requireCurrentModelIdentifier(modelIdentifier),
      reservedToolNames: agentToolsMcpHost.reservedToolNames,
      selectedApplicationIds: new Set([selection.applicationId]),
      // Computers need AutoByteus Studio (autobyteus-752, DS-008).
      computers: { kind: "standalone" },
      extensions: { kind: "standalone" },
      // The host's stderr is the `dev`/`start` terminal: a handler's stack shows there (autobyteus-810, DS-005).
      workerStderrEcho: process.stderr,
      conversationSwitching: standaloneConversationSwitchSources({
        codexClientManager: getCodexAppServerClientManager(), memoryDir: processResources.appConfig.getMemoryDir(),
      }),
    });
    releaseApplicationHost = applicationHost.bind(applicationRuntime.hostManagement);
    app = await buildStandaloneApplicationServer({
      selection,
      applicationRuntime,
      loggingConfig: processResources.loggingConfig,
    });
    nativeShutdown.install(app);
    await applicationRuntime.lifecycle.prepareBeforeListen();
    await agentToolsMcpHost.listen();
    await currentCredentialProxy.listen();
    const url = await app.listen({ host: config.host, port: config.port });
    await applicationRuntime.lifecycle.recoverAfterListen();

    let closePromise: Promise<void> | null = null;
    const close = (): Promise<void> => {
      closePromise ??= nativeShutdown.close(async () => {
        try {
          await app!.close();
        } finally {
          // After the platform stopped (with the app's close): no run or folder is an application's any more.
          releaseApplicationHost?.();
          // Platform notices stop first, so none go out while runs stop.
          await platformNotices?.close();
          await episodicCatalog?.stop();
          if (episodicCatalog) releaseProcessEpisodicCatalog(episodicCatalog);
          // Reverse order: steps 8 … 4, then the run services.
          collaboration?.release();
          try {
            await processRunSupervisor!.close();
          } finally {
            try {
              await closeRunServers();
            } finally {
              try {
                await stopDefaultAgentRunEventPipeline();
              } finally {
                try {
                  hostDefinitionServices!.close();
                } finally {
                  await processResources!.close();
                }
              }
            }
          }
        }
      });
      return closePromise;
    };
    return Object.freeze({
      config,
      applicationId: selection.applicationId,
      url: url.replace(/\/$/, ""),
      close,
    });
  } catch (error) {
    await nativeShutdown.close(async () => {
    try {
      if (app) {
        await app.close();
      }
    } finally {
      releaseApplicationHost?.();
      await platformNotices?.close();
      await episodicCatalog?.stop();
      if (episodicCatalog) releaseProcessEpisodicCatalog(episodicCatalog);
      collaboration?.release();
      if (processResources) {
        try {
          await processRunSupervisor?.close();
        } finally {
          try {
            await closeRunServers();
          } finally {
            try {
              await stopDefaultAgentRunEventPipeline();
            } finally {
              try {
                hostDefinitionServices?.close();
              } finally {
                await processResources.close();
              }
            }
          }
        }
      }
    }
    });
    throw error;
  }
};
