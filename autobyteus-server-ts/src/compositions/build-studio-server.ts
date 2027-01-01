import { composeRuntimeAccountRestart } from "./runtime-account-restart-composition.js";
import { setRuntimeAccounts, RuntimeAccounts } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import { getCollaboratorAdmission } from "../agent-collaboration/collaborators/collaborator-definition-catalog.js";
import { DelegatedAgentStatus } from "../agent-collaboration/execution/task/delegated-agent-status.js";
import { DelegatedRuntimeModel } from "../agent-collaboration/execution/task/delegated-runtime-model.js";
import { setDelegatedAgentServices } from "../agent-tools/delegated-agents/agent-status-contract.js";
import { composeVaultSharing } from "./key-vault-composition.js";
import { installNodeHttpsPort } from "../node-https/node-https-port.js";
import { createCredentialProxyHost, type CredentialProxyHost } from "../credential-proxy/credential-proxy-host.js";
import { TurnFailureClaims } from "../agent-execution/turn-failures/turn-failure-claims.js";
import { AgentMemoryLocationService } from "../agent-memory/services/agent-memory-location-service.js";
import { AgentRunMemoryRecorder } from "../agent-memory/services/agent-run-memory-recorder.js";
import type { ListenAddress } from "../server-addressing/listen-address.js";
import { composeRemoteFiles } from "./remote-files-composition.js";
import { setProcessProviderRelayAccess } from "../credential-proxy/provider-relays/provider-relay-process-access.js";
import { NativeCommandShutdown } from "./native-command-shutdown.js";
import fastify, { LogController, type FastifyInstance } from "fastify";
import { installClientConnectionClose } from "../shutdown/client-connection-close.js";
import multipart from "@fastify/multipart";
import websocket from "@fastify/websocket";
import type { AppConfig } from "../config/app-config.js";
import type { LoggingConfig } from "../config/logging-config.js";
import { getFastifyLoggerOptions } from "../logging/runtime-logger-bootstrap.js";
import { registerHttpAccessLogPolicy } from "../logging/http-access-log-policy.js";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../config/fastify-runtime-config.js";
import { registerMcpGatewayRoutes } from "../api/mcp/mcp-gateway-routes.js";
import { registerRemoteAccessHostGate } from "../api/security/remote-access-host-gate.js";
import { registerNodeAccessPlugin } from "../api/security/node-access-plugin.js";
import { startNodeAccess, type NodeAccess } from "./node-access-composition.js";
import { registerMobileWebStaticRoutes } from "../api/static/mobile-web.js";
import { registerRestRoutes } from "../api/rest/index.js";
import { registerWebsocketRoutes } from "../api/websocket/index.js";
import { registerGraphql } from "../api/graphql/index.js";
import { LocalApplicationInstall } from "../application-packages/services/local-application-install.js";
import { ApplicationPackageRegistryService } from "../application-packages/services/application-package-registry-service.js";
import type { ApplicationPlatformRuntime } from "../application-platform/runtime/application-platform-runtime.js";
import { configureStudioApplicationApiServices } from "../api/graphql/studio-application-api-services.js";
import { createAgentToolsMcpHost, type AgentToolsMcpHost } from "../agent-tools/mcp/agent-tools-mcp-host.js";
import { StudioRunModelConfigService } from "../run-history/services/studio-run-model-config-service.js";
import { createStudioPackageServices } from "./studio-package-services.js";
import { composeStudioRemoteCollaboration, createLateRemoteCollaborationBinding } from "./remote-collaboration-composition.js";
import { createLateApplicationHost } from "./late-application-host.js";
import { composeComputers } from "./computer-composition.js";
import { composeExtensionAgentKits } from "./extension-agent-kits-composition.js";
import { ApplicationGlobalPlatformStateStore } from "../application-storage/stores/application-global-platform-state-store.js";
import { ApplicationRunLookupStore } from "../application-orchestration/stores/application-run-lookup-store.js";
import { createStudioApplicationServices } from "./studio-application-services.js";
import { createCollaborationRootResolver } from "./collaboration-root-resolver.js";
import { composeRunningAgents } from "./running-agents-composition.js";
import { RunOwnAgentsReader } from "../run-history/store/run-own-agents-reader.js";
import { composeCollaboration, composeTaskSide, type Collaboration } from "./collaboration-composition.js";
import { ClosedDelegations } from "../remote-collaboration/inbound/closed-delegations.js";
import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import { createAgentStreamHandler } from "../services/agent-streaming/agent-stream-handler.js";
import { composeRestartResume, type RestartResume } from "./restart-resume-composition.js";
import { RestartReminderService } from "../restart-resume/restart-reminder-service.js";
import { restartReminderRecordPath } from "../restart-resume/restart-reminder-record.js";
import { getStandaloneAgentRunRootManager } from "../standalone-agent-run-root/services/standalone-agent-run-root-manager.js";
import { createProcessRunSupervisor, type ProcessRunSupervisor } from "../agent-execution/runtime/process-run-supervisor.js";
import { createHostDefinitionServices } from "./host-definition-services.js";
import { getWorkspaceManager } from "../workspaces/workspace-manager.js";
import { getModelCatalogService } from "../llm-management/services/model-catalog-service.js";
import { RunModelSelectionService } from "../llm-management/services/run-model-selection-service.js";
import { getModelAvailabilityService } from "../llm-management/services/model-availability-service.js";
import { getCodexAppServerClientManager } from "../runtime-management/codex/client/codex-app-server-client-manager.js";
import { createProcessAgentProviderFactoryBuilder } from "./create-process-agent-provider-factory-builder.js";
import { createContextFilePathEnvironment } from "../context-files/domain/context-file-path-environment.js";
import { getActiveCollaborationRootDirectory } from "../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { composeAgentPackageDefinitionFeed, type AgentPackageDefinitionFeed } from "./agent-package-definition-feed-composition.js";
import { closeStudioProcessResources, stopStudioFileWatchesForProcessExit, type StudioApiHandle } from "./studio-process-resources.js";
import { createPlatformNoticeSources, type PlatformNoticeSources } from "./platform-notice-sources.js";
import { getMcpConfigService } from "../mcp-server-management/services/mcp-config-service.js";
import { getWorkJournalService } from "../agent-work-journal/services/work-journal-service.js";
import { createEpisodicCatalog, releaseProcessEpisodicCatalog, setProcessEpisodicCatalog, type EpisodicCatalog } from "../agent-episodic-catalog/services/episodic-catalog.js";
import { readPendingRuntimeHandover } from "../agent-memory/services/runtime-handover-reader.js";
import { RuntimeSwitchRecorder } from "../agent-memory/services/runtime-switch-recorder.js";
import { RuntimeHandoverNoticeService } from "../runtime-handover-notices/services/runtime-handover-notice-service.js";
import { AgentRunPlatformNotices } from "../agent-execution/domain/agent-run-platform-notices.js";
import { composeUpdateNotifications, type UpdateNotifications } from "./update-notifications-composition.js";
import { composeAgentRuntimeStatus, type AgentRuntimeStatusHandle } from "./agent-runtime-status-composition.js";
import { composeModelRouting } from "./model-routing-composition.js";
import { closeEvaluationInstances, composeEvaluationInstances } from "./evaluation-instance-composition.js";
import { UserActionRequests } from "../user-action-requests/user-action-requests.js";
import { UserActionRequestsFeed } from "../user-action-requests/user-action-requests-feed.js";
import { configureRequestUserAction } from "../agent-tools/user-action/request-user-action-binding.js";
import { composeRunEvents } from "./run-events-composition.js";
import { composeNodeExtensions } from "./extensions-composition.js";
import { composeFileShares } from "./file-shares-composition.js";
import type { FileShares } from "../file-shares/file-shares.js";
import { getNodeIdentityService } from "../remote-access/services/node-identity-service.js";
import { composePrivateNetwork, type PrivateNetwork } from "./private-network-composition.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import { ApplicationPageTokens } from "../application-platform/page-access/application-page-tokens.js";
import { composeFailedTurnContinuation } from "./failed-turn-continuation-composition.js";
import { prepareAgentRuntimeNodeInstalls } from "../runtime-management/agent-runtime-installs/prepare-agent-runtime-node-installs.js";
import { agentRuntimeInstallMode, checksAgentRuntimes } from "../runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";
import { UpdateAutomationSettingsService } from "../update-notifications/services/update-automation-settings-service.js";

