import { TURN_FAILURE_TRACE_TYPE } from "autobyteus-ts/memory/turn-failure-trace.js";
import { USAGE_LIMIT_ERROR_KIND } from "../../../agent-execution/domain/agent-run-error-kind.js";
import type { MemoryTraceEvent } from "../../../agent-memory/domain/models.js";
import { buildReplayTurnGroupId } from "../historical-replay-event-identity.js";
import type { HistoricalReplayEvent, HistoricalReplayTurnFailureEvent } from "../historical-replay-event-types.js";

type SeenFailure = { event: HistoricalReplayTurnFailureEvent; at: number };

const failureEventOf = (trace: MemoryTraceEvent): HistoricalReplayTurnFailureEvent | null => {
  if (trace.scope !== "turn" || trace.traceType !== TURN_FAILURE_TRACE_TYPE) return null;
  if (!trace.errorCode || !trace.runtimeKind || !trace.llmModelIdentifier) return null;
  return {
    eventId: `turn-failure:${trace.turnId}`,
    turnGroupId: buildReplayTurnGroupId(trace.turnId, ""),
    kind: "turn_failure",
    turnId: trace.turnId,
    code: trace.errorCode,
    message: trace.content ?? "",
    errorKind: trace.errorKind === USAGE_LIMIT_ERROR_KIND ? USAGE_LIMIT_ERROR_KIND : null,
    runtimeKind: trace.runtimeKind,
    llmModelIdentifier: trace.llmModelIdentifier,
    ...(trace.accountLabel ? { accountLabel: trace.accountLabel } : {}), ...(trace.accountId ? { accountId: trace.accountId } : {}), ...(trace.keyProblem ? { keyProblem: trace.keyProblem } : {}),
    ts: trace.ts,
  };
};

const lastIndexOfTurnGroup = (events: readonly HistoricalReplayEvent[], turnGroupId: string): number => {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index]!;
    if ("turnGroupId" in event && event.turnGroupId === turnGroupId) return index;
  }
  return -1;
};

/**
 * The failed turns of a replay (autobyteus-83 SR-010): the `turn_failure` records of the run's raw traces, folded by turn id
 * (the latest record of a turn wins, so a usage limit found afterwards, even in a later segment or the next runtime's file,
 * changes the one card and never opens a second group), each placed in its turn's group after the turn's last row, so the
 * turn replays as `TURN_STARTED`, its rows, `TURN_FAILED`, `TURN_COMPLETED`. A turn that left no row (a failure before
 * anything was written for it) stands where its first failure record stood among the traces.
 * The replay builder shows each trace to `see` as it walks them, then lets `placeInto` put the cards into its events.
 */
export class TurnFailureReplayPlacement {
  private readonly failures = new Map<string, SeenFailure>();

  see(trace: MemoryTraceEvent, eventCount: number): void {
    const event = failureEventOf(trace);
    if (!event) return;
    const seen = this.failures.get(event.turnId);
    this.failures.set(event.turnId, { event, at: seen?.at ?? eventCount });
  }

  placeInto(events: HistoricalReplayEvent[]): HistoricalReplayEvent[] {
    // Positions are computed against the untouched list and inserted from the highest down, so they stay right. Equal
    // positions keep the failures' own order (the sort is stable): the later one goes in first, the earlier lands before it.
    const plan = [...this.failures.values()]
      .map(({ event, at }) => {
        const lastOfTurn = lastIndexOfTurnGroup(events, event.turnGroupId);
        return { event, index: lastOfTurn >= 0 ? lastOfTurn + 1 : at };
      })
      .sort((a, b) => a.index - b.index);
    const placed = [...events];
    for (let order = plan.length - 1; order >= 0; order -= 1) placed.splice(plan[order]!.index, 0, plan[order]!.event);
    return placed;
  }
}
