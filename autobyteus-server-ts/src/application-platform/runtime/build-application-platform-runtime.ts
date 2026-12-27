import type { AgentRunPlatformNoticeSource } from "../../agent-execution/domain/agent-run-platform-notices.js";
import type { Writable } from "node:stream";
import type { PeerDiscoveryAccess } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import type { ApplicationRunAccess } from "../../agent-execution/runtime/application-run-access.js";
import type { AppConfig } from "../../config/app-config.js";
import type { AgentDefinitionService } from "../../agent-definition/services/agent-definition-service.js";
import type { AgentTeamDefinitionService } from "../../agent-team-definition/services/agent-team-definition-service.js";
import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import { ApplicationBackendNotificationHub } from "../../application-backend-api-gateway/notifications/application-backend-notification-hub.js";
import { ApplicationBackendApiGatewayService } from "../../application-backend-api-gateway/services/application-backend-api-gateway-service.js";
import { ApplicationBackendWebSocketSessionService } from "../../application-backend-api-gateway/websockets/application-backend-websocket-session-service.js";
import { ApplicationEngineController } from "../../application-engine/services/application-engine-controller.js";
import { ApplicationExecutionEventDispatchQueue } from "../../application-orchestration/services/application-execution-event-dispatch-queue.js";
import { ApplicationPublishedArtifactDeliveryQueue } from "../../application-orchestration/services/application-published-artifact-delivery-queue.js";
import { ApplicationStorageLifecycleService } from "../../application-storage/services/application-storage-lifecycle-service.js";
import { ApplicationFolderStore } from "../../application-storage/stores/application-folder-store.js";
import { ApplicationGlobalPlatformStateStore } from "../../application-storage/stores/application-global-platform-state-store.js";
import { ApplicationPlatformStateStore } from "../../application-storage/stores/application-platform-state-store.js";
import { ApplicationExecutionEventJournalStore } from "../../application-orchestration/stores/application-execution-event-journal-store.js";
import { ApplicationLaunchOverrideStore } from "../../application-orchestration/stores/application-launch-override-store.js";
import { ApplicationRunBindingStore } from "../../application-orchestration/stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../../application-orchestration/stores/application-run-lookup-store.js";
import { ApplicationStopMarks } from "../../application-orchestration/stores/application-stop-marks-store.js";
import { ApplicationLinkTrustStore } from "../../application-orchestration/stores/application-link-trust-store.js";
import { ApplicationLinkTrustService } from "../../application-orchestration/services/application-link-trust-service.js";
import { AgentToolRegistryReadiness } from "../../startup/agent-tool-loader.js";
import { loadAgentCustomizations } from "../../startup/agent-customization-loader.js";
import { loadWorkspaces } from "../../startup/workspace-loader.js";
import { bootstrapBuiltInAgents } from "../../built-in-agents/built-in-agent-bootstrapper.js";
import type { WorkspaceManager } from "../../workspaces/workspace-manager.js";
import { SkillService } from "../../skills/services/skill-service.js";
import { ApplicationAvailabilityStateRegistry } from "./application-availability-state-registry.js";
import { ApplicationCatalogReconciliationService } from "./application-catalog-reconciliation-service.js";
import { ApplicationPlatformLifecycle } from "./application-platform-lifecycle.js";
import type { ApplicationPlatformRuntime } from "./application-platform-runtime.js";
import { createApplicationOrchestrationServices } from "./create-application-orchestration-services.js";
import type { ApplicationRunRemoval } from "../../application-orchestration/services/application-orchestration-host-service.js";
import type { AgentToolMcpSessionAuthorityFactory } from "../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { AgentProviderFactoryBuilder } from "../../agent-execution/providers/agent-provider-factory-builder.js";
import type { ProviderRelayAccess } from "../../credential-proxy/provider-relays/provider-relay-access.js";
import { ApplicationExecutionScope } from "../execution/application-execution-scope.js";
import type { ApplicationExecutionScopeIdentity } from "../execution/application-execution-scope-contracts.js";
import type { RuntimeAvailabilityService } from "../../runtime-management/runtime-availability-service.js";
import type { ModelCatalogService } from "../../llm-management/services/model-catalog-service.js";
import type { ConversationSwitchSources } from "../../model-routing/services/conversation-switch-options.js";
import type { ModelAvailabilityService } from "../../llm-management/services/model-availability-service.js";
import type { LlmProviderService } from "../../llm-management/llm-providers/services/llm-provider-service.js";
import type { CodexAppServerClientManager } from "../../runtime-management/codex/client/codex-app-server-client-manager.js";
import { ApplicationAgentToolCatalog } from "../../application-agent-tools/services/application-agent-tool-catalog.js";
import { ApplicationAgentToolCallLifecycle } from "../../application-agent-tools/services/application-agent-tool-call-lifecycle.js";
import { DeclaredAgentToolPayloadValidator } from "../../declared-agent-tools/declared-agent-tool-payload.js";
import { ApplicationAgentToolWorkerInvoker } from "../../application-agent-tools/services/application-agent-tool-worker-invoker.js";
import { ApplicationAgentToolGateway } from "../../application-agent-tools/services/application-agent-tool-gateway.js";
import { beginApplicationAgentToolCapabilityAssembly } from "../../application-agent-tools/services/application-agent-tool-capability.js";
import { ApplicationConfigurationSecrets } from "../configuration/application-configuration-secrets.js";
import { ApplicationConfigurationService } from "../configuration/application-configuration-service.js";
import { ApplicationConfigurationValueStore } from "../configuration/application-configuration-value-store.js";
import { getSecretVaultRuntime } from "../../secret-management/secret-vault-runtime.js";
import { ApplicationCatalogTransitionService } from "../../application-orchestration/services/application-catalog-transition-service.js";
import type { ApplicationComputerService, ApplicationComputersHost } from "../../application-computers/application-computer-service.js";
import { StudioApplicationComputerService } from "../../application-computers/studio-application-computer-service.js";
import { StandaloneApplicationComputerService } from "../../application-computers/standalone-application-computer-service.js";
import { ApplicationComputerEventRelay } from "../../application-computers/application-computer-event-relay.js";
import {
  ApplicationRequiredExtensionService,
  type ApplicationExtensionsHost,
} from "../required-extensions/application-required-extension-service.js";

