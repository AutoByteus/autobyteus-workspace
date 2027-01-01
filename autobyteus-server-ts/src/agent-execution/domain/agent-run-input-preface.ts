import type { AgentRun } from "./agent-run.js";

/**
 * A platform notice waiting for a run's next external input. `text` goes to the provider in
 * front of the input; `presentation` is published as the run's system notice once delivered.
 */
export type AgentRunPreface = Readonly<{
  id: string;
  text: string;
  presentation: Readonly<{ senderId: string; content: string }>;
  /**
   * False when memory must not keep the text as its own notice row, because the conversation already shows the notice
   * another way (the runtime hand-over's marker, autobyteus-654 I1). Absent: kept.
   */
  recordAsNotice?: boolean;
}>;

/** The dispatch a notice would ride on: a turn start, or input appended to the active turn. */
export type AgentRunPrefaceContext = Readonly<{
  dispatchKind: "start_turn" | "append_to_active_turn";
}>;

/**
 * Every notice eligible for this dispatch, in source order. Taking them puts them in flight;
 * each is delivered if forwarded to the provider, otherwise returned to pending. A failing
 * port must never prevent the dispatch of the input itself.
 */
export interface AgentRunInputPreface {
  takePrefaces(run: AgentRun, context: AgentRunPrefaceContext): Promise<readonly AgentRunPreface[]>;
  prefaceDelivered(run: AgentRun, preface: AgentRunPreface, turnId: string | null): void;
  prefaceReturned(run: AgentRun, preface: AgentRunPreface): void;
}
