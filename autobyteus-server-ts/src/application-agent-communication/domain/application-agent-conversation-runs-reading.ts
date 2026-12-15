/**
 * What the version-2 conversation read asks about the run behind a conversation, beyond its history (autobyteus-844,
 * contract A). Declared here, beside its asker; the application platform's execution scope implements it.
 */
export interface ApplicationAgentConversationRunsReading {
  /** The run's launch as stored (a Team member's own), live or not; `null` when the run has no record. */
  factsOf(run: ApplicationAgentConversationRunRef): Promise<Readonly<{
    runtimeKind: string;
    llmModelIdentifier: string;
    llmConfig: Readonly<Record<string, unknown>> | null;
  }> | null>;
  /** The turn whose failure can be continued now, or `null`. */
  continuableTurnOf(run: ApplicationAgentConversationRunRef): Promise<string | null>;
}

export type ApplicationAgentConversationRunRef =
  | Readonly<{ agentRunId: string }>
  | Readonly<{ teamRunId: string; memberRunId: string }>;
