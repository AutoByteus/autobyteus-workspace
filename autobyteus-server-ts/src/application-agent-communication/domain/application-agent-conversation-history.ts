import type { HistoryPageAt, HistoryRead } from "../../run-history/projection/history-window.js";

/**
 * The stored history of an application's runs, by whole turns, that the conversation read asks for (autobyteus-789).
 * Declared here, beside its asker; the application platform's execution scope implements it (SR-013).
 */
export interface ApplicationAgentConversationHistory {
  agentRunHistory(runId: string, page: HistoryPageAt | null): Promise<HistoryRead>;
  teamMemberHistory(teamRunId: string, memberRunId: string, page: HistoryPageAt | null): Promise<HistoryRead>;
}
