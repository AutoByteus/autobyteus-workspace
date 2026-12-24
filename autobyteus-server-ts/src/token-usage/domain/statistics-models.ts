import type { NamedUsageFigures } from "./usage-figures.js";

export type TokenUsageCreatedTimeSource = "RUN_HISTORY" | "FIRST_USAGE_OBSERVED";
export type TokenUsageTaskStatisticsRowKind = "TEAM_RUN" | "AGENT_RUN" | "MEMBER_RUN";

/** A run that had usage in the period, with the figures of its whole life (data contract, C-6). */
export interface TokenUsageTaskStatisticsRow {
  rowId: string;
  rowKind: TokenUsageTaskStatisticsRowKind;
  runId: string | null;
  rootTeamRunId: string | null;
  displayName: string;
  summary: string | null;
  createdAt: string;
  createdTimeSource: TokenUsageCreatedTimeSource;
  figures: NamedUsageFigures;
  children: TokenUsageTaskStatisticsRow[];
}

export interface TokenUsageTaskStatisticsResult {
  rows: TokenUsageTaskStatisticsRow[];
  /** Set when the period starts before the days of a run's usage were recorded: since when they are. */
  countsFrom: Date | null;
}
