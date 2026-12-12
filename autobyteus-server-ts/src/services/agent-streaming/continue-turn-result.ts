import type { ContinueOutcome } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";

/** A Continue that has nothing to act on: its turn has no open failure here (a run of another node, a closed Task, a root that cannot be restored). */
export const NOT_CONTINUABLE: ContinueOutcome = Object.freeze({ outcome: "not_continuable" });

/** A Continue that failed unexpectedly: nothing changed that the user can see, and trying again is right. */
export const NOT_ACCEPTED: ContinueOutcome = Object.freeze({ outcome: "not_accepted" });

/** One Continue's answer in the fields every stream's `CONTINUE_TURN_RESULT` carries (`reason` only for a refused switch). */
export const continueTurnResultOf = (agentRunId: string, turnId: string, result: ContinueOutcome) => ({
  agent_run_id: agentRunId,
  turn_id: turnId,
  outcome: result.outcome,
  reason: result.outcome === "switch_refused" ? result.reason : null,
});
