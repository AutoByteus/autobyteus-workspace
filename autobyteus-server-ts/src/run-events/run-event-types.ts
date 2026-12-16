/**
 * The node's run events (autobyteus-646 C-1): moments other parts of the node react to or learn from, never a copy of a
 * run's traces. One envelope for every kind; each kind has one `data` shape, defined here with it. Adding a kind adds its
 * `data` shape and its listeners; the envelope and the existing kinds don't change.
 */

/** `usage_limit_reached`: a run's turn failed because its runtime's usage limit is used up. */
export type UsageLimitReachedData = Readonly<{
  /** What failed. */
  runtimeKind: string;
  llmModelIdentifier: string;
  /** The runtime's models blocked by the same used-up limits, from the limits read at detection (at least the failed model). */
  blockedModels: readonly string[];
  /** When the runtime says the limit resets; `null` when it doesn't say. */
  resetAt: string | null;
}>;

/** Each kind's own `data`. */
export type RunEventDataByKind = Readonly<{
  usage_limit_reached: UsageLimitReachedData;
}>;

export type RunEventKind = keyof RunEventDataByKind;

/** The envelope: when it happened, what happened, the agent it is about, and the kind's own fields. */
export type RunEvent<K extends RunEventKind = RunEventKind> = Readonly<{
  at: string;
  kind: K;
  agentRunId: string;
  data: RunEventDataByKind[K];
}>;
