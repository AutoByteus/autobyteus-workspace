import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentRunPreface } from "../domain/agent-run-input-preface.js";
import type { AgentRunTurnStartOrigin } from "../domain/agent-run-event-turn-id.js";
import type { AgentRunInputDispatchClaim } from "./agent-run-input-admission-state.js";
import type { AgentRunInputRow, AgentRunInputRowSource } from "./agent-run-input-rows.js";

type TurnStartLookup = Readonly<{
  inputStartingTurn(turnId: string): Readonly<{ sequence: number; message: AgentInputUserMessage }> | null;
}>;

/** How many of the run's latest turn starts the ledger remembers: an input joins the turn open when it is forwarded. */
const REMEMBERED_TURN_STARTS = 16;

/**
 * autobyteus-688 C-3: one run's input rows. It answers the row step's "which input starts this turn" from the run's
 * admission state, publishes each input's row once (a recovery dispatch of an input whose row was published starts no
 * second one), and holds the platform notices combined into an input's dispatch until that input's row is published.
 *
 * An input's row goes right after the start of the turn it starts. A turn the runtime started on its own
 * (`origin: "provider"`, autobyteus-695) starts no input. An input that enters a turn already started (appended to the
 * running turn, or joined to a turn the runtime started on its own) shows its row at its forward, in that turn.
 */
export class AgentRunInputRowLedger implements AgentRunInputRowSource {
  private readonly published = new Set<number>();
  private readonly prefaces = new Map<number, readonly AgentRunPreface[]>();
  /** The run's latest turn starts, any origin: a forward into one of them is into a turn already started. */
  private readonly startedTurns = new Set<string>();

  constructor(private readonly admission: TurnStartLookup) {}

  /** The notices combined into a claim's dispatch: published after the claim's row. */
  holdPrefaces(claim: AgentRunInputDispatchClaim, prefaces: readonly AgentRunPreface[]): void {
    if (prefaces.length && !this.published.has(claim.entrySequence)) this.prefaces.set(claim.entrySequence, prefaces);
  }

  /** A dispatch that was not forwarded returns its notices to pending. */
  dropPrefaces(claim: AgentRunInputDispatchClaim): void {
    this.prefaces.delete(claim.entrySequence);
  }

  rowForTurnStart(turnId: string, origin: AgentRunTurnStartOrigin): AgentRunInputRow | null {
    this.startedTurns.delete(turnId);
    this.startedTurns.add(turnId);
    if (this.startedTurns.size > REMEMBERED_TURN_STARTS) this.startedTurns.delete(this.startedTurns.values().next().value!);
    if (origin !== "input") return null;
    const entry = this.admission.inputStartingTurn(turnId);
    return entry && !this.published.has(entry.sequence) ? this.take(entry.sequence, entry.message, turnId) : null;
  }

  /**
   * A forwarded input whose turn has already started: its row, published at its forward, in that turn. That is an input
   * appended to the running turn, or a start the runtime joined to a turn it had started on its own (autobyteus-695).
   * Null when its row is published, or when its turn's start is still to come (it brings the row).
   */
  forwardedRow(claim: AgentRunInputDispatchClaim, turnId: string | null): AgentRunInputRow | null {
    if (this.published.has(claim.entrySequence)) return null;
    if (claim.dispatch.kind === "append_to_active_turn") return this.take(claim.entrySequence, claim.dispatch.message, claim.dispatch.turnId);
    return turnId && this.startedTurns.has(turnId) ? this.take(claim.entrySequence, claim.dispatch.message, turnId) : null;
  }

  private take(sequence: number, message: AgentInputUserMessage, turnId: string): AgentRunInputRow {
    this.published.add(sequence);
    const prefaces = this.prefaces.get(sequence) ?? [];
    this.prefaces.delete(sequence);
    return { message, turnId, prefaces };
  }
}
