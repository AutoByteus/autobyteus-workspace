import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { flushPromises } from '@vue/test-utils';
import {
  rereadAgentStreamUsage, rereadOrgStreamUsage, rereadTeamStreamUsage,
} from '~/services/agentStreaming/tokenUsageReconnectRead';
import { getApolloClient } from '~/utils/apolloClient';
import { useTokenUsageMeterStore } from '../../tokenUsageMeterStore';
import { emptyTeamAggregate } from '../../tokenUsageTeamAggregate';
import type { TokenUsageRunSummary } from '~/types/tokenUsageMeter';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: vi.fn() }));

const query = vi.fn();
const member = { teamRunId: 'team', agentRunId: 'agent' };
const teamSubject = { kind: 'teamMember', ...member, memberAddress: '/lead' } as const;
const org = { orgRunId: 'org', agentRunId: 'agent', memberAddress: '/lead' };
const run = { kind: 'run', runId: 'agent' } as const;
const read = (field: string, revision: number) => ({
  data: { [field]: {
    ...emptyTeamAggregate('team'), runId: field === 'getTeamRunTokenUsageSummary' ? 'team' : 'agent',
    rootTeamRunId: field.startsWith('getTeam') ? 'team' : null,
    latestPromptTokens: revision === 1 ? 700080 : 245776, revision, totalTokens: revision * 100,
  } },
});

type Projection = {
  name: string;
  field: string;
  open(): Promise<TokenUsageRunSummary | null>;
  snapshot(): void;
  current(): TokenUsageRunSummary | null;
  initialField?: string;
  serial?: boolean;
};

const store = useTokenUsageMeterStore;
const exact = {
  field: 'getAgentRunTokenUsageSummary',
  open: () => store().fetchAgentRunSummary('agent'),
  current: () => store().getRunSummary('agent'),
};
const orgMember = {
  ...exact,
  initialField: 'getAgentOrgMemberTokenUsageSummary',
  open: () => store().fetchAgentOrgMemberSummary(org),
};
const projections: Projection[] = [
  { ...exact, name: 'delegated agent', snapshot: () => rereadAgentStreamUsage(run) },
  { ...exact, name: 'delegated Team member', snapshot: () => rereadAgentStreamUsage(teamSubject) },
  { ...orgMember, name: 'Org direct agent, member stream',
    snapshot: () => rereadAgentStreamUsage({ kind: 'agentOrgMember', ...org }) },
  { ...orgMember, name: 'Org direct agent, root stream', snapshot: () => rereadOrgStreamUsage(['agent', 'unused']) },
  { ...orgMember, name: 'Org Team member', open: () => store().fetchAgentOrgMemberSummary({ ...org, memberAddress: '/team/lead' }),
    snapshot: () => rereadOrgStreamUsage(['unused', 'agent']) },
  { name: 'Team member', field: 'getTeamMemberTokenUsageSummary',
    open: () => store().fetchTeamMemberSummary(member), current: () => store().getTeamMemberSummary(member),
    snapshot: () => rereadTeamStreamUsage('team', ['unused', 'agent']) },
  { name: 'standalone roll-up', field: 'getStandaloneRunTokenUsageSummary', serial: true,
    open: () => store().fetchStandaloneRunSummary('agent'), current: () => store().getStandaloneRunSummary('agent'),
    snapshot: () => rereadAgentStreamUsage(run) },
  { name: 'Team total', field: 'getTeamRunTokenUsageSummary', serial: true,
    open: () => store().fetchTeamRunSummary('team'), current: () => store().getTeamSummary('team'),
    snapshot: () => {
      const generation = store().getTeamRunSummaryHydrationGeneration('team');
      rereadTeamStreamUsage('team', ['unused']);
      expect(store().getTeamRunSummaryHydrationGeneration('team')).toBe(generation + 1);
      expect(store().needsTeamRunSummaryHydration('team')).toBe(true);
      // The visible scope's watcher starts the read unless one is running.
      void store().fetchTeamRunSummary('team').catch(() => {});
    } },
];

beforeEach(() => {
  setActivePinia(createPinia());
  query.mockReset();
  vi.mocked(getApolloClient).mockReturnValue({ query } as any);
});

it('does not request unused projections or peer runs', async () => {
  rereadTeamStreamUsage('team', ['agent']);
  rereadOrgStreamUsage(['agent']);
  rereadAgentStreamUsage(run);
  expect(store().getTeamRunSummaryHydrationGeneration('team')).toBe(0);
  expect(query).not.toHaveBeenCalled();
  query.mockResolvedValueOnce(read(exact.field, 1));
  await exact.open();
  rereadAgentStreamUsage({ kind: 'peerRun', nodeId: 'node', runId: 'agent', agentRunId: 'agent' });
  expect(query).toHaveBeenCalledTimes(1);
});

describe.each(projections)('$name on snapshot', ({ field, initialField = field, open, current, snapshot, serial }) => {
  it.each(['loaded', 'first failed', 'failed refresh', 'running succeeds', 'running fails'])('refreshes: %s', async (state) => {
    const running = state.startsWith('running');
    const old = read(initialField, 1);
    let finish!: () => void;
    if (state === 'failed refresh') {
      query.mockResolvedValueOnce(old);
      await open();
      query.mockClear();
    }
    query.mockImplementationOnce(() => new Promise((resolve, reject) => {
      finish = () => state === 'loaded' || state === 'running succeeds' ? resolve(old) : reject(new Error('offline'));
    })).mockResolvedValueOnce(read(field, 2));
    const prior = open().catch(() => null);
    if (!running) {
      finish();
      await prior;
    }
    snapshot();
    if (running) {
      expect(query).toHaveBeenCalledTimes(serial ? 1 : 2);
      await flushPromises();
      finish();
      await prior;
    }
    await flushPromises();
    expect(query).toHaveBeenCalledTimes(2);
    const options = query.mock.calls[1]![0];
    expect(options.query.definitions.find((d: { kind: string }) => d.kind === 'OperationDefinition').name.value)
      .toBe('G' + field.slice(1));
    if (!serial) expect(options.context.queryDeduplication).toBe(false);
    expect(current()).toMatchObject({ revision: 2, latestPromptTokens: 245776, totalTokens: 200 });
  });

  it('keeps the previous value on failure, with no unsolicited retry', async () => {
    query.mockResolvedValueOnce(read(initialField, 1)).mockRejectedValueOnce(new Error('lost again'));
    await open();
    snapshot();
    await flushPromises();
    expect(current()?.revision).toBe(1);
    expect(query).toHaveBeenCalledTimes(2);
    query.mockResolvedValueOnce(read(field, 2));
    snapshot();
    await flushPromises();
    expect(current()?.revision).toBe(2);
  });
});
