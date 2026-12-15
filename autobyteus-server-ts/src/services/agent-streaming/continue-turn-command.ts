import { continueTurnSwitchToSchema, type ContinueTurnSwitchTo } from "@autobyteus/agent-presentation-contracts";
import type { AgentInputTarget, ContinueSwitchTo, FailedTurnContinuation } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";
import type { StandaloneRunCommandPort } from "../../agent-execution/services/standalone-run-ports.js";
import { continueTurnResultOf, NOT_ACCEPTED, NOT_CONTINUABLE } from "./continue-turn-result.js";
import { ServerMessage, ServerMessageType } from "./models.js";

/**
 * The agent stream's `CONTINUE_TURN` (autobyteus-83 DS-007, SR-014): the admission and restore its `SEND_MESSAGE` makes
 * (`postUserMessage`: `inputRefusal`, then the run's root, loaded and registered when it is stopped), then the continuation
 * on the agent of the root that restore returned, answered as a `CONTINUE_TURN_RESULT` to the client that asked. A closed
 * Task's run or a run that cannot be restored is refused before anything is restored (the same fence a message meets). The
 * agent is made ready by the post itself, in the root's gate, as for a message.
 */
export class ContinueTurnCommand {
  constructor(private readonly dependencies: Readonly<{
    standaloneRuns: Pick<StandaloneRunCommandPort, "inputRefusal">;
    /** The run's root as the message path resolves it (restored when stopped), with the agent bound to it; `null` for a run that is no standalone root's. */
    standaloneInputTarget(agentRunId: string): Promise<AgentInputTarget | null>;
    continuation: Pick<FailedTurnContinuation, "continueTurn">;
  }>) {}

  async run(agentRunId: string, payload: Readonly<Record<string, unknown>>): Promise<ServerMessage> {
    const turnId = typeof payload.turn_id === "string" ? payload.turn_id.trim() : "";
    const switchTo = readSwitchTo(payload.switch_to);
    if (!turnId || switchTo === "invalid") return result(agentRunId, turnId || "unknown", NOT_CONTINUABLE);
    try {
      return await this.continueOf(agentRunId, turnId, switchTo);
    } catch (error) {
      // A click always gets its answer: the failure is logged, and the card says nothing changed and to try again.
      console.error(`CONTINUE_TURN for agent run '${agentRunId}' turn '${turnId}' failed: ${String(error)}`);
      return result(agentRunId, turnId, NOT_ACCEPTED);
    }
  }

  private async continueOf(agentRunId: string, turnId: string, switchTo: ContinueSwitchTo | null): Promise<ServerMessage> {
    if (await this.dependencies.standaloneRuns.inputRefusal(agentRunId)) return result(agentRunId, turnId, NOT_CONTINUABLE);
    const target = await this.dependencies.standaloneInputTarget(agentRunId);
    if (!target) return result(agentRunId, turnId, NOT_CONTINUABLE);
    return result(agentRunId, turnId, await this.dependencies.continuation.continueTurn({ target, root: { kind: "agent", runId: agentRunId }, turnId, switchTo }));
  }
}

const result = (agentRunId: string, turnId: string, outcome: Parameters<typeof continueTurnResultOf>[2]): ServerMessage =>
  new ServerMessage(ServerMessageType.CONTINUE_TURN_RESULT, continueTurnResultOf(agentRunId, turnId, outcome));

/** The Team and Org streams already validate this field as part of their envelopes. */
export const switchChoiceOf = (pick: ContinueTurnSwitchTo | null | undefined): ContinueSwitchTo | null =>
  pick ? { runtimeKind: pick.runtime_kind, llmModelIdentifier: pick.llm_model_identifier, llmConfig: pick.llm_config ?? null } : null;

const readSwitchTo = (value: unknown): ContinueSwitchTo | null | "invalid" => {
  if (value === null || value === undefined) return null;
  const pick = continueTurnSwitchToSchema.safeParse(value);
  return pick.success ? switchChoiceOf(pick.data) : "invalid";
};
