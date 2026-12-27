import type { AgentMemoryLocationService } from "../../agent-memory/services/agent-memory-location-service.js";
import type { AgentTeamRunManager } from "../../agent-team-execution/services/agent-team-run-manager.js";
import type { TeamRunService } from "../../agent-team-execution/services/team-run-service.js";
import { createApplicationRunRows, type ApplicationRunRows } from "../../run-history/services/application-run-rows.js";
import { PublishedArtifactProjectionService } from "../../run-history/services/published-artifact-projection-service.js";
import type { AgentRunMetadataService } from "../../run-history/services/agent-run-metadata-service.js";
import { AgentRunViewProjectionService } from "../../run-history/services/agent-run-view-projection-service.js";
import { TeamMemberRunViewProjectionService } from "../../run-history/services/team-member-run-view-projection-service.js";
import { PublishedArtifactProjectionStore } from "../../services/published-artifacts/published-artifact-projection-store.js";
import { PublishedArtifactPublicationService } from "../../services/published-artifacts/published-artifact-publication-service.js";
import { PublishedArtifactSnapshotStore } from "../../services/published-artifacts/published-artifact-snapshot-store.js";
import type { WorkspaceManager } from "../../workspaces/workspace-manager.js";
import type { AgentRunService } from "../services/agent-run-service.js";
import type { AgentRunManager } from "../services/agent-run-manager.js";
import type { AgentRunExecutionProfile } from "./agent-run-execution-profile.js";
import type { PeerRunOf } from "../../agent-collaboration/execution/remote/peer-runs.js";
import type { StandaloneAgentRunLifecycleService } from "../services/standalone-agent-run-lifecycle-service.js";
import { createApplicationConversationRuns, type ApplicationConversationRuns } from "./application-conversation-runs.js";

/**
 * The application platform's one input from the process's run machinery (autobyteus-80, SR-005): the process's one run
 * services, managers, publisher and run rows, each narrowed to what the application's execution scope uses. Built by
 * the process run supervisor; the platform constructs no run machinery of its own.
 */
export type ApplicationRunAccess = Readonly<{
  /** The scope's agent run port; `terminateAgentRunAsOwner` because the scope is the owner of its app's runs. */
  agentRuns: Pick<AgentRunService,
    | "createAgentRun" | "resolveInputReadyAgentRun" | "observeAgentRunLifecycle" | "terminateAgentRunAsOwner" | "recordRunTitle"
    | "restoreAgentRun" | "prepareIdleShutdownAsOwner" | "whenSettled">;
  teamRuns: Pick<TeamRunService,
    | "createTeamRun" | "createTeamRunFromRootConfig" | "resolveActiveTeamRun" | "getActiveTeamRun" | "observeTeamRunLifecycle"
    | "terminateTeamRunAsOwner" | "recordRunTitle" | "restoreForInput" | "prepareIdleShutdownAsOwner" | "updateSelections">;
  /** The live runs, for stopping the applications' runs when the platform stops and for the app stream source. */
  agentRunReads: Pick<AgentRunManager, "getActiveRun" | "followRun" | "listActiveRuns" | "terminateAgentRun">;
  teamRunReads: Pick<AgentTeamRunManager, "getActiveTeamRun" | "listActiveTeamRuns" | "terminateTeamRun">;
  /** The process's one artifact publisher: the Application authority's sessions publish through it. */
  publisher: PublishedArtifactPublicationService;
  projections: PublishedArtifactProjectionService;
  memoryLocations: Pick<AgentMemoryLocationService, "resolveTeamMemberLocation">;
  runRows: ApplicationRunRows;
  /** The process's stored-history reads, for an application's conversation read (autobyteus-789). */
  runViews: Readonly<{
    agentViews: Pick<AgentRunViewProjectionService, "getHistory">;
    teamMemberViews: Pick<TeamMemberRunViewProjectionService, "getHistory">;
  }>;
  /** The runtime switch of an application's own agent run (autobyteus-844): the lifecycle's check and switches, in its transition lane. */
  agentRuntimeSwitch: Pick<StandaloneAgentRunLifecycleService,
    "checkInPlaceRuntimeSwitch" | "switchRuntimeInPlace" | "switchBoundRunAsOwner">;
  /** What a conversation's run is now, and the main product's Continue on its failed turn (autobyteus-844). */
  conversationRuns: ApplicationConversationRuns;
  /** Attaches the Application profile to the one `AgentRunManager`; answers its detach. */
  attachApplicationProfile(profile: AgentRunExecutionProfile): () => void;
}>;

