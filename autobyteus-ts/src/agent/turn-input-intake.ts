import type { UserMessageReceivedEvent } from './events/agent-events.js';

export type ActiveTurnAppendRefusal = 'turn_not_active' | 'turn_ended' | 'runtime_stopped';

/** The outcome of offering an input to a running turn (`Agent.appendToActiveTurn`). */
export type ActiveTurnAppendResult =
  | { kind: 'taken'; turnId: string }
  | { kind: 'refused'; reason: ActiveTurnAppendRefusal };

/** An offer the request boundary took: it settles it once it has processed and appended it. */
export type ClaimedTurnInput = Readonly<{ event: UserMessageReceivedEvent }>;

type Offer = ClaimedTurnInput & { resolve: (result: ActiveTurnAppendResult) => void };

/**
 * The inputs offered to one running turn (DS-006). An offer is `pending` until the turn's next
 * request boundary takes it (`claimed`); the boundary then settles it: `taken` when the input's
 * raw trace was recorded (it became the turn's), else `refused`, so the server starts the next
 * turn with it. `close` refuses every pending and later offer, never a claimed one.
 */
export class TurnInputIntake {
  private readonly pending: Offer[] = [];
  private readonly claimed = new Set<Offer>();
  private closedReason: ActiveTurnAppendRefusal | null = null;

  constructor(
    private readonly turnId: string,
    private readonly isRecorded: (event: UserMessageReceivedEvent) => boolean,
  ) {}

  offer(event: UserMessageReceivedEvent): Promise<ActiveTurnAppendResult> {
    const closed = this.closedReason;
    if (closed) return Promise.resolve({ kind: 'refused', reason: closed });
    return new Promise((resolve) => this.pending.push({ event, resolve }));
  }

  /** The pending inputs, in order, without taking them (the boundary's size projection). */
  peek(): readonly UserMessageReceivedEvent[] {
    return this.pending.map(({ event }) => event);
  }

  /** Moves every pending offer, in order, to claimed. */
  take(): ClaimedTurnInput[] {
    const taken = this.pending.splice(0);
    for (const offer of taken) this.claimed.add(offer);
    return taken;
  }

  settleClaimed(entry: ClaimedTurnInput): void {
    const offer = entry as Offer;
    if (!this.claimed.delete(offer)) return;
    offer.resolve(this.isRecorded(offer.event)
      ? { kind: 'taken', turnId: this.turnId }
      : { kind: 'refused', reason: 'turn_ended' });
  }

  close(reason: ActiveTurnAppendRefusal): void {
    if (this.closedReason) return;
    this.closedReason = reason;
    for (const offer of this.pending.splice(0)) offer.resolve({ kind: 'refused', reason });
  }
}