export type StudioServer = Readonly<{
  fastify: FastifyInstance;
  agentToolsMcpHost: AgentToolsMcpHost;
  /** The loopback credential proxy for integrations; listened next to the Agent Tools MCP host. */
  credentialProxyHost: CredentialProxyHost;
  applicationRuntime: ApplicationPlatformRuntime;
  packageRegistryService: ApplicationPackageRegistryService;
  /** autobyteus-285: the busy-run recorder (shutdown) and the resumer (startup). */
  restartResume: RestartResume;
  /** Process shutdown only, right before the close: ends the file watches and leaves their OS watches to the exit. */
  stopFileWatchesForProcessExit(): void;
  /** autobyteus-516: the node's extensions; started after listen, stopped with the process resources. */
  extensions: ExtensionManager;
}>;

export const buildStudioServer = async (input: {
  appConfig: AppConfig;
  loggingConfig: LoggingConfig;
  listen?: ListenAddress; // autobyteus-661: `--host`/`--port`; access codes offer only an address listened on
  onCleanupOwnershipTransferred?: (close: () => Promise<void>) => void;
}): Promise<StudioServer> => {
  const runtimeAccounts = new RuntimeAccounts(input.appConfig.getAppDataDir());
  setRuntimeAccounts(runtimeAccounts);
  // autobyteus-344 DS-001: on an image node, the agent runtime shims first on PATH before anything can start one.
  const agentRuntimeNodeInstalls = prepareAgentRuntimeNodeInstalls({
    dataDir: input.appConfig.getAppDataDir(),
    installMode: agentRuntimeInstallMode(),
    isAutomatic: () => UpdateAutomationSettingsService.getInstance().isAutomatic("AGENT_RUNTIME"),
  });
  const nativeShutdown = new NativeCommandShutdown();
  const packages = createStudioPackageServices(input.appConfig);
  const hostDefinitionServices = createHostDefinitionServices({ appConfig: input.appConfig, bundleService: packages.bundleService });
  let agentPackageDefinitionFeed: AgentPackageDefinitionFeed | null = null;
  try {
    agentPackageDefinitionFeed = await composeAgentPackageDefinitionFeed({ definitions: hostDefinitionServices });
  } catch (error) {
    await nativeShutdown.close(async () => { hostDefinitionServices.close(); });
    throw error;
  }
  // Startup logs unavailable definitions; it is never blocked by the agent package definitions (BEH-008).
  try {
    const definitionProblems = (await hostDefinitionServices.definitionAdmissionService.scan())
      .filter((result) => result.status === "unavailable");
    for (const diagnostic of definitionProblems) {
      console.warn(`DEFINITION_ADMISSION_UNAVAILABLE:${diagnostic.subjectKind}:${diagnostic.definitionId ?? "unknown"}:${diagnostic.code}:${diagnostic.definitionPath}`);
    }
  } catch (error) {
    console.warn("DEFINITION_ADMISSION_STARTUP_SCAN_FAILED", error);
  }
  let agentToolsMcpHost: AgentToolsMcpHost | null = null;
  let credentialProxyHost: CredentialProxyHost | null = null;
  let processRunSupervisor: ProcessRunSupervisor | null = null;
  let platformNotices: PlatformNoticeSources | null = null;
  let updateNotifications: UpdateNotifications | null = null;
  let studioApiHandle: StudioApiHandle | null = null;
  let agentRuntimeStatus: AgentRuntimeStatusHandle | null = null;
  let applicationRuntime: ApplicationPlatformRuntime | null = null;
  let releaseDelegatedAgentServices: (() => void) | null = null;
  let releaseApplicationHost: (() => void) | null = null;
  let releaseRemoteCollaboration: (() => Promise<void>) | null = null;
  let collaboration: Collaboration | null = null;
  let nodeAccess: NodeAccess | null = null;
  let releaseModelRouting: (() => void) | null = null;
  let releaseRequests: (() => void) | null = null;
  let releaseRunEvents: (() => void) | null = null;
  let releaseAgentKits: (() => void) | null = null;
  let episodicCatalog: EpisodicCatalog | null = null;
  let extensions: ExtensionManager | null = null;
  let privateNetwork: PrivateNetwork | null = null;
  let processResourcesClosed = false;
  const closeProcessResources = async (): Promise<void> => {
    if (processResourcesClosed) return;
    processResourcesClosed = true;
    releaseApplicationHost?.(); // after the platform stopped (autobyteus-80 AR-013)
    await extensions?.stopAll();
    await privateNetwork?.close();
    await episodicCatalog?.stop();
    if (episodicCatalog) releaseProcessEpisodicCatalog(episodicCatalog);
    await nodeAccess?.close();
    await releaseRemoteCollaboration?.();
    releaseDelegatedAgentServices?.();
    collaboration?.release();
    releaseModelRouting?.();
    releaseRequests?.();
    releaseRunEvents?.();
    await Promise.all([closeEvaluationInstances(), closeStudioProcessResources({
      hostDefinitionServices,
      agentPackageDefinitionFeed,
      agentToolsMcpHost,
      credentialProxyHost,
      processRunSupervisor,
      platformNotices,
      updateNotifications,
      studioApiHandle,
      agentRuntimeStatus,
    }).finally(() => releaseAgentKits?.())]); // kits after the runs have ended; evaluation instances at the same time
  };

  const stopFileWatchesForProcessExit = (): void => stopStudioFileWatchesForProcessExit({ agentPackageDefinitionFeed, platformNotices });
  // The process-shutdown cleanup until the app exists: the process exits after it.
  input.onCleanupOwnershipTransferred?.(() => {
    stopFileWatchesForProcessExit();
    return nativeShutdown.close(async () => {
      try { await applicationRuntime?.lifecycle.stop(); } finally { await closeProcessResources(); }
    });
  });

  try {
    const workspaceManager = getWorkspaceManager();
    const contextFilePathEnvironment = createContextFilePathEnvironment({
      appDataDir: input.appConfig.getAppDataDir(),
      baseUrl: input.appConfig.getBaseUrl(),
    });
    const remote = createLateRemoteCollaborationBinding(); // FU-011: composed below, after the run services; read on use
    const applicationRuns = createLateApplicationHost(workspaceManager); // autobyteus-732: the app runtime is composed after the run services
    // autobyteus-587: the node's received files and the outgoing files of cross-node messages and delegations.
    const files = composeRemoteFiles({ appDataDir: input.appConfig.getAppDataDir(), memoryDir: input.appConfig.getMemoryDir(),
      channel: remote.channel, fileShares: () => nodeFileShares, workspaces: workspaceManager }); // nodeFileShares: composed below
    agentToolsMcpHost = createAgentToolsMcpHost({
      loggingConfig: input.loggingConfig,
      peerDiscovery: remote.discovery,
    });
    const currentCredentialProxyHost = credentialProxyHost = createCredentialProxyHost({
      agentDefinitions: hostDefinitionServices.agentDefinitionService,
      peerRelayClient: remote.peerRelays,
    });
    // Before it listens: the model catalog and runtime availability read it (discovery waits for the listener).
    setProcessProviderRelayAccess(credentialProxyHost.providerRelayAccess);
    const agentProviderFactoryBuilder = createProcessAgentProviderFactoryBuilder({
      workspaceManager, nativeCommandProcessScope: nativeShutdown.scope,
    });
    const modelCatalogService = getModelCatalogService();
    const modelSelectionValidator = new RunModelSelectionService(modelCatalogService, getModelAvailabilityService());
    // autobyteus-461 SR-047 steps 1–2: the Task records, the tree, the run side's records (steps 4–8 follow the run services).
    const taskSide = await composeTaskSide({ appDataDir: input.appConfig.getAppDataDir(), memoryDir: input.appConfig.getMemoryDir() });
    // autobyteus-493: the run services (steps 3–8) tell the episodic catalogs about deletes; they start after step 8.
    const currentEpisodicCatalog = episodicCatalog = createEpisodicCatalog({ memoryDir: input.appConfig.getMemoryDir(),
      journals: getWorkJournalService(), tasks: taskSide.tree });
    // autobyteus-554: the Memory page's explorer reads it per request (set before the HTTP server serves; released at close).
    setProcessEpisodicCatalog(currentEpisodicCatalog);
    // autobyteus-591 DN-5: the runs peers started here and then closed, read once (the remote handlers and the run list use it).
    const closedDelegations = ClosedDelegations.inAppDataDir(input.appConfig.getAppDataDir());
    await closedDelegations.load();
    const requests = await UserActionRequests.load(input.appConfig.getAppDataDir());
    const waitingRuns = new UserActionRequestsFeed({ requests, closedDelegations, tree: taskSide.tree, containers: taskSide.containers });
    // A committed run delete tells the episodic catalogs, and leaves the closed record (ARCH-REV-004 note 1).
    const deletedRuns = { runDeleted: (root: RootExecutionIdentity) => { currentEpisodicCatalog.runDeleted(root); closedDelegations.runDeleted(root); } };
    // Before the notice sources, which subscribe to them; loaded where the extensions are composed, below.
    const agentKits = composeExtensionAgentKits();
    releaseAgentKits = agentKits.release;
    platformNotices = createPlatformNoticeSources({
      extensionAgentKits: agentKits.kits,
      agentDefinitionService: hostDefinitionServices.agentDefinitionService,
      definitionChanges: hostDefinitionServices.agentDefinitionChanges,
      configuredMcpTools: getMcpConfigService().toolChanges, integrationRunAccess: credentialProxyHost.runAccess,
    });
    // autobyteus-448: the pending restart reminders, for the notice slot now and the restart resumer below.
    const restartReminders = new RestartReminderService({ recordPath: restartReminderRecordPath(input.appConfig.getAppDataDir()) });
    // autobyteus-646: the run event hub and the usage-limit detector (a run-lifecycle observer).
    // The process's memory recorder records the runs' traces and their failed turns (autobyteus-83 SR-009); the continuation and
    // Model Routing claim through one claims object over it, so a failure is continued at most once.
    const memoryRecorder = new AgentRunMemoryRecorder();
    const turnFailureClaims = new TurnFailureClaims(memoryRecorder);
    const runEvents = composeRunEvents();
    releaseRunEvents = runEvents.close;
    const runtimeHandoverNotices = new RuntimeHandoverNoticeService({
      journals: getWorkJournalService(),
      readPending: readPendingRuntimeHandover,
    });
    processRunSupervisor = createProcessRunSupervisor({
      memoryDir: input.appConfig.getMemoryDir(),
      memoryRecorder, turnFailureClaims,
      contextFilePathEnvironment,
      agentDefinitionService: hostDefinitionServices.agentDefinitionService,
      agentTeamDefinitionService: hostDefinitionServices.agentTeamDefinitionService,
      agentOrgDefinitionService: hostDefinitionServices.agentOrgDefinitionService,
      definitionAdmissionService: hostDefinitionServices.definitionAdmissionService,
      workspaceManager,
      agentProviderFactoryBuilder,
      agentToolMcpSessionAuthorities: agentToolsMcpHost.sessionAuthorities,
      integrationRunAccess: credentialProxyHost.runAccess,
      providerRelayAccess: credentialProxyHost.providerRelayAccess,
      runPasses: credentialProxyHost.runPasses,
      modelSelectionValidator,
      taskRecords: taskSide.taskRecords, delegationIndex: taskSide.tree, viewStreams: taskSide.viewStreams, episodicCatalog: deletedRuns,
      orgContainers: taskSide.containers,
      // One notice slot: the agent runtime hand-over first (a pending tool list notice must not delay it by one input),
      // then the restart reminder, tool list updates, skill notices and background task notices (one notice per input).
      platformInputNotices: new AgentRunPlatformNotices([runtimeHandoverNotices, restartReminders, ...platformNotices.sources, runEvents.detector, taskSide.agentActivity, requests]),
      definitionChanges: hostDefinitionServices.agentDefinitionChanges, teamChangeNotices: platformNotices.teamChangeNotices,
      runtimeSwitching: { memory: new RuntimeSwitchRecorder() },
      remoteChannel: remote.channel, peerDiscovery: remote.discovery,
      receivedFiles: files.receivedFiles, applicationHost: applicationRuns,
      runsPutAway: runs => requests.runsPutAway(runs),
    });
    // One root resolution for inbound remote messages and restart resume (autobyteus-285 D5).
    const rootResolver = createCollaborationRootResolver({ standaloneRoots: getStandaloneAgentRunRootManager(),
      teamRuns: processRunSupervisor.teamRunService, orgRuns: processRunSupervisor.agentOrgRunService });
    // autobyteus-492: this node's running agents, used by the peer receiver and gateway and by messages between runs.
    const running = composeRunningAgents({ memoryDir: input.appConfig.getMemoryDir(), tempWorkspaceDir: input.appConfig.getTempWorkspaceDir(),
      activeRoots: getActiveCollaborationRootDirectory(), runs: processRunSupervisor, agentDefinitions: hostDefinitionServices.agentDefinitionService });
    const remoteCollaboration = composeStudioRemoteCollaboration({
      appDataDir: input.appConfig.getAppDataDir(), memoryDir: input.appConfig.getMemoryDir(),
      tempWorkspaceDir: input.appConfig.getTempWorkspaceDir(),
      agentRuns: processRunSupervisor.agentRunService,
      teamRuns: processRunSupervisor.teamRunService,
      orgRuns: processRunSupervisor.agentOrgRunService,
      rootResolver,
      running,
      receivedFiles: files.receivedFiles,
      closedDelegations,
      taskResources: taskSide.resources,
      extensions: () => { // composed just below; nothing asks before the node listens
        if (!extensions) throw new Error("The extensions are used before the studio composed them.");
        return extensions.calls;
      },
    });
    // Before the computers (autobyteus-770): they run in the Computer Engine, an extension.
    const nodeExtensions = extensions = composeNodeExtensions(input.appConfig.getAppDataDir(),
      (id) => remoteCollaboration.services.peerExtensions.forExtension(id), async (read) => nodeFileShares.changed(await read()), () => computers.context);
    // autobyteus-834: what core knows about file shares, before any run can start.
    const nodeFileShares: FileShares = composeFileShares({ extensions: nodeExtensions, ownNodeId: () => getNodeIdentityService().getNodeId(),
      workspaces: workspaceManager, dataDir: input.appConfig.getAppDataDir() });
    // autobyteus-834: Off, Update and Remove end the extension's streams, on both nodes.
    nodeExtensions.onStopping(({ id }) => remoteCollaboration.services.endExtensionStreams(id));
    // autobyteus-808 (A-13): the application run lookup, built once, for the computers and the application platform.
    const applicationRunLookup = new ApplicationRunLookupStore({ globalPlatformStateStore: new ApplicationGlobalPlatformStateStore(input.appConfig) });
    const computers = composeComputers({ appDataDir: input.appConfig.getAppDataDir(), remote: remoteCollaboration.services,
      relayOffer: () => currentCredentialProxyHost.relayOffer(), extensions: nodeExtensions, runLookup: applicationRunLookup,
      applicationName: async (applicationId) => (await packages.bundleService.getApplicationById(applicationId))?.name ?? null });
    const unbindRequests = configureRequestUserAction({ requests, computers: computers.manager });
    releaseRequests = () => { waitingRuns.close(); unbindRequests(); };
    // Before any run can start (restart resume and the node's listen come later).
    await agentKits.load({ extensions: nodeExtensions, runLookup: applicationRunLookup, agentDefinitions: hostDefinitionServices.agentDefinitionService });
    releaseRemoteCollaboration = async () => { computers.release(); await remoteCollaboration.release(); };
    remote.bind(remoteCollaboration.services);
    // autobyteus-461 SR-047 steps 4–8: the Task service, delegation and messages between runs, the views' owners, their consumers.
    const currentCollaboration = collaboration = await composeCollaboration({ memoryDir: input.appConfig.getMemoryDir(),
      appDataDir: input.appConfig.getAppDataDir(), taskSide,
      runs: processRunSupervisor, rootResolver, activeRoots: getActiveCollaborationRootDirectory(), remoteChannel: remote.channel, episodicCatalog: deletedRuns,
      outgoingFiles: files.outgoingFiles, running, closedDelegations, waitingRuns, applicationHost: applicationRuns });
    await waitingRuns.start();
    // autobyteus-587 RF-10: the startup sweep of received files no run uses and of uploads abandoned for 24 hours.
    void files.receivedFiles.sweep().catch((error: unknown) =>
      console.warn(`Received files were not swept at startup: ${error instanceof Error ? error.message : String(error)}`));
    currentEpisodicCatalog.start({ taskTitles: currentCollaboration.tasks });
    const pageTokens = new ApplicationPageTokens(); // one per process: a restart makes new application page tokens and phone page passes
    const vaultSharing = composeVaultSharing(input.appConfig.getAppDataDir());
    const restartResume = composeRestartResume({ appDataDir: input.appConfig.getAppDataDir(), rootResolver, tree: taskSide.tree, closedTasks: taskSide.closedTasks,
      orgHistory: processRunSupervisor.agentOrgRunHistoryCatalogService, containers: taskSide.containers, reminders: restartReminders,
      running: running.runningAgents, runFiles: new RunOwnAgentsReader(input.appConfig.getMemoryDir()),
      availability: (folder) => nodeFileShares.availability(folder) });
    const applicationServices = createStudioApplicationServices({
      vaultSharing,
      appConfig: input.appConfig, packages, definitions: hostDefinitionServices, agentToolsMcpHost, agentProviderFactoryBuilder,
      workspaceManager, modelCatalogService, providerRelayAccess: credentialProxyHost.providerRelayAccess,
      applicationRunAccess: processRunSupervisor.applicationRunAccess, platformNoticeSources: [platformNotices.teamChangeNotices, runEvents.detector],
      applicationRunRemoval: currentCollaboration.applicationRunRemoval, remote, computers: computers.manager,
      extensions: nodeExtensions, runLookupStore: applicationRunLookup,
    });
    const currentApplicationRuntime = applicationServices.applicationRuntime;
    applicationRuntime = currentApplicationRuntime;
    const currentNodeAccess = nodeAccess = await startNodeAccess({ vaultSharing: vaultSharing.sharing, certificate: vaultSharing.certificate, appDataDir: input.appConfig.getAppDataDir(), remoteCollaboration: remoteCollaboration.services, listen: input.listen, pageTokens, extensions: nodeExtensions,
      applicationInstall: new LocalApplicationInstall(applicationServices.packageCommandService, currentApplicationRuntime.lifecycle) });
    releaseApplicationHost = applicationRuns.bind(currentApplicationRuntime.hostManagement);
    void computers.manager.start();
    await composeEvaluationInstances({ appConfig: input.appConfig, workspaces: workspaceManager, running: running.runningAgents, containers: taskSide.containers, history: restartResume.history });
    const runModelConfigService = new StudioRunModelConfigService({
      modelSelectionService: modelSelectionValidator,
      applicationRunOwnership: currentApplicationRuntime.hostManagement.runOwnership,
      agentResumeConfigService: processRunSupervisor.agentRunResumeConfigService,
      teamResumeConfigService: processRunSupervisor.teamRunHistoryService,
      agentRunService: processRunSupervisor.agentRunService,
      teamRunService: processRunSupervisor.teamRunService,
      launchSaved: (run) => currentCollaboration.rowChanged(run),
    });
    releaseDelegatedAgentServices = setDelegatedAgentServices({
      status: new DelegatedAgentStatus(currentCollaboration.delegatedRuns, {
        agentRuns: processRunSupervisor.agentRunService, teamRuns: processRunSupervisor.teamRunService,
      }, runModelConfigService, new AgentMemoryLocationService({ memoryDir: input.appConfig.getMemoryDir() }), requests),
      model: new DelegatedRuntimeModel(currentCollaboration.delegatedRuns, runModelConfigService, {
        check: input => getCollaboratorAdmission().choiceCheck.check(input),
      }),
    });
    studioApiHandle = configureStudioApplicationApiServices({
      bundleService: packages.bundleService,
      packageQueries: packages.packageRegistryService,
      packageCommands: applicationServices.packageCommandService,
      applicationListing: applicationServices.applicationListingService, applicationAgentActivity: currentApplicationRuntime.queries.agentActivity,
      agentDefinitionService: hostDefinitionServices.agentDefinitionService,
      agentTeamDefinitionService: hostDefinitionServices.agentTeamDefinitionService,
      agentOrgDefinitionService: hostDefinitionServices.agentOrgDefinitionService,
      agentRunService: processRunSupervisor.agentRunService,
      teamRunService: processRunSupervisor.teamRunService,
      agentOrgRunService: processRunSupervisor.agentOrgRunService,
      definitionAdmissionService: hostDefinitionServices.definitionAdmissionService,
      collaborationRootHistoryService: processRunSupervisor.collaborationRootHistoryService,
      runModelConfigService,
      runTree: currentCollaboration.runTree, delegatedRunAgents: currentCollaboration.delegatedRunAgents,
      runViewStreams: taskSide.viewStreams,
    });
    // A run a live root holds is stopped by that root, any other by the service that starts it.
    const { agentRunService } = processRunSupervisor;
    const accountRestart = composeRuntimeAccountRestart({ accounts: runtimeAccounts, memoryDir: input.appConfig.getMemoryDir(),
      stop: async (runId) => await runEvents.stopAgent(runId) ?? agentRunService.stopForAccountChange(runId),
      running: running.runningAgents, history: restartResume.history, containers: taskSide.containers, waker: restartResume.waker,
      claims: turnFailureClaims });
    agentRuntimeStatus = composeAgentRuntimeStatus({
      restartOutdatedRuns: (kind, askedBy) => accountRestart.restartOutdatedRuns(kind, askedBy),
      codexClientManager: getCodexAppServerClientManager(), nodeInstalls: agentRuntimeNodeInstalls,
    });
    await agentRuntimeStatus.service.discardLeftovers();
    // autobyteus-32: the node's Model Routing (it reads the runtime report composed just above).
    const modelRouting = composeModelRouting({ appDataDir: input.appConfig.getAppDataDir(), memoryDir: input.appConfig.getMemoryDir(),
      modelSelectionValidator });
    releaseModelRouting = modelRouting.close;
    // autobyteus-646/771: what happens at a usage limit (proposals and the switch), once the roots and Model Routing are composed.
    runEvents.startSwitching({ memoryDir: input.appConfig.getMemoryDir(), rootResolver,
      launchChanged: currentCollaboration.rowChanged, turnFailures: turnFailureClaims, agentDefinitions: hostDefinitionServices.agentDefinitionService,
      launchHistory: modelRouting.launchHistory });
    // After the runtime status: the background pass checks and updates the runtimes through it (AR-006).
    updateNotifications = composeUpdateNotifications({
      runtimes: agentRuntimeStatus.service, checksAgentRuntimes: checksAgentRuntimes(),
    });

    const app = fastify({
      logger: getFastifyLoggerOptions(input.loggingConfig),
      logController: new LogController({ disableRequestLogging: true }),
      routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH },
    });
    nativeShutdown.install(app);
    privateNetwork = await composePrivateNetwork({ dataDir: input.appConfig.getAppDataDir(), httpServer: () => app.server, extensions: nodeExtensions,
      remoteCollaboration: remoteCollaboration.services });
    app.addHook("onClose", async () => nativeShutdown.close(async () => {
      try {
        await currentApplicationRuntime.lifecycle.stop();
      } finally {
        await closeProcessResources();
      }
    }));
    try {
      registerHttpAccessLogPolicy(app, {
        mode: input.loggingConfig.httpAccessLogMode,
        includeNoisyRoutes: input.loggingConfig.includeNoisyHttpAccessRoutes,
      });
      // First, so its onRequest hook marks every upgrade: only a marked upgrade's socket is destroyed when a
      // later hook refuses it.
      await app.register(websocket);
      // The node's first request rule: before the MCP gateway hook, CORS preflights and the origin/access hook.
      registerRemoteAccessHostGate(app);
      await registerMcpGatewayRoutes(app, { accessGate: currentNodeAccess.mcpGatewayAccess });
      // The plugin's own file limit is the app's body limit, 1 MiB (`@fastify/multipart` uses `bodyLimit` when no
      // `limits.fileSize` is given). So each multipart route must pass its own `request.file({ limits: { fileSize } })`:
      // the context-file routes pass `CONTEXT_FILE_MULTIPART_FILE_SIZE` (Infinity: no cap), the avatar route 25 MiB.
      await app.register(multipart);
      await registerNodeAccessPlugin(app, currentNodeAccess.gate);
      await registerMobileWebStaticRoutes(app);
      await app.register(
        async (restApp) => registerRestRoutes(restApp, {
          lifecycleReadiness: currentApplicationRuntime.lifecycle,
          application: currentApplicationRuntime.rest,
          nodeAccess: currentNodeAccess, remoteCollaboration: remoteCollaboration.services,
          providerRelayPeerHandler: currentCredentialProxyHost.providerRelayPeerHandler,
          extensions: nodeExtensions, privateNetwork: privateNetwork ?? undefined, pageTokens,
          computers: computers.manager, sharedFolders: computers.sharedFolders, keyVaultPage: applicationServices.keyVaultPage }),
        { prefix: "/rest" },
      );
      // The user's Continue on a failed turn, for the agent, Team and Org streams (autobyteus-83).
      const failedTurns = composeFailedTurnContinuation({ memoryDir: input.appConfig.getMemoryDir(), claims: turnFailureClaims,
        launchChanged: currentCollaboration.rowChanged, standaloneRuns: processRunSupervisor.standaloneRootManager });
      await registerWebsocketRoutes(app, {
        lifecycleReadiness: currentApplicationRuntime.lifecycle, application: currentApplicationRuntime.realtime,
        agentOrgRunService: processRunSupervisor.agentOrgRunService,
        teamRunService: processRunSupervisor.teamRunService, standaloneRoots: processRunSupervisor.standaloneRootManager,
        agentPackageDefinitionChangeHub: agentPackageDefinitionFeed.hub,
        views: currentCollaboration.views, runStatus: currentCollaboration.runStatus, userActionRequests: waitingRuns, pageTokens,
        remoteChannel: remoteCollaboration.services.client,
        agentStreamHandler: createAgentStreamHandler(processRunSupervisor.agentRunCommandCoordinator, applicationRuns.runVisibility, failedTurns.agentStreamCommand),
        failedTurnContinuation: failedTurns.continuation, teamInputTarget: failedTurns.teamInputTarget, unitInputTarget: failedTurns.unitInputTarget,
        applicationRunOwners: applicationRuns.runVisibility, computers: computers.manager,
      });
      await registerGraphql(app, { extensions: nodeExtensions, fileShares: nodeFileShares });
      // Last preClose hook: after the native drain and the WebSocket plugin's client close (AR-003).
      installClientConnectionClose(app);
      installNodeHttpsPort(app, vaultSharing.certificate);
      return Object.freeze({
        fastify: app,
        agentToolsMcpHost,
        credentialProxyHost,
        applicationRuntime: currentApplicationRuntime,
        packageRegistryService: packages.packageRegistryService,
        restartResume,
        stopFileWatchesForProcessExit,
        extensions: nodeExtensions,
      });
    } catch (error) {
      await app.close();
      throw error;
    }
  } catch (error) {
    await nativeShutdown.close(async () => {
      try { await applicationRuntime?.lifecycle.stop(); }
      finally { await closeProcessResources(); }
    });
    throw error;
  }
};
