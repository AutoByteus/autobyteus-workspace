import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentRunPreface } from "../domain/agent-run-input-preface.js";
import type { AgentRunInputDispatchClaim } from "./agent-run-input-admission-state.js";
import type { AgentRunInputRow, AgentRunInputRowSource } from "./agent-run-input-rows.js";

type TurnStartLookup = Readonly<{
  inputStartingTurn(turnId: string): Readonly<{ sequence: number; message: AgentInputUserMessage }> | null;
}>;

/**
 * autobyteus-688 C-3: one run's input rows. It answers the row step's "which input starts this turn" from the run's
 * admission state, publishes each input's row once (a recovery dispatch of an input whose row was published starts no
 * second one), and holds the platform notice combined into an input's dispatch until that input's row is published.
 */
export class AgentRunInputRowLedger implements AgentRunInputRowSource {
  private readonly published = new Set<number>();
  private readonly prefaces = new Map<number, AgentRunPreface>();

  constructor(private readonly admission: TurnStartLookup) {}

  /** The notice combined into a claim's dispatch: published after the claim's row. */
  holdPreface(claim: AgentRunInputDispatchClaim, preface: AgentRunPreface): void {
    if (!this.published.has(claim.entrySequence)) this.prefaces.set(claim.entrySequence, preface);
  }

  /** A dispatch that was not forwarded returns its notice to pending: its input no longer carries it. */
  dropPreface(claim: AgentRunInputDispatchClaim): void {
    this.prefaces.delete(claim.entrySequence);
  }

  inputStartingTurn(turnId: string): AgentRunInputRow | null {
    const entry = this.admission.inputStartingTurn(turnId);
    return entry && !this.published.has(entry.sequence) ? this.take(entry.sequence, entry.message, turnId) : null;
  }

  /** An input appended to the running turn: its row, published at its forward, with the running turn's id. */
  appendedRow(claim: AgentRunInputDispatchClaim): AgentRunInputRow | null {
    if (claim.dispatch.kind !== "append_to_active_turn" || this.published.has(claim.entrySequence)) return null;
    return this.take(claim.entrySequence, claim.dispatch.message, claim.dispatch.turnId);
  }

  private take(sequence: number, message: AgentInputUserMessage, turnId: string): AgentRunInputRow {
    this.published.add(sequence);
    const preface = this.prefaces.get(sequence) ?? null;
    this.prefaces.delete(sequence);
    return { message, turnId, preface };
  }
}