/**
 * The process's one artifact publication (autobyteus-80): the publisher every run's tools publish through, and the
 * projection reads over the same stores. Built before the `AgentRunManager` exists (the General MCP authority needs the
 * publisher, and the General profile that authority's sessions), so the manager's profiles are read through `manager()`,
 * called only when an artifact of a run that is no longer live is published.
 */
export const createProcessArtifactPublication = (input: Readonly<{
  activeRuns: Pick<AgentRunManager, "getActiveRun">;
  manager: () => Pick<AgentRunManager, "executionProfile">;
  workspaceManager: WorkspaceManager;
}>) => {
  const projectionStore = new PublishedArtifactProjectionStore();
  const snapshotStore = new PublishedArtifactSnapshotStore();
  return Object.freeze({
    publisher: new PublishedArtifactPublicationService({
      activeRunReader: input.activeRuns,
      profiles: { executionProfile: (kind) => input.manager().executionProfile(kind) },
      workspaceManager: input.workspaceManager,
      projectionStore,
      snapshotStore,
    }),
    projectionsOver: (metadataService: AgentRunMetadataService) => new PublishedArtifactProjectionService({
      activeRunReader: input.activeRuns,
      metadataService,
      projectionStore,
      snapshotStore,
    }),
  });
};

/** The process's stored-history reads over its one memory directory (autobyteus-789), for `ApplicationRunAccess.runViews`. */
const createApplicationRunViews = (memoryDir: string, peerRunOf: PeerRunOf): ApplicationRunAccess["runViews"] => {
  const agentViews = new AgentRunViewProjectionService(memoryDir);
  return Object.freeze({ agentViews,
    teamMemberViews: new TeamMemberRunViewProjectionService({ peerRunOf, memoryDir, agentRunViewProjectionService: agentViews }) });
};

/** The application platform's input, assembled from what the process run supervisor has built. */
export const createApplicationRunAccess = (input: Readonly<{
  memoryDir: string;
  peerRunOf: PeerRunOf;
  publication: ReturnType<typeof createProcessArtifactPublication>;
  agentRunService: AgentRunService;
  teamRunService: TeamRunService;
  agentRunManager: AgentRunManager;
  agentTeamRunManager: AgentTeamRunManager;
  metadata: AgentRunMetadataService;
  memoryLocations: AgentMemoryLocationService;
  lifecycle: ApplicationRunAccess["agentRuntimeSwitch"];
  tree: Parameters<typeof createApplicationRunRows>[0]["tree"];
  agentCatalog: Parameters<typeof createApplicationRunRows>[0]["agentCatalog"];
  teamCatalog: Parameters<typeof createApplicationRunRows>[0]["teamCatalog"];
  claims: Parameters<typeof createApplicationConversationRuns>[0]["claims"];
}>): ApplicationRunAccess => Object.freeze<ApplicationRunAccess>({
  agentRuns: input.agentRunService, teamRuns: input.teamRunService,
  agentRunReads: input.agentRunManager, teamRunReads: input.agentTeamRunManager,
  publisher: input.publication.publisher, projections: input.publication.projectionsOver(input.metadata),
  memoryLocations: input.memoryLocations, runViews: createApplicationRunViews(input.memoryDir, input.peerRunOf),
  runRows: createApplicationRunRows({ memoryDir: input.memoryDir, tree: input.tree,
    agentCatalog: input.agentCatalog, teamCatalog: input.teamCatalog }),
  agentRuntimeSwitch: input.lifecycle,
  conversationRuns: createApplicationConversationRuns({ claims: input.claims, agentRuns: input.agentRunService,
    agentRunManager: input.agentRunManager, teamRuns: input.teamRunService, metadata: input.metadata,
    memoryLocations: input.memoryLocations }),
  attachApplicationProfile: (profile) => input.agentRunManager.attachApplicationProfile(profile),
});
