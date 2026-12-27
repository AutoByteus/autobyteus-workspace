import { noticePostOutcomeOf, type NoticePostOutcome } from "../../agent-collaboration/execution/domain/agent-runtime-switch-request.js";
import { FailedTurnContinuation, type AgentNoticeTarget, type ContinueOutcome } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";
import type { AgentMemoryLocationService } from "../../agent-memory/services/agent-memory-location-service.js";
import type { TeamRunService } from "../../agent-team-execution/services/team-run-service.js";
import type { AgentRunMetadataService } from "../../run-history/services/agent-run-metadata-service.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import { presentAsNoticePostOptions } from "../input/post-as-notice.js";
import { buildRuntimeChangeNotice } from "../input/runtime-change-notice.js";
import type { AgentRunManager } from "../services/agent-run-manager.js";
import type { AgentRunService } from "../services/agent-run-service.js";
import { runWorkOf } from "../services/busy-runs.js";
import type { TurnFailureClaims } from "../turn-failures/turn-failure-claims.js";

/** The agent run behind one conversation of an application: its own agent run, or one member of its Team run. */
export type ApplicationConversationRun =
  | Readonly<{ agentRunId: string }>
  | Readonly<{ teamRunId: string; memberRunId: string }>;

/** What that run is now, as its stored record says: a run that is not live answers too. */
export type ApplicationConversationRunFacts = Readonly<{
  agentDefinitionId: string;
  runtimeKind: RuntimeKind;
  llmModelIdentifier: string;
  llmConfig: Readonly<Record<string, unknown>> | null;
  /** Where its traces, and so its failed turns, are. */
  memoryDir: string;
}>;

/** Whether a failed turn can be continued now: open and unclaimed, already continued, or nothing to continue. */
export type ApplicationTurnFailureState = "open" | "already_continued" | "not_continuable";

/** A conversation's agent at work (autobyteus-98): `interruptedTurn` when it is in a turn, not only in a background task. */
export type ApplicationConversationWork = Readonly<{ interruptedTurn: boolean }>;

export type ApplicationConversationRuns = Readonly<{
  /** `null` when the run has no stored record. */
  factsOf(run: ApplicationConversationRun): Promise<ApplicationConversationRunFacts | null>;
  failureStateOf(run: ApplicationConversationRun, turnId: string): Promise<ApplicationTurnFailureState>;
  /** The turn whose failure can be continued now (the run's open, unclaimed one), or `null`. */
  continuableTurnOf(run: ApplicationConversationRun): Promise<string | null>;
  /** The main product's Continue on the run's current model: one claim per failure, then the continue notice to the live or restored run. */
  continueTurn(run: ApplicationConversationRun, turnId: string): Promise<ContinueOutcome>;
  /** Whether the run works now, in a turn or in a background task; `null`: it is at rest, or not live. */
  workOf(run: ApplicationConversationRun): Promise<ApplicationConversationWork | null>;
  /** Tells an agent that was stopped at work to go on, by a platform notice, which starts it. It never rejects. */
  continueStopped(run: ApplicationConversationRun, work: ApplicationConversationWork): Promise<NoticePostOutcome>;
}>;

const runIdOf = (run: ApplicationConversationRun): string => "agentRunId" in run ? run.agentRunId : run.memberRunId;

/**
 * An application's runs as its conversations need them (autobyteus-844), over the process's one claim per failed turn and
 * the main product's `FailedTurnContinuation`. No stream serves these runs and an application's agent run has no root, so the
 * continue notice goes to the run itself; a member's goes through its Team root.
 */
export const createApplicationConversationRuns = (input: Readonly<{
  claims: TurnFailureClaims;
  agentRuns: Pick<AgentRunService, "resolveInputReadyAgentRun">;
  agentRunManager: Pick<AgentRunManager, "getActiveRun">;
  teamRuns: Pick<TeamRunService, "resolveActiveTeamRun">;
  metadata: Pick<AgentRunMetadataService, "readMetadata">;
  memoryLocations: Pick<AgentMemoryLocationService, "getStandaloneLocation" | "resolveTeamMemberLocation">;
}>): ApplicationConversationRuns => {
  const continuation = new FailedTurnContinuation({ claims: input.claims });

  const factsOf = async (run: ApplicationConversationRun): Promise<ApplicationConversationRunFacts | null> => {
    if ("agentRunId" in run) {
      const stored = await input.metadata.readMetadata(run.agentRunId);
      if (!stored) return null;
      const { memoryDir } = input.memoryLocations.getStandaloneLocation({ agentRunId: run.agentRunId, storedMemoryDir: stored.memoryDir });
      return { agentDefinitionId: stored.agentDefinitionId, runtimeKind: stored.runtimeKind, llmModelIdentifier: stored.llmModelIdentifier,
        llmConfig: stored.llmConfig ?? null, memoryDir };
    }
    const located = await input.memoryLocations.resolveTeamMemberLocation({ teamRunId: run.teamRunId, agentRunId: run.memberRunId });
    const member = located?.configuredPlacement;
    if (!located || !member) return null;
    const { runtimeKind, llmModelIdentifier, llmConfig } = member.launchConfiguration;
    return { agentDefinitionId: member.agentDefinitionId, runtimeKind, llmModelIdentifier, llmConfig, memoryDir: located.memoryDir };
  };

  const postNoticeTo = (run: ApplicationConversationRun): AgentNoticeTarget["postNotice"] => async (notice) => {
    const postOptions = presentAsNoticePostOptions(notice);
    if ("agentRunId" in run) {
      const agent = await input.agentRuns.resolveInputReadyAgentRun(run.agentRunId).catch(() => null);
      return agent ? noticePostOutcomeOf(await agent.postUserMessage(notice, postOptions))
        : { accepted: false, reason: "its run is not available" };
    }
    const root = await input.teamRuns.resolveActiveTeamRun(run.teamRunId);
    return root ? noticePostOutcomeOf(await root.executeAgentCommand(run.memberRunId, { kind: "post_message", message: notice, postOptions }))
      : { accepted: false, reason: "its run is not available" };
  };

  return Object.freeze<ApplicationConversationRuns>({
    factsOf,
    failureStateOf: async (run, turnId) => {
      const facts = await factsOf(run);
      return facts ? input.claims.stateOf(runIdOf(run), turnId, facts.memoryDir) : "not_continuable";
    },
    continuableTurnOf: async (run) => {
      const facts = await factsOf(run);
      return facts ? input.claims.continuableTurnOf(runIdOf(run), facts.memoryDir) : null;
    },
    continueTurn: async (run, turnId) => {
      const facts = await factsOf(run);
      if (!facts) return { outcome: "not_continuable" };
      return continuation.continueTurn({ turnId, switchTo: null,
        target: { agentRunId: runIdOf(run), memoryDir: facts.memoryDir, postNotice: postNoticeTo(run) } });
    },
    workOf: async (run) => {
      const live = input.agentRunManager.getActiveRun(runIdOf(run));
      return live ? runWorkOf(live) : null;
    },
    continueStopped: (run, work) => postNoticeTo(run)(buildRuntimeChangeNotice(work))
      .catch((error: unknown): NoticePostOutcome => ({ accepted: false, reason: error instanceof Error ? error.message : String(error) })),
  });
};
