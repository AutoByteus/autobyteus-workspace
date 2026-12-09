import { AgentConversationActivityInspector } from "../../agent-memory/services/agent-conversation-activity-inspector.js";
import { NO_TEAM_DEFINITION_FOLLOWING } from "../../agent-team-execution/membership/team-membership-planner.js";
import { TeamChangeNoticeSource } from "../../agent-team-execution/membership/team-change-notice-source.js";
import { ConfiguredAgentExecutionFactory } from "../../agent-collaboration/execution/backends/configured-agent-execution-factory.js";
import { APPLICATION_HOST_STANDALONE_RUNS } from "../../agent-execution/services/standalone-run-ports.js";
import { AgentMemoryLocationService } from "../../agent-memory/services/agent-memory-location-service.js";
import { AgentRunMemoryRecorder } from "../../agent-memory/services/agent-run-memory-recorder.js";
import { getDefaultRuntimeSwitchMemory } from "../../agent-memory/services/runtime-switch-recorder.js";
import { readPendingRuntimeHandover } from "../../agent-memory/services/runtime-handover-reader.js";
import { RuntimeHandoverNoticeService } from "../../runtime-handover-notices/services/runtime-handover-notice-service.js";
import { AgentRunPlatformNotices } from "../../agent-execution/domain/agent-run-platform-notices.js";
import { getAgentStreamSequences } from "../../services/agent-streaming/agent-stream-sequence.js";
import { WorkJournalRunUpdater } from "../../agent-work-journal/services/work-journal-run-updater.js";
import { getWorkJournalService } from "../../agent-work-journal/services/work-journal-service.js";
import { AgentRunActivationRegistry } from "../../agent-execution/runtime/agent-run-activation-registry.js";
import { AgentRunIdentityAllocator } from "../../agent-execution/services/agent-run-identity-allocator.js";
import { AgentRunManager } from "../../agent-execution/services/agent-run-manager.js";
import { backendFactoriesOf, type AgentRunExecutionProfile } from "../../agent-execution/runtime/agent-run-execution-profile.js";
import { AgentRunProvisioningService } from "../../agent-execution/services/agent-run-provisioning-service.js";
import { McpServerInstanceManager } from "autobyteus-ts/tools/mcp/server-instance-manager.js";
import { AgentRunResourceManager } from "../../agent-execution/services/agent-run-resource-manager.js";
import { AgentRunProviderInputNormalizer } from "../../agent-execution/input/agent-run-provider-input-normalizer.js";
import { AgentRunService } from "../../agent-execution/services/agent-run-service.js";
import { StandaloneAgentRunLifecycleService } from "../../agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { FlatTeamExecutionFactory } from "../../agent-team-execution/local/flat-team-execution-factory.js";
import { AgentTeamRunManager } from "../../agent-team-execution/services/agent-team-run-manager.js";
import { MemberExecutionContextBuilder } from "../../agent-team-execution/services/member-team-context-builder.js";
import { AgentRunMemoryLocator } from "../../agent-collaboration/execution/services/agent-run-memory-locator.js";
import { TeamRunIdentityAllocator } from "../../agent-team-execution/services/team-run-identity-allocator.js";
import { TeamRunService } from "../../agent-team-execution/services/team-run-service.js";
import type { ScopedAgentToolMcpSessionAuthority } from "../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { ApplicationAgentStreamRuntimeSource } from "../../application-agent-streaming/services/application-agent-stream-runtime-source.js";
import { ApplicationPublishedArtifactRelayService } from "../../application-orchestration/services/application-published-artifact-relay-service.js";
import { AgentRunHistoryCatalogService } from "../../run-history/services/agent-run-history-catalog-service.js";
import { AgentRunMetadataService } from "../../run-history/services/agent-run-metadata-service.js";
import { PublishedArtifactProjectionService } from "../../run-history/services/published-artifact-projection-service.js";
import { createStoredTeamRunExecutionTreeLocationService } from "../../run-history/services/team-run-execution-tree-location-service.js";
import { TeamRunHistoryCatalogService } from "../../run-history/services/team-run-history-catalog-service.js";
import { TeamRunExecutionTreeStore } from "../../run-history/store/team-run-execution-tree-store.js";
import { PublishedArtifactProjectionStore } from "../../services/published-artifacts/published-artifact-projection-store.js";
import { PublishedArtifactPublicationService } from "../../services/published-artifacts/published-artifact-publication-service.js";
import { PublishedArtifactSnapshotStore } from "../../services/published-artifacts/published-artifact-snapshot-store.js";
import { RunFileChangeService } from "../../services/run-file-changes/run-file-change-service.js";
import { TeamCommunicationStore } from "../../services/team-communication/team-communication-store.js";
import { TokenUsageCapability } from "../../token-usage/providers/token-usage-capability.js";
import { ApplicationExecutionShutdownCoordinator } from "./application-execution-shutdown-coordinator.js";
import type { ApplicationExecutionRunRows, ApplicationExecutionScopeBuildInput } from "./application-execution-scope-contracts.js";
import { createApplicationExecutionRunRows } from "./application-execution-run-rows.js";
import { ContextFileLayout } from "../../context-files/store/context-file-layout.js";
import { ContextFileOwnerResolver } from "../../context-files/services/context-file-owner-resolver.js";
import { ContextFileLocalPathResolver } from "../../context-files/services/context-file-local-path-resolver.js";

