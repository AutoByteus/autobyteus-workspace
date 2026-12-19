import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useTokenUsageMeterStore } from '../../tokenUsageMeterStore';
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: vi.fn() }));
const mapped = vi.hoisted(() => ({ map: (dto: any, id: any) => ({ ...dto, runId: id.runId, rootTeamRunId: id.rootTeamRunId ?? dto.rootTeamRunId, unitPrices: {} }) }));
vi.mock('~/services/agentStreaming/tokenUsageRunSummaryMapper', () => ({ mapTokenUsageRunSummaryDto: mapped.map }));
const summary = (revision: number, prompt: number) => ({ revision, usageReportCount: revision, latestPromptTokens: prompt, rootTeamRunId: 'team', missingPriceDimensions: [] });
const event = (n: number, prompt: number | null, shown: number) => ({ usage_event_id: `e${n}`, idempotency_key: `k${n}`, run_id: 'm', agent_run_id: 'm',
  reports_model_call: true, latest_prompt_tokens: prompt, missing_price_dimensions: [], observed_at: 't', api_cost_status: 'estimated', cache_state: 'unknown',
  run_summary_after_event: summary(n, shown) }) as any;
const read = (s: any) => ({ teamCard: s.getTeamMemberSummary({ teamRunId: 'team', agentRunId: 'm' })?.latestPromptTokens,
  runCard: s.getRunSummary('m')?.latestPromptTokens, reports: s.getTeamSummary('team')?.usageReportCount, note: s.isAwaitingPostCompactionReading('m') });
describe('probe 880', () => {
  beforeEach(() => setActivePinia(createPinia()));
  for (const order of ['agentFirst', 'teamFirst'] as const) it(order, () => {
    const s = useTokenUsageMeterStore() as any;
    const both = (e: any) => order === 'agentFirst'
      ? (s.applyTokenUsageUpdated(e), s.applyTeamTokenUsage('team', 'm', e)) : (s.applyTeamTokenUsage('team', 'm', e), s.applyTokenUsageUpdated(e));
    // The reading before the compaction is loaded from the server, as a member card hydrates.
    s.upsertRecordBackedTeamMemberSummary({ teamRunId: 'team', agentRunId: 'm', summary: { ...summary(1, 700080), runId: 'm', unitPrices: {} } });
    both(event(2, null, 700080)); s.markCompactionCompleted('m');
    console.log(order, 'after compaction', JSON.stringify(read(s)));
    both(event(3, 245776, 245776));
    console.log(order, 'after next call', JSON.stringify(read(s)));
    expect(true).toBe(true);
  });
});
