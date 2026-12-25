import { defineStore } from 'pinia';
import type {
  GetTokenUsageTaskStatisticsInPeriodQuery,
  GetTokenUsageTaskStatisticsInPeriodQueryVariables,
  TokenUsageTaskStatisticsRowFieldsFragment,
} from '~/generated/graphql';
import { GET_TOKEN_USAGE_TASK_STATISTICS } from '~/graphql/queries/token_usage_run_statistics_queries';
import { toUsageFigures } from '~/services/agentStreaming/tokenUsageRunSummaryMapper';
import type { TokenUsageTaskStatisticsRow } from '~/types/tokenUsageRunStatistics';
import { getApolloClient } from '~/utils/apolloClient';

const toRow = (row: TokenUsageTaskStatisticsRowFieldsFragment, children: TokenUsageTaskStatisticsRow[] = []): TokenUsageTaskStatisticsRow => ({
  rowId: row.rowId,
  rowKind: row.rowKind as TokenUsageTaskStatisticsRow['rowKind'],
  runId: row.runId ?? null,
  rootTeamRunId: row.rootTeamRunId ?? null,
  displayName: row.displayName,
  summary: row.summary ?? null,
  createdAt: row.createdAt,
  createdTimeSource: row.createdTimeSource as TokenUsageTaskStatisticsRow['createdTimeSource'],
  figures: toUsageFigures(row.figures),
  children,
});

/** The runs that had usage in the chosen UTC days, each with the figures of its whole life. */
export const useTokenUsageRunStatisticsStore = defineStore('tokenUsageRunStatistics', {
  state: () => ({
    taskRows: [] as TokenUsageTaskStatisticsRow[],
    /** Set when the days start before the days of a run's usage were recorded: since when they are. */
    countsFrom: null as string | null,
    loading: false,
    error: null as string | null,
  }),
  actions: {
    /** Both days (`YYYY-MM-DD`) are included. */
    async fetchStatistics(startDate: string, endDate: string): Promise<void> {
      this.loading = true;
      this.error = null;
      try {
        const { data, errors } = await getApolloClient().query<
          GetTokenUsageTaskStatisticsInPeriodQuery, GetTokenUsageTaskStatisticsInPeriodQueryVariables
        >({ query: GET_TOKEN_USAGE_TASK_STATISTICS, variables: { startDate, endDate }, fetchPolicy: 'network-only' });
        if (errors?.length) throw new Error(errors.map((error: { message: string }) => error.message).join(', '));
        const { rows, countsFrom } = data.tokenUsageTaskStatisticsInPeriod;
        this.taskRows = rows.map((row) => toRow(row, row.children.map((child) => toRow(child))));
        this.countsFrom = countsFrom ?? null;
      } catch (error: unknown) {
        this.error = error instanceof Error ? error.message : 'unknown';
        throw error;
      } finally {
        this.loading = false;
      }
    },
  },
});