export type ApplicationExecutionScopeKernel = Readonly<{
  agentRunService: AgentRunService;
  teamRunService: TeamRunService;
  sessionAuthority: ScopedAgentToolMcpSessionAuthority;
  shutdownCoordinator: ApplicationExecutionShutdownCoordinator;
  streamSource: ApplicationAgentStreamRuntimeSource;
  publicationService: PublishedArtifactPublicationService;
  projectionService: PublishedArtifactProjectionService;
  memoryLocationService: AgentMemoryLocationService;
  /** This scope's live agent runs (standalone and Team members), for counting them by runtime. */
  activeAgentRuns: Pick<AgentRunManager, "listActiveRuns" | "getActiveRun">;
  /** This scope's runs' history rows, for Agent activity (autobyteus-732). */
  runRows: ApplicationExecutionRunRows;
  abortConstruction(): void;
}>;

export const buildApplicationExecutionScopeKernel = (
  input: ApplicationExecutionScopeBuildInput,
): ApplicationExecutionScopeKernel => {
  assertBuildInput(input);
  const assembly = input.agentToolMcpSessionAuthorities.begin({
    scopeIdentity: input.scopeIdentity,
  });
  let authority: ScopedAgentToolMcpSessionAuthority | null = null;
  let constructionCloseComplete = false;
  const abortConstruction = (): void => {
    if (constructionCloseComplete) return;
    constructionCloseComplete = true;
    if (authority) authority.close();
    else assembly.abort();
  };

  try {
    const storedTeamLocations =
      createStoredTeamRunExecutionTreeLocationService(input.memoryDir);
    const contextFileOwnerResolver = new ContextFileOwnerResolver({
      memoryDir: input.memoryDir,
      locations: storedTeamLocations,
    });
    const providerInputNormalizer = new AgentRunProviderInputNormalizer(
      new ContextFileLocalPathResolver({
        layout: new ContextFileLayout({
          appDataDir: input.contextFilePathEnvironment.appDataDir,
          memoryDir: input.memoryDir,
        }),
        ownerResolver: contextFileOwnerResolver,
        baseUrl: input.contextFilePathEnvironment.baseUrl,
      }),
    );
    const memoryLocationService = new AgentMemoryLocationService({
      memoryDir: input.memoryDir,
      locationService: storedTeamLocations,
    });
    const runFileChangeService = new RunFileChangeService({
      workspaceManager: input.workspaceManager,
    });
    const relay = new ApplicationPublishedArtifactRelayService({
      bindingReader: input.bindingReader,
      artifactDeliverySink: input.artifactDeliverySink,
    });
    const memoryRecorder = new AgentRunMemoryRecorder();
    // The hand-over notice of a session renewal (autobyteus-599, DEC-007): the scope's only platform notice, wired as the
    // general supervisor wires its notices (input preface and lifecycle observer), so the fresh session's first input has it.
    const platformInputNotices = new AgentRunPlatformNotices([new RuntimeHandoverNoticeService({
      journals: getWorkJournalService(),
      readPending: readPendingRuntimeHandover,
    })]);
    const resourceManager = new AgentRunResourceManager({
      runFileChangeService,
      memoryRecorder,
      streamSequences: getAgentStreamSequences(),
      workJournalUpdater: new WorkJournalRunUpdater({ memoryRecorder, journalService: getWorkJournalService() }),
      mcpServerInstances: McpServerInstanceManager.getInstance(),
      runPasses: input.runPasses,
    });
    const activationRegistry = new AgentRunActivationRegistry(resourceManager);
    const projectionStore = new PublishedArtifactProjectionStore();
    const snapshotStore = new PublishedArtifactSnapshotStore();
    const publicationService = new PublishedArtifactPublicationService({
      activeRunReader: activationRegistry,
      workspaceManager: input.workspaceManager,
      publishedArtifactRelayService: relay,
      projectionStore,
      snapshotStore,
    });
    authority = assembly.complete({
      executionCapabilities: {
        publishedArtifactPublisher: publicationService,
        applicationAgentTools: input.applicationAgentTools,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const providerFactories = input.agentProviderFactoryBuilder
      .createForExecution({
        agentDefinitionService: input.agentDefinitionService,
        agentToolMcpRunSessions: authority.runSessions,
        applicationAgentTools: input.applicationAgentTools,
        // Application runs get no integration access in this step.
        integrationRunAccess: null,
        providerRelayAccess: input.providerRelayAccess,
        peerDiscovery: input.peerDiscovery,
      });
    const applicationProfile: AgentRunExecutionProfile = Object.freeze({
      kind: "application",
      backendFactories: backendFactoriesOf(providerFactories),
      runSessions: authority.runSessions,
      artifactRelay: relay,
      inputPreface: platformInputNotices,
      lifecycleObserver: platformInputNotices,
    });
    // Every run of this scope is an application's run (its record carries the binding), so the manager's General profile
    // is never chosen here; this scope's own manager goes with this builder (autobyteus-80 change sequence step 3).
    const agentRunManager = new AgentRunManager({
      general: { ...applicationProfile, kind: "general" },
      activationRegistry,
      providerInputNormalizer,
      runPasses: input.runPasses,
    });
    agentRunManager.attachApplicationProfile(applicationProfile);
    const metadataService = new AgentRunMetadataService(input.memoryDir);
    const historyCatalogService = new AgentRunHistoryCatalogService(
      input.memoryDir,
      {
        agentDefinitionService: input.agentDefinitionService,
        agentRunManager,
      },
    );
    const agentRunIdentityAllocator = new AgentRunIdentityAllocator({
      agentDefinitionService: input.agentDefinitionService,
    });
    const memberExecutionContextBuilder = new MemberExecutionContextBuilder(
      input.agentTeamDefinitionService,
      input.delegationIndex,
    );
    const memoryLocator = new AgentRunMemoryLocator({ memoryDir: input.memoryDir });
    const activityInspector = new AgentConversationActivityInspector();
    const teamRunManager = new AgentTeamRunManager({
      memoryDir: input.memoryDir,
      modelSelectionValidator: input.modelSelectionValidator,
      delegationIndex: input.delegationIndex,
      remoteChannel: input.remoteChannel,
      receivedFiles: input.receivedFiles,
      viewStreams: input.viewStreams,
      taskRecords: input.taskRecords,
      flatTeamExecutionFactory: new FlatTeamExecutionFactory({
        // G-5: the scope's member agents check their definition, then their stored model, before they start.
        executionFactory: new ConfiguredAgentExecutionFactory({ storedModelChecks: { agentDefinitions: input.agentDefinitionService,
          storedModels: input.modelSelectionValidator } }),
        agentRunManager,
        memoryLocator,
        activityInspector,
        workspaceManager: input.workspaceManager,
      }),
      memberExecutionContextBuilder,
      executionTreeStore: new TeamRunExecutionTreeStore(),
      communicationStore: new TeamCommunicationStore(),
      // An application's team runs are bound to it (`applicationBinding`): they do not follow their Team definition.
      membershipPlanner: NO_TEAM_DEFINITION_FOLLOWING,
      changeNotices: new TeamChangeNoticeSource(),
    });
    const { agentRunService, teamRunService, teamRunHistoryCatalogService } = buildRunServices(input, {
      memoryLocationService,
      activationRegistry,
      publicationService,
      projectionStore,
      snapshotStore,
      agentRunManager,
      teamRunManager,
      metadataService,
      historyCatalogService,
      agentRunIdentityAllocator,
    });
    const kernel = Object.freeze<ApplicationExecutionScopeKernel>({
      agentRunService,
      teamRunService,
      sessionAuthority: authority,
      shutdownCoordinator: new ApplicationExecutionShutdownCoordinator(
        teamRunManager,
        agentRunManager,
      ),
      streamSource: new ApplicationAgentStreamRuntimeSource({
        agentRunManager,
        teamRunManager,
      }),
      publicationService,
      projectionService: new PublishedArtifactProjectionService({
        activeRunReader: activationRegistry,
        metadataService,
        projectionStore,
        snapshotStore,
      }),
      memoryLocationService,
      activeAgentRuns: agentRunManager,
      runRows: createApplicationExecutionRunRows({ memoryDir: input.memoryDir, tree: input.delegationIndex,
        agentCatalog: historyCatalogService, teamCatalog: teamRunHistoryCatalogService }),
      abortConstruction,
    });
    return kernel;
  } catch (error) {
    try {
      abortConstruction();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Application execution scope construction failed.",
      );
    }
    throw error;
  }
};

const buildRunServices = (
  input: ApplicationExecutionScopeBuildInput,
  kernel: {
    memoryLocationService: AgentMemoryLocationService;
    activationRegistry: AgentRunActivationRegistry;
    publicationService: PublishedArtifactPublicationService;
    projectionStore: PublishedArtifactProjectionStore;
    snapshotStore: PublishedArtifactSnapshotStore;
    agentRunManager: AgentRunManager;
    teamRunManager: AgentTeamRunManager;
    metadataService: AgentRunMetadataService;
    historyCatalogService: AgentRunHistoryCatalogService;
    agentRunIdentityAllocator: AgentRunIdentityAllocator;
  },
) => {
  const { metadataService, historyCatalogService, agentRunIdentityAllocator } = kernel;
  const tokenUsageReadiness = new TokenUsageCapability();
  const provisioningService = new AgentRunProvisioningService(
    input.memoryDir,
    {
      agentRunManager: kernel.agentRunManager,
      metadataService,
      historyCatalogService,
      workspaceManager: input.workspaceManager,
      agentRunIdentityAllocator,
    },
  );
  const lifecycleService = new StandaloneAgentRunLifecycleService(
    input.memoryDir,
    {
      storedModelChecks: { agentDefinitions: input.agentDefinitionService, storedModels: input.modelSelectionValidator },
      agentRunManager: kernel.agentRunManager,
      metadataService,
      historyCatalogService,
      workspaceManager: input.workspaceManager,
      tokenUsageReadiness,
      modelSelectionValidator: input.modelSelectionValidator,
      // A lost runtime session renews by the switch steps (autobyteus-599, DS-001, DEC-007), with the notice above; an
      // application run never has a pending runtime switch (`canSwitchRuntime`), so this port serves only renewals here.
      switching: { memory: getDefaultRuntimeSwitchMemory() },
    },
  );
  const teamRunHistoryCatalogService = new TeamRunHistoryCatalogService(
    input.memoryDir,
    { teamRunManager: kernel.teamRunManager },
  );
  const agentRunService = new AgentRunService(input.memoryDir, {
    agentRunManager: kernel.agentRunManager,
    metadataService,
    historyCatalogService,
    workspaceManager: input.workspaceManager,
    agentRunIdentityAllocator,
    provisioningService,
    lifecycleService,
    // Application runs are application-owned, never eligible standalone runs (DR-2).
    standaloneRuns: APPLICATION_HOST_STANDALONE_RUNS,
  });
  const teamRunService = new TeamRunService({
    agentTeamRunManager: kernel.teamRunManager,
    teamDefinitionService: input.agentTeamDefinitionService,
    agentRunIdentityAllocator,
    teamRunIdentityAllocator: new TeamRunIdentityAllocator(),
    teamRunHistoryCatalogService,
    workspaceManager: input.workspaceManager,
    memoryDir: input.memoryDir,
    memoryLocationService: kernel.memoryLocationService,
    tokenUsageReadiness,
    definitionAdmissionService: {
      requireAvailable: async (subjectKind, definitionId) => {
        if (subjectKind !== "agent_team") {
          throw new Error(`Application execution scope does not admit '${subjectKind}' definitions.`);
        }
        const definition = await input.agentTeamDefinitionService.getDefinitionById(definitionId);
        if (!definition) throw new Error(`AgentTeam definition '${definitionId}' is unavailable.`);
        return { status: "available", subjectKind: "agent_team", definitionId, definition } as const;
      },
    },
  });
  return { agentRunService, teamRunService, metadataService, teamRunHistoryCatalogService };
};

const assertBuildInput = (input: ApplicationExecutionScopeBuildInput): void => {
  if (!input || typeof input !== "object") {
    throw new Error("Application execution scope input is required.");
  }
  if (typeof input.scopeIdentity !== "string" || !input.scopeIdentity.trim()) {
    throw new Error("Application execution scope identity is required.");
  }
  if (typeof input.memoryDir !== "string" || !input.memoryDir.trim()) {
    throw new Error("Application execution memory directory is required.");
  }
  if (
    !input.contextFilePathEnvironment
    || typeof input.contextFilePathEnvironment.appDataDir !== "string"
    || !input.contextFilePathEnvironment.appDataDir.trim()
    || typeof input.contextFilePathEnvironment.baseUrl !== "string"
    || !input.contextFilePathEnvironment.baseUrl.trim()
  ) {
    throw new Error("Application execution context-file path environment is required.");
  }
  for (const field of [
    "agentDefinitionService",
    "agentTeamDefinitionService",
    "agentToolMcpSessionAuthorities",
    "agentProviderFactoryBuilder",
    "workspaceManager",
    "bindingReader",
    "artifactDeliverySink",
    "modelSelectionValidator",
    "applicationAgentTools",
  ] as const) {
    if (input[field] == null) {
      throw new Error(`Application execution scope ${field} is required.`);
    }
  }
  if (input.providerRelayAccess === undefined || input.runPasses === undefined
    || (input.providerRelayAccess && !input.runPasses)) {
    throw new Error("Application execution scope providerRelayAccess and runPasses dispositions are required.");
  }
};
