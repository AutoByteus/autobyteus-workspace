import type { UsageFigures } from '~/types/usageFigures';

export type TokenUsageTaskRowKind = 'TEAM_RUN' | 'AGENT_RUN' | 'MEMBER_RUN';

/** A run that had usage in the period, with the figures of its whole life (autobyteus-687, data contract C-6). */
export interface TokenUsageTaskStatisticsRow {
  rowId: string;
  rowKind: TokenUsageTaskRowKind;
  runId: string | null;
  rootTeamRunId: string | null;
  displayName: string;
  summary: string | null;
  createdAt: string;
  createdTimeSource: 'RUN_HISTORY' | 'FIRST_USAGE_OBSERVED';
  figures: UsageFigures;
  children: TokenUsageTaskStatisticsRow[];
}

export type TokenUsageTaskSortKey = 'createdAt' | 'totalCost' | 'input' | 'output' | 'runtime' | 'task';
export type TokenUsageSortDirection = 'asc' | 'desc';