export type ApplicationPlatformBuildInput = Readonly<{
  appConfig: AppConfig;
  bundleService: ApplicationBundleService;
  agentDefinitionService: AgentDefinitionService;
  agentTeamDefinitionService: AgentTeamDefinitionService;
  agentToolMcpSessionAuthorities: AgentToolMcpSessionAuthorityFactory;
  agentProviderFactoryBuilder: AgentProviderFactoryBuilder;
  workspaceManager: WorkspaceManager;
  runtimeAvailabilityService: RuntimeAvailabilityService;
  modelCatalogService: ModelCatalogService;
  modelAvailabilityService: ModelAvailabilityService;
  llmProviderService: LlmProviderService;
  codexClientManager: CodexAppServerClientManager;
  requireCurrentModelIdentifier: (modelIdentifier: string) => Promise<void>;
  /**
   * The process's run machinery, from its process run supervisor (autobyteus-80): the platform's applications' runs
   * run there, with the Application profile the platform attaches; the platform builds no run machinery.
   */
  applicationRunAccess: ApplicationRunAccess;
  /** The run history's removal of an application's own runs (autobyteus-80 UC-002), for the orchestration host. */
  applicationRunRemoval: ApplicationRunRemoval;
  /** The host's provider relays for application runs (`null`: the host runs no credential proxy). */
  providerRelayAccess: ProviderRelayAccess | null;
  peerDiscovery: PeerDiscoveryAccess;
  /** What the host adds to the applications' runs: the team change notice, and the studio's usage-limit detector. */
  platformNoticeSources: readonly AgentRunPlatformNoticeSource[];
  selectedApplicationIds?: ReadonlySet<string> | null;
  staticAdapterToolNames: ReadonlySet<string>;
  /** autobyteus-752: Studio's computers (its `ComputerManager`), or none (the standalone host). */
  computers: ApplicationComputersHost;
  /** autobyteus-72: Studio's extensions (its `ExtensionManager`), or none (the standalone host). */
  extensions: ApplicationExtensionsHost;
  /** The host's application run lookup when it built one already (the Studio, for its computers: autobyteus-808); else built here. */
  runLookupStore?: ApplicationRunLookupStore;
  /** autobyteus-810: where each application worker's stderr is also written: the standalone host's `process.stderr`, Studio's `null`. */
  workerStderrEcho: Writable | null;
  /** Where the apps' model pickers and reset times read from, on this host (autobyteus-844). */
  conversationSwitching: ConversationSwitchSources;
}>;

