import type { RunViewStreams } from "../../agent-collaboration/delegation/run-view-stream.js";
import type { ReceivedFilesPlacement } from "../../agent-collaboration/execution/remote/transferred-files.js";
import type { StoredModelOfferCheck } from "../../llm-management/services/run-model-selection-service.js";
import type { PeerDiscoveryAccess } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import type { RemoteRunChannelAccess } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import type { RunTaskRecords } from "../../agent-collaboration/execution/task/task-execution-resource-port.js";
import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { CollaborationMemberExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { ApplicationExecutionProducer } from "@autobyteus/application-sdk-contracts";
import type { AgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import type { AgentDefinitionService } from "../../agent-definition/services/agent-definition-service.js";
import type { AgentRunTerminationResult, CreateAgentRunInput } from "../../agent-execution/services/agent-run-service.js";
import type { TeamMemberAgentMemoryLocation } from "../../agent-memory/domain/agent-memory-location.js";
import type { AgentTeamDefinitionService } from "../../agent-team-definition/services/agent-team-definition-service.js";
import type {
  CreateTeamRunFromRootConfigInput,
  CreateTeamRunInput,
} from "../../agent-team-execution/services/team-run-service.js";
import type { AgentProviderFactoryBuilder } from "../../agent-execution/providers/agent-provider-factory-builder.js";
import type { AgentToolMcpSessionAuthorityFactory } from "../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { ApplicationAgentStreamSourceEvent } from "../../application-agent-streaming/domain/application-agent-streaming-models.js";
import type {
  ApplicationPublishedArtifactBindingReader,
  ApplicationPublishedArtifactDeliverySink,
} from "../../application-orchestration/services/application-published-artifact-relay-service.js";
import type { ObservedRunLifecycleEvent } from "../../runtime-management/domain/observed-run-lifecycle-event.js";
import type { PublishedArtifactPublisher } from "../../services/published-artifacts/published-artifact-publisher.js";
import type { PublishedArtifactSummary } from "../../services/published-artifacts/published-artifact-types.js";
import type { WorkspaceManager } from "../../workspaces/workspace-manager.js";
import type { ContextFilePathEnvironment } from "../../context-files/domain/context-file-path-environment.js";
import type { RunModelSelectionValidator } from "../../llm-management/services/run-model-selection-service.js";
import type { ApplicationAgentToolCapability } from "../../application-agent-tools/services/application-agent-tool-capability.js";
import type { ProviderRelayAccess } from "../../credential-proxy/provider-relays/provider-relay-access.js";
import type { RunPassRevocation } from "../../credential-proxy/run-pass-revocation.js";

export type ApplicationExecutionScopeIdentity = `application:${string}`;

export type ApplicationExecutionScopeBuildInput = Readonly<{
  scopeIdentity: ApplicationExecutionScopeIdentity;
  memoryDir: string;
  contextFilePathEnvironment: ContextFilePathEnvironment;
  agentDefinitionService: AgentDefinitionService;
  agentTeamDefinitionService: AgentTeamDefinitionService;
  agentToolMcpSessionAuthorities: AgentToolMcpSessionAuthorityFactory;
  agentProviderFactoryBuilder: AgentProviderFactoryBuilder;
  workspaceManager: WorkspaceManager;
  bindingReader: ApplicationPublishedArtifactBindingReader;
  artifactDeliverySink: ApplicationPublishedArtifactDeliverySink;
  modelSelectionValidator: RunModelSelectionValidator & StoredModelOfferCheck;
  /** The relationships between runs (the Task entries); an application's team roots read their own (SR-047). */
  delegationIndex: DelegationIndex;
  /** Each run's view stream, from the composition root (SR-062). */
  viewStreams: RunViewStreams;
  /** The run side's Task records (SR-053). */
  taskRecords: RunTaskRecords;
  applicationAgentTools: ApplicationAgentToolCapability;
  /** The host's provider relays for the scope's runs (`null`: the host runs no credential proxy). */
  providerRelayAccess: ProviderRelayAccess | null;
  /** Ends the scope's run passes; from the same host, non-null whenever `providerRelayAccess` is. */
  runPasses: RunPassRevocation | null;
  /** The host's channel to peer nodes and its discovery (autobyteus-500 FU-011). */
  remoteChannel: RemoteRunChannelAccess;
  /** autobyteus-587: the node's received files, placed for its Team roots. */
  receivedFiles: ReceivedFilesPlacement;
  peerDiscovery: PeerDiscoveryAccess;
}>;

export type ApplicationAgentLaunchResult = Readonly<{
  runId: string;
}>;

export type ApplicationTeamLaunchMember = Readonly<{
  memberAddress: AgentTeamAddress;
  agentRunId: string;
}>;

export type ApplicationTeamLaunchResult = Readonly<{
  teamRunId: string;
  members: readonly ApplicationTeamLaunchMember[];
}>;

export type ApplicationExecutionInputDisposition =
  | Readonly<{ kind: "ACCEPTED" }>
  | Readonly<{ kind: "REJECTED"; message: string | null }>
  | Readonly<{ kind: "NOT_AVAILABLE" }>;

export type ResolvedApplicationAgentExecutionTarget =
  | Readonly<{
      subject: "AGENT_RUN";
      agentRunId: string;
      producer: ApplicationExecutionProducer;
    }>
  | Readonly<{
      subject: "TEAM_RUN";
      teamRunId: string;
      targetAgentRunId: string | null;
      producers: readonly ApplicationExecutionProducer[];
    }>;

export interface ApplicationAgentExecution {
  createAgentRun(input: CreateAgentRunInput): Promise<ApplicationAgentLaunchResult>;
  postAgentInput(
    runId: string,
    message: AgentInputUserMessage,
  ): Promise<ApplicationExecutionInputDisposition>;
  terminateAgentRun(runId: string): Promise<AgentRunTerminationResult>;
  observeAgentRunLifecycle(
    runId: string,
    listener: (event: ObservedRunLifecycleEvent) => void,
  ): Promise<(() => void) | null>;
}

export type { CreateTeamRunFromRootConfigInput };

export interface ApplicationTeamExecution {
  createTeamRun(input: CreateTeamRunInput): Promise<ApplicationTeamLaunchResult>;
  createTeamRunFromRootConfig(
    input: CreateTeamRunFromRootConfigInput,
  ): Promise<ApplicationTeamLaunchResult>;
  postTeamInput(
    teamRunId: string,
    message: AgentInputUserMessage,
    targetAgentRunId: string | null,
  ): Promise<ApplicationExecutionInputDisposition>;
  terminateTeamRun(teamRunId: string): Promise<boolean>;
  observeTeamRunLifecycle(
    teamRunId: string,
    listener: (event: ObservedRunLifecycleEvent) => void,
  ): Promise<(() => void) | null>;
  requireLiveTeamMember(identity: CollaborationMemberExecutionIdentity): Promise<void>;
}

export interface ApplicationExecutionStreaming {
  attach(
    target: ResolvedApplicationAgentExecutionTarget,
    listener: (event: ApplicationAgentStreamSourceEvent) => void,
  ): () => void;
}

export interface ApplicationPublishedArtifactAccess {
  getRunPublishedArtifacts(runId: string): Promise<PublishedArtifactSummary[]>;
  getPublishedArtifactsFromMemoryDir(memoryDir: string): Promise<PublishedArtifactSummary[]>;
  getPublishedArtifactRevisionText(input: {
    runId: string;
    revisionId: string;
  }): Promise<string | null>;
  getPublishedArtifactRevisionTextFromMemoryDir(input: {
    memoryDir: string;
    revisionId: string;
  }): Promise<string | null>;
}

export interface ApplicationExecutionMemoryLookup {
  resolveTeamMemberLocation(input: {
    teamRunId: string;
    memberAddress?: string | null;
    agentRunId?: string | null;
  }): Promise<TeamMemberAgentMemoryLocation | null>;
}

/** An app run's run-history facts for Agent activity (autobyteus-732, record E). */
export type ApplicationExecutionRunRow = Readonly<{
  /** The agent's or team's name. */
  name: string;
  /** What it was asked: its history summary. */
  request: string;
  lastActivityAt: string;
}>;

export interface ApplicationExecutionRunRows {
  agentRun(runId: string): Promise<ApplicationExecutionRunRow | null>;
  teamRun(teamRunId: string): Promise<ApplicationExecutionRunRow | null>;
}

export interface ApplicationExecutionToolReadiness {
  readonly publishedArtifactPublisher: PublishedArtifactPublisher;
  assertReady(): void;
}

export interface ApplicationExecutionLifecycle {
  quiesce(): void;
  close(): Promise<void>;
}
