import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { codexRowAnswer, runSummaryAnswer } from '~/test-support/usageFigures';
import { getApolloClient } from '~/utils/apolloClient';
import { useTokenUsageRunStatisticsStore } from '../../tokenUsageRunStatistics';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: vi.fn() }));

const query = vi.fn();
const row = (overrides: Record<string, unknown>) => ({
  rowId: 'agent:run-1', rowKind: 'AGENT_RUN', runId: 'run-1', rootTeamRunId: null, displayName: 'Agent', summary: null,
  createdAt: '2041-07-01T11:00:00.000Z', createdTimeSource: 'RUN_HISTORY', figures: runSummaryAnswer(), children: [], ...overrides,
});

describe('tokenUsageStatistics store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    query.mockReset();
    vi.mocked(getApolloClient).mockReturnValue({ query } as never);
  });

  it('asks for the runs with usage in these days, a Team with its members (AC-009)', async () => {
    const member = row({ rowId: 'member:lead', rowKind: 'MEMBER_RUN', runId: 'lead', rootTeamRunId: 'team-1', displayName: 'lead',
      figures: runSummaryAnswer({ billedCost: null, unbilledApiPriceCost: 0.2, runtimeModels: [codexRowAnswer()] as never }) });
    query.mockResolvedValueOnce({ data: { tokenUsageTaskStatisticsInPeriod: { countsFrom: '2041-06-20T00:00:00.000Z', rows: [
      row({ rowId: 'team:team-1', rowKind: 'TEAM_RUN', runId: null, rootTeamRunId: 'team-1', displayName: 'Delivery Team', summary: 'Ship it', children: [member] }), row({})] } } });
    const store = useTokenUsageRunStatisticsStore();
    const fetched = store.fetchStatistics('2041-06-01', '2041-07-01');
    expect(store.loading).toBe(true);
    await fetched;
    expect(query).toHaveBeenCalledWith(expect.objectContaining({ variables: { startDate: '2041-06-01', endDate: '2041-07-01' }, fetchPolicy: 'network-only' }));
    expect(store.countsFrom).toBe('2041-06-20T00:00:00.000Z');
    expect(store.taskRows).toMatchObject([
      { rowKind: 'TEAM_RUN', runId: null, displayName: 'Delivery Team', summary: 'Ship it', figures: { billedCost: 0.51, runtimeModels: [{ modelDisplayName: 'Claude Sonnet 5.5' }] },
        children: [{ rowKind: 'MEMBER_RUN', runId: 'lead', figures: { billedCost: null, unbilledApiPriceCost: 0.2, runtimeModels: [{ billing: 'subscription' }] }, children: [] }] },
      { rowKind: 'AGENT_RUN', runId: 'run-1', children: [] },
    ]);
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it('keeps the error and stops loading when the node refuses', async () => {
    query.mockResolvedValueOnce({ data: null, errors: [{ message: 'statistics failed' }] });
    const store = useTokenUsageRunStatisticsStore();
    await expect(store.fetchStatistics('2041-06-01', '2041-07-01')).rejects.toThrow('statistics failed');
    expect(store.error).toBe('statistics failed');
    expect(store.loading).toBe(false);
  });
});