export const buildApplicationPlatformRuntime = (
  input: ApplicationPlatformBuildInput,
): ApplicationPlatformRuntime => {
  const globalPlatformStateStore = new ApplicationGlobalPlatformStateStore(input.appConfig);
  const folderStore = new ApplicationFolderStore({ appConfig: input.appConfig, globalPlatformStateStore });
  const storageLifecycleService = new ApplicationStorageLifecycleService({
    appConfig: input.appConfig,
    applicationBundleService: input.bundleService,
    folderStore,
  });
  const platformStateStore = new ApplicationPlatformStateStore({ storageLifecycleService });
  const availabilityRegistry = new ApplicationAvailabilityStateRegistry();
  const engineController = new ApplicationEngineController();
  const eventDispatchQueue = new ApplicationExecutionEventDispatchQueue();
  const artifactDeliveryQueue = new ApplicationPublishedArtifactDeliveryQueue();
  const runLookupStore = input.runLookupStore ?? new ApplicationRunLookupStore({ globalPlatformStateStore });
  const bindingStore = new ApplicationRunBindingStore({ platformStateStore });
  const studioComputers = input.computers.kind === "studio"
    ? new StudioApplicationComputerService({ computers: input.computers.manager, runLookup: runLookupStore })
    : null;
  const computers: ApplicationComputerService = studioComputers ?? new StandaloneApplicationComputerService();
  const requiredExtensions = new ApplicationRequiredExtensionService({
    applications: input.bundleService,
    host: input.extensions,
  });
  const overrideStore = new ApplicationLaunchOverrideStore({ platformStateStore });
  const journalStore = new ApplicationExecutionEventJournalStore({ platformStateStore });
  const stopMarks = new ApplicationStopMarks({ globalPlatformStateStore });
  const linkTrust = new ApplicationLinkTrustService({
    store: new ApplicationLinkTrustStore({ globalPlatformStateStore }),
    bundleService: input.bundleService,
  });
  // Both hosts initialize the vault runtime before building this one; `requireService()` fails loudly if not.
  const applicationConfiguration = new ApplicationConfigurationService({
    bundleService: input.bundleService,
    store: new ApplicationConfigurationValueStore({ platformStateStore }),
    secrets: new ApplicationConfigurationSecrets(() => getSecretVaultRuntime().requireService()),
  });
  const applicationAgentToolCatalog = new ApplicationAgentToolCatalog();
  const applicationAgentToolCallLifecycle = new ApplicationAgentToolCallLifecycle();
  const applicationAgentToolAssembly = beginApplicationAgentToolCapabilityAssembly(
    applicationAgentToolCatalog,
  );
  const scopeIdentity: ApplicationExecutionScopeIdentity = input.selectedApplicationIds
    ? `application:${Array.from(input.selectedApplicationIds).sort().join(",")}`
    : "application:studio";
  let executionScope: ApplicationExecutionScope;
  try {
    // Attaches the Application profile to the process's manager now, before the lifecycle's binding recovery restores
    // any application's run (autobyteus-80, the attach-before-recovery invariant).
    executionScope = ApplicationExecutionScope.create({
      scopeIdentity,
      runAccess: input.applicationRunAccess,
      agentDefinitionService: input.agentDefinitionService,
      agentToolMcpSessionAuthorities: input.agentToolMcpSessionAuthorities,
      agentProviderFactoryBuilder: input.agentProviderFactoryBuilder,
      providerRelayAccess: input.providerRelayAccess,
      peerDiscovery: input.peerDiscovery,
      platformNoticeSources: input.platformNoticeSources,
      bindingReader: bindingStore,
      artifactDeliverySink: artifactDeliveryQueue,
      applicationAgentTools: applicationAgentToolAssembly.capability,
    });
  } catch (error) {
    applicationAgentToolAssembly.abort();
    throw error;
  }
  try {
    const services = createApplicationOrchestrationServices({
    bundleService: input.bundleService,
    storageLifecycleService,
    platformStateStore,
    availabilityRegistry,
    engineController,
    eventDispatchQueue,
    artifactDeliveryQueue,
    agentDefinitionService: input.agentDefinitionService,
    agentTeamDefinitionService: input.agentTeamDefinitionService,
    runLookupStore,
    bindingStore,
    overrideStore,
    journalStore,
    stopMarks,
    folderStore,
    agentExecution: executionScope.agentExecution,
    teamExecution: executionScope.teamExecution,
    conversationRuns: executionScope.conversationRuns,
    conversationSwitching: input.conversationSwitching,
    streaming: executionScope.streaming,
    artifacts: executionScope.artifacts,
    memory: executionScope.memory,
    history: executionScope.history,
    runRows: executionScope.runRows,
    runRemoval: input.applicationRunRemoval,
    runtimeAvailabilityService: input.runtimeAvailabilityService,
    modelCatalogService: input.modelCatalogService,
    modelAvailabilityService: input.modelAvailabilityService,
    llmProviderService: input.llmProviderService,
    codexClientManager: input.codexClientManager,
    requireCurrentModelIdentifier: input.requireCurrentModelIdentifier,
    skillService: new SkillService({ config: input.appConfig }),
    selectedApplicationIds: input.selectedApplicationIds,
    applicationAgentToolCatalog,
    applicationAgentToolCallLifecycle,
    staticAdapterToolNames: input.staticAdapterToolNames,
    applicationConfiguration,
    computers,
    workerStderrEcho: input.workerStderrEcho,
    });
    if (studioComputers && input.computers.kind === "studio") {
      // Before `computers.start()` (the composition root calls it after this build), so the start sweep is heard (DS-009).
      input.computers.manager.onLifecycle(new ApplicationComputerEventRelay({
        computers: studioComputers,
        startupGate: services.startupGate,
        bindings: bindingStore,
        ingress: services.ingressService,
      }).listener);
    }
    const applicationAgentToolCapability = applicationAgentToolAssembly.complete(
      new ApplicationAgentToolGateway({
        availability: services.availabilityService,
        catalog: applicationAgentToolCatalog,
        ownership: services.runOwnershipService,
        payloadValidator: new DeclaredAgentToolPayloadValidator(),
        lifecycle: applicationAgentToolCallLifecycle,
        workerInvoker: new ApplicationAgentToolWorkerInvoker({
          controller: engineController,
          launcher: services.engineLauncher,
        }),
      }),
    );
    const notificationHub = new ApplicationBackendNotificationHub();
    const backendWebSocketSessionService = new ApplicationBackendWebSocketSessionService({
      engineController,
      engineLauncher: services.engineLauncher,
    });
    const backendGateway = new ApplicationBackendApiGatewayService({
      applicationBundleService: input.bundleService,
      availabilityService: services.availabilityService,
      engineController,
      engineLauncher: services.engineLauncher,
      runControl: services.runControlService,
      notificationHub,
      webSocketSessionService: backendWebSocketSessionService,
    });
    const catalogReconciliation = new ApplicationCatalogReconciliationService({
      platformStateStore,
      availabilityService: services.availabilityService,
    });
    const catalogTransition = new ApplicationCatalogTransitionService({
      bundleService: input.bundleService,
      applicationAgentToolCatalog,
      reentryService: services.reentryService,
      runControl: services.runControlService,
      catalogReconciliation,
      definitionReadiness: services.definitionRuntimeReadiness,
      availabilityService: services.availabilityService,
      storageLifecycleService,
      configuration: applicationConfiguration,
      linkTrust,
      computers,
    });
    const lifecycle = new ApplicationPlatformLifecycle({
      preparation: {
        prepareWorkspaceRuntime: async () => {
          await loadWorkspaces();
          await input.workspaceManager.getOrCreateTempWorkspace();
        },
        prepareAgentCustomizations: async () => loadAgentCustomizations(),
        toolReadiness: new AgentToolRegistryReadiness({
          publishedArtifactPublicationService:
            executionScope.toolReadiness.publishedArtifactPublisher,
        }),
        bootstrapBuiltInAgents: async () => {
          await bootstrapBuiltInAgents({
            agentsDir: input.appConfig.getAgentsDir(),
            agentDefinitionService: input.agentDefinitionService,
          });
        },
        definitionRuntimeReadiness: services.definitionRuntimeReadiness,
      },
      executionReadiness: executionScope.toolReadiness,
      bundleService: input.bundleService,
      storageLifecycleService,
      platformStateStore,
      recoveryService: services.recoveryService,
      availabilityService: services.availabilityService,
      eventDispatchService: services.eventDispatchService,
      startupGate: services.startupGate,
      selectedApplicationIds: input.selectedApplicationIds,
      agentCommunicationService: services.agentCommunicationService,
      backendGateway,
      backendWebSocketSessionService,
      notificationHub,
      runObserverService: services.runObserverService,
      bindingContinuation: services.bindingContinuation,
      artifactDeliveryService: services.artifactDeliveryService,
      engineLauncher: services.engineLauncher,
      executionLifecycle: executionScope.lifecycle,
      streamingService: services.agentStreamingService,
      applicationAgentToolCatalog,
      applicationAgentToolCallLifecycle,
      runControl: services.runControlService,
      applicationAgentToolCapability,
    });

    return Object.freeze({
      lifecycle,
      rest: Object.freeze({
        assets: Object.freeze({
          resolveUiAsset: (applicationId: string, relativePath: string) =>
            input.bundleService.resolveUiAsset(applicationId, relativePath),
          getEntryHtmlRelativePath: async (applicationId: string) =>
            (await input.bundleService.getApplicationById(applicationId))?.entryHtmlRelativePath ?? null,
        }),
        backend: Object.freeze({
          getApplicationEngineStatus: (applicationId: string) =>
            backendGateway.getApplicationEngineStatus(applicationId),
          enterApplication: (applicationId: string) => backendGateway.enterApplication(applicationId),
          stopApplication: (applicationId: string) => backendGateway.stopApplication(applicationId),
          invokeApplicationQuery: backendGateway.invokeApplicationQuery.bind(backendGateway),
          invokeApplicationCommand: backendGateway.invokeApplicationCommand.bind(backendGateway),
          routeApplicationRequest: backendGateway.routeApplicationRequest.bind(backendGateway),
          executeApplicationGraphql: backendGateway.executeApplicationGraphql.bind(backendGateway),
        }),
        availability: Object.freeze({
          reloadAndReenter: catalogTransition.reloadAndReenter
            .bind(catalogTransition),
        }),
        executionResources: Object.freeze({
          getApplicationLaunchConfigurationView: services.orchestrationHostService
            .getApplicationLaunchConfigurationView.bind(services.orchestrationHostService),
          upsertApplicationLaunchOverride: services.orchestrationHostService
            .upsertApplicationLaunchOverride.bind(services.orchestrationHostService),
          removeApplicationLaunchOverride: services.orchestrationHostService
            .removeApplicationLaunchOverride.bind(services.orchestrationHostService),
        }),
        configuration: Object.freeze({
          getView: applicationConfiguration.getView.bind(applicationConfiguration),
          saveChanges: applicationConfiguration.saveChanges.bind(applicationConfiguration),
          saveNonSecretChanges: applicationConfiguration.saveNonSecretChanges.bind(applicationConfiguration),
        }),
        linkSettings: Object.freeze({
          getLinkSettings: linkTrust.getLinkSettings.bind(linkTrust),
          setLinkSettings: linkTrust.setLinkSettings.bind(linkTrust),
        }),
        computers,
        requiredExtensions: Object.freeze({ list: requiredExtensions.list.bind(requiredExtensions) }),
        agentConversations: Object.freeze({
          read: services.agentConversationService.read.bind(services.agentConversationService),
          readWithSwitching: services.agentConversationService.readWithSwitching.bind(services.agentConversationService),
          reopen: services.agentConversationService.reopen.bind(services.agentConversationService),
          interrupt: services.agentConversationService.interrupt.bind(services.agentConversationService),
          switchOptions: services.agentConversationService.switchOptions.bind(services.agentConversationService),
          switchModel: services.agentConversationService.switchModel.bind(services.agentConversationService),
          continueTurn: services.agentConversationService.continueTurn.bind(services.agentConversationService),
        }),
      }),
      realtime: Object.freeze({
        backend: Object.freeze({
          connectApplicationWebSocket: backendGateway.connectApplicationWebSocket
            .bind(backendGateway),
        }),
        notifications: Object.freeze({
          connect: notificationHub.connect.bind(notificationHub),
          disconnect: notificationHub.disconnect.bind(notificationHub),
        }),
        agentCommunication: Object.freeze({
          connect: services.agentCommunicationService.connect
            .bind(services.agentCommunicationService),
        }),
        runningApplications: Object.freeze({
          subscribe: services.runningApplicationsFeed.subscribe.bind(services.runningApplicationsFeed),
        }),
        computers,
      }),
      queries: Object.freeze({
        agentActivity: Object.freeze({
          listActivity: services.agentActivityService.listActivity.bind(services.agentActivityService),
        }),
      }),
      hostManagement: Object.freeze({
        catalogTransition,
        runOwnership: services.runOwnershipService,
        /** The studio's run services stop an application's run through its host (SR-007). */
        applicationRunOf: services.applicationRunOf,
        runOwners: services.runOwners,
      }),
    });
  } catch (error) {
    const cleanupErrors: unknown[] = [];
    try {
      executionScope.abortConstruction();
    } catch (cleanupError) {
      cleanupErrors.push(cleanupError);
    }
    try {
      applicationAgentToolAssembly.abort();
      applicationAgentToolAssembly.capability.close();
    } catch (cleanupError) {
      cleanupErrors.push(cleanupError);
    }
    if (cleanupErrors.length > 0) {
      throw new AggregateError(
        [error, ...cleanupErrors],
        "Application platform runtime construction failed.",
      );
    }
    throw error;
  }
};
