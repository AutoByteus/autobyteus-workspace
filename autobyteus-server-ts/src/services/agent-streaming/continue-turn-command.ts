import type { RootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { FailedTurnContinuation } from "../../agent-execution/turn-failures/failed-turn-continuation.js";
import type { StandaloneRunCommandPort } from "../../agent-execution/services/standalone-run-ports.js";
import type { CollaborationRootResolver } from "../../compositions/collaboration-root-resolver.js";
import { continueTurnResultOf, NOT_ACCEPTED, NOT_CONTINUABLE } from "./continue-turn-result.js";
import { ServerMessage, ServerMessageType } from "./models.js";

/**
 * The agent stream's `CONTINUE_TURN` (autobyteus-83 DS-007): the same admission and restore as its `SEND_MESSAGE`, then the
 * continuation, answered as a `CONTINUE_TURN_RESULT` to the client that asked. A closed Task's run or a run that cannot be
 * restored is refused before anything is restored (the same fence a message meets); a stopped run is restored so its
 * root is live for the continue (a restore is what the first message of a stopped run does, too).
 */
export class ContinueTurnCommand {
  constructor(private readonly dependencies: Readonly<{
    standaloneRuns: Pick<StandaloneRunCommandPort, "inputRefusal">;
    rootResolver: Pick<CollaborationRootResolver, "resolveOrRestore">;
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

  private async continueOf(agentRunId: string, turnId: string, switchTo: { runtimeKind: string; llmModelIdentifier: string } | null): Promise<ServerMessage> {
    if (await this.dependencies.standaloneRuns.inputRefusal(agentRunId)) return result(agentRunId, turnId, NOT_CONTINUABLE);
    const identity: RootExecutionIdentity = { rootSubjectKind: "agent", rootRunId: agentRunId } as RootExecutionIdentity;
    const resolved = await this.dependencies.rootResolver.resolveOrRestore(identity);
    if (!resolved || resolved.kind !== "agent") return result(agentRunId, turnId, NOT_CONTINUABLE);
    const run = await resolved.root.ensureAgentReady();
    const memoryDir = run.config.memoryDir?.trim();
    if (!memoryDir) return result(agentRunId, turnId, NOT_CONTINUABLE);
    return result(agentRunId, turnId, await this.dependencies.continuation.continueTurn({ agentRunId, memoryDir, turnId, switchTo }));
  }
}

const result = (agentRunId: string, turnId: string, outcome: Parameters<typeof continueTurnResultOf>[2]): ServerMessage =>
  new ServerMessage(ServerMessageType.CONTINUE_TURN_RESULT, continueTurnResultOf(agentRunId, turnId, outcome));

/** The picked model of a Continue: `null` for none, the runtime and model, or `invalid` for any other shape. */
const readSwitchTo = (value: unknown): { runtimeKind: string; llmModelIdentifier: string } | null | "invalid" => {
  if (value === null || value === undefined) return null;
  const pick = value as Record<string, unknown>;
  const runtimeKind = typeof pick.runtime_kind === "string" ? pick.runtime_kind.trim() : "";
  const llmModelIdentifier = typeof pick.llm_model_identifier === "string" ? pick.llm_model_identifier.trim() : "";
  return runtimeKind && llmModelIdentifier ? { runtimeKind, llmModelIdentifier } : "invalid";
};
