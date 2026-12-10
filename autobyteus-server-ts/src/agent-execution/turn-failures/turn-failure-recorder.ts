import type { AgentRun } from "../domain/agent-run.js";
import { AgentRunEventType, isAgentRunEvent } from "../domain/agent-run-event.js";
import { resolveAgentRunEventTurnId } from "../domain/agent-run-event-turn-id.js";
import { readTurnFailedPayload } from "../domain/turn-failure-payload.js";
import { openTurnFailureOf } from "./turn-failure-records.js";
import type { TurnFailureStore } from "./turn-failure-store.js";

/** As many failed turns as the lifecycle state remembers: an older turn's failure is no longer re-emitted. */
const REMEMBERED_TURNS = 32;

/** What attaching a run's recorder gives its resource manager. */
export type TurnFailureAttachment = Readonly<{
  detach: () => void;
  /** The run's failure still open when it was attached (it failed in an earlier life of the run), or null. */
  openTurnId: string | null;
}>;

const NO_ATTACHMENT: TurnFailureAttachment = Object.freeze({ detach: () => undefined, openTurnId: null });

/**
 * The run's resource that stores its failed turns (autobyteus-83 DS-003): a listener of the run's events, subscribed before
 * the stream sequence so a failure's write is queued when the sequence asks `whenPersisted` at the end of the turn.
 * It writes `TURN_FAILED` (a failure, or the same failure classified) and, while a failure is open, the `closed` line
 * when a turn with another id starts. It decides nothing about whether a turn failed (the lifecycle state) and
 * knows nothing about the file's format (`TurnFailureStore`).
 */
export class TurnFailureRecorder {
  private readonly warnedMissingMemoryDir = new Set<string>();

  constructor(private readonly store: TurnFailureStore) {}

  attachToRun(run: AgentRun): TurnFailureAttachment {
    const memoryDir = run.config.memoryDir?.trim();
    if (!memoryDir) {
      if (!this.warnedMissingMemoryDir.has(run.runId)) {
        this.warnedMissingMemoryDir.add(run.runId);
        console.warn(`[TurnFailureRecorder] skipping run '${run.runId}' because AgentRunConfig.memoryDir is missing.`);
      }
      return NO_ATTACHMENT;
    }
    this.store.bind(run.runId, memoryDir);
    let openTurnId = openTurnFailureOf(memoryDir)?.turnId ?? null;
    const failedTurns: string[] = [];
    const unsubscribe = run.subscribeToEvents((event) => {
      if (!isAgentRunEvent(event)) return;
      if (event.eventType === AgentRunEventType.TURN_FAILED) {
        const failure = readTurnFailedPayload(event);
        if (!failure) {
          console.warn(`[TurnFailureRecorder] run '${run.runId}' published an invalid TURN_FAILED event; it is not stored.`);
          return;
        }
        void this.store.appendFailure(run.runId, failure, event.occurredAt ?? Date.now());
        // The same turn again is a classification: it replaces the failure's fields and opens nothing.
        if (!failedTurns.includes(failure.turn_id)) {
          failedTurns.push(failure.turn_id);
          if (failedTurns.length > REMEMBERED_TURNS) failedTurns.shift();
          openTurnId = failure.turn_id;
        }
        return;
      }
      if (event.eventType === AgentRunEventType.TURN_STARTED && openTurnId !== null) {
        const startedTurnId = resolveAgentRunEventTurnId(event);
        if (startedTurnId === openTurnId) return;
        void this.store.appendClosed(run.runId, openTurnId);
        openTurnId = null;
      }
    });
    return { detach: unsubscribe, openTurnId };
  }

  /** Resolves once every line asked for the run so far is written (read at a turn's end by the stream sequence). */
  whenPersisted(runId: string): Promise<void> {
    return this.store.whenWritten(runId);
  }
}
