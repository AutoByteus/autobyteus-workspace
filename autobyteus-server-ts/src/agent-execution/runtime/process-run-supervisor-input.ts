import type { OrgContainerDirectory } from "../../agent-org-execution/container/org-container-directory.js";
import type { RunViewStreams } from "../../agent-collaboration/delegation/run-view-stream.js";
import type { ReceivedFilesPlacement } from "../../agent-collaboration/execution/remote/transferred-files.js";
import type { RemoteRunChannelAccess } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import type { PeerDiscoveryAccess } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import type { IntegrationRunAccess } from "../../credential-proxy/integration-run-access.js";
import type { ProviderRelayAccess } from "../../credential-proxy/provider-relays/provider-relay-access.js";
import type { RunPassRevocation } from "../../credential-proxy/run-pass-revocation.js";
import type { AgentDefinitionService } from "../../agent-definition/services/agent-definition-service.js";
import type { AgentTeamDefinitionService } from "../../agent-team-definition/services/agent-team-definition-service.js";
import type { AgentOrgDefinitionService } from "../../agent-org-definition/services/agent-org-definition-service.js";
import type { AgentProviderFactoryBuilder } from "../providers/agent-provider-factory-builder.js";
import type { AgentToolMcpSessionAuthorityFactory } from "../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { ContextFilePathEnvironment } from "../../context-files/domain/context-file-path-environment.js";
import type { WorkspaceManager } from "../../workspaces/workspace-manager.js";
import type { RunModelSelectionValidator, RunModelSelectionService } from "../../llm-management/services/run-model-selection-service.js";
import type { DefinitionAdmissionService } from "../../collaboration-definition-admission/services/definition-admission-service.js";
import type { RunTaskRecords } from "../../agent-collaboration/execution/task/task-execution-resource-port.js";
import type { RuntimeSwitching } from "../domain/runtime-switch-memory-port.js";
import type { AgentRunInputPreface } from "../domain/agent-run-input-preface.js";
import type { AgentRunLifecycleObserver } from "../domain/agent-run-lifecycle-observer.js";
import type { EpisodicCatalog } from "../../agent-episodic-catalog/services/episodic-catalog.js";
import type { AgentDefinitionChangeSignal } from "../../agent-definition/services/agent-definition-change-signal.js";
import type { TeamChangeNoticeSource } from "../../agent-team-execution/membership/team-change-notice-source.js";
import type { ApplicationRunOf } from "../../runtime-management/domain/application-owned-run.js";
import type { RunsPutAway } from "../../run-history/services/delegated-work-guard.js";
import type { ApplicationRunVisibility } from "../../run-history/services/application-run-visibility.js";
import type { AgentRunMemoryRecorder } from "../../agent-memory/services/agent-run-memory-recorder.js";
import type { TurnFailureClaims } from "../turn-failures/turn-failure-claims.js";

