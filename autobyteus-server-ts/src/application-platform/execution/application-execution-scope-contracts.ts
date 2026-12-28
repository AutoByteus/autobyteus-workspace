import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { CollaborationMemberExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { ApplicationAgentModelChoice, ApplicationExecutionProducer } from "@autobyteus/application-sdk-contracts";
import type { AgentTeamAddress } from "../../agent-collaboration/domain/agent-team-address.js";
import type { AgentRuntimeSwitchOutcome } from "../../agent-collaboration/execution/domain/agent-runtime-switch-request.js";
import type { ContinueOutcome } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";
import type { ApplicationConversationRun, ApplicationConversationRuns } from "../../agent-execution/runtime/application-conversation-runs.js";
import type { InPlaceRuntimeSwitchInput, InPlaceRuntimeSwitchResult } from "../../agent-execution/services/standalone-in-place-runtime-switch.js";
import type { BoundRunMayStop, BoundRunSwitchResult } from "../../agent-execution/services/switch-bound-run-as-owner.js";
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
import type { RunIdleShutdownPreparation } from "../../agent-execution/domain/run-idle-shutdown-preparation.js";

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
  | Readonly<{ kind: "REJECTED"; message: string | null; keyProblem?: KeyProblem }>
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
    }>;

export interface ApplicationAgentExecution {
  createAgentRun(input: CreateAgentRunInput): Promise<ApplicationAgentLaunchResult>;
  postAgentInput(
    runId: string,
    message: AgentInputUserMessage,
  ): Promise<ApplicationExecutionInputDisposition>;
  terminateAgentRun(runId: string): Promise<AgentRunTerminationResult>;
  /** Makes the run live (restored when it is not), or rejects with the restore's own reason (autobyteus-789 reopen). */
  restoreAgentRun(runId: string): Promise<void>;
  /** The owner's idle shutdown of a live run, prepared only when the run is quiet. */
  prepareIdleShutdown(runId: string): Promise<RunIdleShutdownPreparation>;
  /** Interrupts the live run's current turn; nothing when it is not live or no turn runs. */
  interruptAgentRun(runId: string): Promise<void>;
  /** The runtime switch's checks, without writing: `null` when it would switch (autobyteus-844). */
  checkRuntimeSwitch(input: InPlaceRuntimeSwitchInput): Promise<Exclude<InPlaceRuntimeSwitchResult, { kind: "switched" }> | null>;
  /** Switches the stopped run's runtime and model; its next input applies it. */
  switchRuntimeInPlace(input: InPlaceRuntimeSwitchInput): Promise<InPlaceRuntimeSwitchResult>;
  /**
   * Switches the run and keeps it its owner's live run (autobyteus-98): stopped, switched and started again in one turn
   * of its lane. With `idle` only a quiet run is stopped. It resolves when the start is known, and tells no agent to go on.
   */
  switchBoundRunInPlace(input: InPlaceRuntimeSwitchInput, mayStop: BoundRunMayStop): Promise<BoundRunSwitchResult>;
  /** Continues the run's failed turn on its current model, restoring the run when needed. */
  continueFailedTurn(runId: string, turnId: string): Promise<ContinueOutcome>;
  observeAgentRunLifecycle(
    runId: string,
    listener: (event: ObservedRunLifecycleEvent) => void,
  ): Promise<(() => void) | null>;
}

export type { CreateTeamRunFromRootConfigInput };

export type ApplicationMemberLaunchSaveResult = Readonly<{
  /** The save's stop found the member at work: in a turn, or with a background task its runtime reports. */
  interrupted: boolean;
}> & (
  | Readonly<{ kind: "switched" }>
  | Readonly<{ kind: "unchanged" }>
  | Readonly<{ kind: "refused"; reason: string }>);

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
  /** Makes the Team run live (restored when it is not), or rejects with its restore refusal's text. */
  restoreTeamRunForInput(teamRunId: string): Promise<void>;
  /** The owner's idle shutdown of a live Team run, prepared only when every member is quiet. */
  prepareIdleShutdown(teamRunId: string): Promise<RunIdleShutdownPreparation>;
  /** Interrupts one member's current turn; nothing when the Team run is not live or no turn runs. */
  interruptTeamMember(teamRunId: string, memberRunId: string): Promise<void>;
  /**
   * Interrupts the current turn of every member at work: the current ones, and those finishing their turn after the
   * team changed (autobyteus-87). Nothing when the Team run is not live.
   */
  interruptTeam(teamRunId: string): Promise<void>;
  /** Switches one member of the live Team run and posts nothing; the other members keep running (autobyteus-844). */
  switchMemberRuntime(
    teamRunId: string,
    memberRunId: string,
    input: Omit<InPlaceRuntimeSwitchInput, "agentRunId">,
  ): Promise<AgentRuntimeSwitchOutcome>;
  /**
   * Saves one member's runtime, model and model settings for an application's Save (autobyteus-98): a live member is
   * stopped, also one at work, the others run on, and it uses them from its next input. A stopped Team is not started.
   */
  saveMemberLaunch(
    teamRunId: string,
    memberAddress: string,
    launch: ApplicationAgentModelChoice,
  ): Promise<ApplicationMemberLaunchSaveResult>;
  /** Continues one member's failed turn on its current model, restoring the Team run when needed. */
  continueMemberTurn(teamRunId: string, memberRunId: string, turnId: string): Promise<ContinueOutcome>;
  observeTeamRunLifecycle(
    teamRunId: string,
    listener: (event: ObservedRunLifecycleEvent) => void,
  ): Promise<(() => void) | null>;
  requireLiveTeamMember(identity: CollaborationMemberExecutionIdentity): Promise<void>;
}

export type { ApplicationConversationRun, InPlaceRuntimeSwitchInput };

/** What a conversation's run is now, and whether a failed turn of it can be continued (autobyteus-844). */
export type ApplicationExecutionConversationRuns =
  Pick<ApplicationConversationRuns, "factsOf" | "failureStateOf" | "continuableTurnOf" | "workOf" | "continueStopped">;

export interface ApplicationExecutionStreaming {
  /** Resolves when the target's run is not being replaced: its runtime can be attached to, if it is live. */
  whenSettled(target: ResolvedApplicationAgentExecutionTarget): Promise<void>;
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
