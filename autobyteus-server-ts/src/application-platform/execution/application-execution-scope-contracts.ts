import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { CollaborationMemberExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { ApplicationExecutionProducer } from "@autobyteus/application-sdk-contracts";
import type { AgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import type { ApplicationRunAccess } from "../../agent-execution/runtime/application-run-access.js";
import type { AgentRunTerminationResult, CreateAgentRunInput } from "../../agent-execution/services/agent-run-service.js";
import type { TeamMemberAgentMemoryLocation } from "../../agent-memory/domain/agent-memory-location.js";
import type {
  CreateTeamRunFromRootConfigInput,
  CreateTeamRunInput,
} from "../../agent-team-execution/services/team-run-service.js";
import type { ApplicationAgentStreamSourceEvent } from "../../application-agent-streaming/domain/application-agent-streaming-models.js";
import type { ObservedRunLifecycleEvent } from "../../runtime-management/domain/observed-run-lifecycle-event.js";
import type { PublishedArtifactPublisher } from "../../services/published-artifacts/published-artifact-publisher.js";
import type { PublishedArtifactSummary } from "../../services/published-artifacts/published-artifact-types.js";
import type { ApplicationExecutionProfileInput } from "./application-execution-profile-builder.js";

export type ApplicationExecutionScopeIdentity = `application:${string}`;

/**
 * What the application platform's execution scope is built from (autobyteus-80): the process's run machinery through
 * `ApplicationRunAccess`, and the ingredients of the Application profile. The scope builds no run machinery itself.
 */
export type ApplicationExecutionScopeBuildInput = Omit<ApplicationExecutionProfileInput, "scopeIdentity" | "publisher"> & Readonly<{
  scopeIdentity: ApplicationExecutionScopeIdentity;
  runAccess: ApplicationRunAccess;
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

export interface ApplicationExecutionToolReadiness {
  readonly publishedArtifactPublisher: PublishedArtifactPublisher;
  assertReady(): void;
}

export interface ApplicationExecutionLifecycle {
  quiesce(): void;
  close(): Promise<void>;
}