/** What the host composition gives the process run supervisor: its definitions, owners and dispositions. */
export type ProcessRunSupervisorInput = Readonly<{
  memoryDir: string;
  /** The process's memory recorder (autobyteus-83 SR-009): it records the runs' failed turns too, and the composition shares it with the continuation's claims. */
  memoryRecorder: AgentRunMemoryRecorder;
  /** The process's one claim per failed turn over `memoryRecorder`: an application's Continue claims through it too (autobyteus-844). */
  turnFailureClaims: TurnFailureClaims;
  contextFilePathEnvironment: ContextFilePathEnvironment;
  agentDefinitionService: AgentDefinitionService;
  agentTeamDefinitionService: AgentTeamDefinitionService;
  agentOrgDefinitionService: AgentOrgDefinitionService;
  definitionAdmissionService: DefinitionAdmissionService;
  workspaceManager: WorkspaceManager;
  agentProviderFactoryBuilder: AgentProviderFactoryBuilder;
  /**
   * The host's Agent Tools MCP session authorities: the supervisor completes the General one ("general-process") with
   * the process's one artifact publisher, and closes it with the process (autobyteus-80).
   */
  agentToolMcpSessionAuthorities: AgentToolMcpSessionAuthorityFactory;
  /**
   * The studio's credential proxy: runs of allowed agents get its variables; their passes end at release. `null`
   * (the standalone application host): its runs get no integration access in this step.
   */
  integrationRunAccess: IntegrationRunAccess | null;
  /** The studio's provider relays for runtimes that call their model through one (`null`: no credential proxy here). */
  providerRelayAccess: ProviderRelayAccess | null;
  /** Ends a run's pass at release and on a failed activation; from the same proxy host, non-null whenever an access is. */
  runPasses: RunPassRevocation | null;
  /** The host's channel to peer nodes, for its roots (autobyteus-500 FU-011): the studio's; `() => null` elsewhere. */
  remoteChannel: RemoteRunChannelAccess;
  /**
   * The node's received files (autobyteus-587): placed by its roots into their agents' folders, and swept after a run's
   * history is deleted (RF-10).
   */
  receivedFiles: ReceivedFilesPlacement & Readonly<{ sweep(): Promise<void> }>;
  runsPutAway: RunsPutAway;
  /** The host's discovery for the discovery tools (autobyteus-500 FU-011). */
  peerDiscovery: PeerDiscoveryAccess;
  /**
   * The host's late application host (autobyteus-732, autobyteus-80 AR-010): an installed application's run, whose routed
   * Stop goes to the app's host (SR-007), and the visibility of applications' runs in the team run history (DS-007).
   * Every host gives it; it answers "no application owns it" until the host binds it to its application platform.
   */
  applicationHost: { applicationRunOf: ApplicationRunOf; runVisibility: ApplicationRunVisibility };
  modelSelectionValidator: RunModelSelectionValidator & Pick<RunModelSelectionService, "listOptions" | "listOptionsMany" | "storedModelOffer">;
  /** Neutral Task agent resource port from the host composition, forwarded to every root builder. */
  taskRecords: RunTaskRecords;
  /** The relationships between runs, from the Task entries, built by the composition root (SR-047 step 2). */
  delegationIndex: DelegationIndex;
  /** Each run's view stream, from the composition root (SR-062). */
  viewStreams: RunViewStreams;
  /** The Org container directory the Task side's tree reads (org-teams-follow-definition); one over `memoryDir` when absent. */
  orgContainers?: OrgContainerDirectory;
  /** The episodic catalogs of this node, told by the team and org services after a committed delete (autobyteus-493). */
  episodicCatalog: Pick<EpisodicCatalog, "runDeleted">;
  /** Every definition change: the live Team runs follow their definitions (D-TRIGGER). */
  definitionChanges: Pick<AgentDefinitionChangeSignal, "subscribe">;
  /** The team members' notices of a membership change (also one of `platformInputNotices`' sources). */
  teamChangeNotices: TeamChangeNoticeSource;
  /**
   * The General profile's platform notices that ride along with each run's next external input, told when runs are
   * published and released (the host composition owns and closes it).
   */
  platformInputNotices: AgentRunInputPreface & AgentRunLifecycleObserver;
  /**
   * The memory port of an agent runtime switch (autobyteus-316), forwarded to the standalone lifecycle. It takes the
   * fresh-session steps of a switch and of a session renewal (autobyteus-599); its hand-over notice comes from a
   * `RuntimeHandoverNoticeService` in `platformInputNotices`, so a composition gives both. Every composition gives it: the
   * studio uses it for switches and renewals; the standalone application host for renewals and for its application's
   * switches (autobyteus-844), since it serves no run-selection surface of its own.
   */
  runtimeSwitching: RuntimeSwitching;
}>;

/** The supervisor's construction input, refused whole before any manager is touched. */
export const requireProcessRunSupervisorInput = (
  input: ProcessRunSupervisorInput | null | undefined,
): ProcessRunSupervisorInput => {
  if (
    !input
    || typeof input.memoryDir !== "string"
    || !input.memoryDir.trim()
    || !input.memoryRecorder
    || !input.turnFailureClaims
    || !input.contextFilePathEnvironment
    || typeof input.contextFilePathEnvironment.appDataDir !== "string"
    || !input.contextFilePathEnvironment.appDataDir.trim()
    || typeof input.contextFilePathEnvironment.baseUrl !== "string"
    || !input.contextFilePathEnvironment.baseUrl.trim()
    || !input.agentDefinitionService
    || !input.agentTeamDefinitionService
    || !input.agentOrgDefinitionService
    || !input.definitionAdmissionService
    || !input.workspaceManager
    || !input.agentProviderFactoryBuilder
    || !input.agentToolMcpSessionAuthorities
    || input.integrationRunAccess === undefined
    || input.providerRelayAccess === undefined
    || input.runPasses === undefined
    || ((input.integrationRunAccess || input.providerRelayAccess) && !input.runPasses)
    || !input.modelSelectionValidator
    || typeof input.modelSelectionValidator.validate !== "function"
    || typeof input.modelSelectionValidator.listOptions !== "function"
    || !input.taskRecords
    || !input.delegationIndex
    || !input.viewStreams
    || !input.episodicCatalog
    || !input.definitionChanges
    || !input.teamChangeNotices
    || !input.platformInputNotices
    || !input.runtimeSwitching
    || !input.applicationHost?.applicationRunOf
    || !input.applicationHost.runVisibility
  ) {
    throw new Error("Complete ProcessRunSupervisor input is required.");
  }
  // autobyteus-500 FU-011: each host passes its own; a missing one is named.
  if (typeof input.remoteChannel !== "function") throw new Error("ProcessRunSupervisor needs its host's remoteChannel.");
  if (!input.receivedFiles) throw new Error("ProcessRunSupervisor needs its host's receivedFiles.");
  if (typeof input.runsPutAway !== "function") throw new Error("ProcessRunSupervisor needs its host's runsPutAway.");
  if (typeof input.peerDiscovery !== "function") throw new Error("ProcessRunSupervisor needs its host's peerDiscovery.");
  return input;
};
