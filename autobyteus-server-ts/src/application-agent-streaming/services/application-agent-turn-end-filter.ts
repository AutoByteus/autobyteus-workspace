import type { ApplicationAgentStreamEvent } from "@autobyteus/application-sdk-contracts";

/** How many failed turns per producer are remembered to drop a repeated failure (a later usage-limit classification). */
export const REMEMBERED_FAILED_TURNS = 32;

/**
 * One app turn end per turn (autobyteus-789 contract A, "Turn ends"; ARCH-REV-003 AR-009), for one subscription. Every turn
 * an app sees start ends with exactly one of `TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR`, on every runtime:
 * - the native runtime ends a failed turn with `TURN_FAILED` (the app's `ERROR`) and then `TURN_COMPLETED`: after an
 *   `ERROR` for turn T, the next `TURN_COMPLETED` / `TURN_INTERRUPTED` of T (or without a turn ID) is dropped, until the
 *   next `TURN_STARTED`;
 * - a turn's failure can be reported again when it is classified later: an `ERROR` of a turn already reported is dropped.
 * Codex and runtime-global failures send only the `TURN_FAILED`, so they need neither rule. State is kept per producer
 * (a team member's run), so members' turns never mix.
 */
export class ApplicationAgentTurnEndFilter {
  private readonly awaitingTrailingEnd = new Map<string, string>();
  private readonly reportedFailures = new Map<string, string[]>();

  /** Whether the event goes to the app. */
  admit(producerRunId: string, event: ApplicationAgentStreamEvent, turnId: string | null): boolean {
    switch (event.type) {
      case "TURN_STARTED":
        this.awaitingTrailingEnd.delete(producerRunId);
        return true;
      case "ERROR":
        return this.admitFailure(producerRunId, turnId);
      case "TURN_COMPLETED":
      case "TURN_INTERRUPTED": {
        const failedTurn = this.awaitingTrailingEnd.get(producerRunId);
        if (failedTurn === undefined || (turnId !== null && turnId !== failedTurn)) return true;
        this.awaitingTrailingEnd.delete(producerRunId);
        return false;
      }
      default:
        return true;
    }
  }

  private admitFailure(producerRunId: string, turnId: string | null): boolean {
    if (turnId === null) return true;
    const reported = this.reportedFailures.get(producerRunId) ?? [];
    if (reported.includes(turnId)) return false;
    reported.push(turnId);
    if (reported.length > REMEMBERED_FAILED_TURNS) reported.shift();
    this.reportedFailures.set(producerRunId, reported);
    this.awaitingTrailingEnd.set(producerRunId, turnId);
    return true;
  }
}
