import { noticePostOutcomeOf } from "../../agent-collaboration/execution/domain/agent-runtime-switch-request.js";
import { FailedTurnContinuation, type AgentNoticeTarget, type ContinueOutcome } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";
import type { AgentMemoryLocationService } from "../../agent-memory/services/agent-memory-location-service.js";
import type { TeamRunService } from "../../agent-team-execution/services/team-run-service.js";
import type { AgentRunMetadataService } from "../../run-history/services/agent-run-metadata-service.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import { presentAsNoticePostOptions } from "../input/post-as-notice.js";
import type { AgentRunManager } from "../services/agent-run-manager.js";
import type { AgentRunService } from "../services/agent-run-service.js";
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

/** Whether a conversation's agent still runs a command in the background (autobyteus-98); `unknown`: no answer now. */
export type ApplicationConversationBackgroundWork = "running" | "none" | "unknown";

export type ApplicationConversationRuns = Readonly<{
  /** `null` when the run has no stored record. */
  factsOf(run: ApplicationConversationRun): Promise<ApplicationConversationRunFacts | null>;
  failureStateOf(run: ApplicationConversationRun, turnId: string): Promise<ApplicationTurnFailureState>;
  /** The turn whose failure can be continued now (the run's open, unclaimed one), or `null`. */
  continuableTurnOf(run: ApplicationConversationRun): Promise<string | null>;
  /** The main product's Continue on the run's current model: one claim per failure, then the continue notice to the live or restored run. */
  continueTurn(run: ApplicationConversationRun, turnId: string): Promise<ContinueOutcome>;
  /**
   * Asked of a live run whose runtime does not report its background tasks by itself (Codex). Every other run answers
   * `none`: one that reports them is busy while they run, one that can't be asked has no answer to wait for.
   */
  backgroundWorkOf(run: ApplicationConversationRun): Promise<ApplicationConversationBackgroundWork>;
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
    backgroundWorkOf: async (run) => {
      const view = await input.agentRunManager.getActiveRun(runIdOf(run))?.inspectBackgroundTasks();
      if (view?.kind === "snapshot") return view.tasks.some((task) => task.status === "running") ? "running" : "none";
      return view?.kind === "unavailable" && view.reason !== "inactive" ? "unknown" : "none";
    },
  });
};
