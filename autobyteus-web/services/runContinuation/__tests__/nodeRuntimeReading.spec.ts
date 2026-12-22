import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { AvailableAgentRuntimesReport } from '~/types/availableAgentRuntimes';

const query = vi.hoisted(() => vi.fn());
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ bindingRevision: 1, waitForBoundBackendReady: async () => true, lastReadyError: null }),
}));

import { forgetNodeRuntimeReading, nodeRuntimeReadingVersion, readNodeRuntimes, resetOf } from '../nodeRuntimeReading';

const REPORT: AvailableAgentRuntimesReport = {
  checkedAt: '2026-12-10T10:00:00.000Z',
  agentRuntimes: [
    { runtime: 'codex_app_server', name: 'Codex', limits: 'not reported', models: [
      { id: 'gpt-5.5', name: 'GPT 5.5', blocked: { until: '2026-12-10T12:50:00.000Z', by: 'Weekly' } }, { id: 'gpt-5.4', name: 'GPT 5.4' }] },
    { runtime: 'claude_agent_sdk', name: 'Claude', limits: 'not reported', models: 'unknown: not signed in' },
    { runtime: 'autobyteus', name: 'AutoByteus', providers: [
      { provider: 'OPENAI', models: [{ id: 'gpt-4o', name: 'GPT 4o', blocked: { until: null, by: 'quota' } }] },
      { provider: 'CUSTOM', models: 'unknown: unreachable' }] },
  ],
};

beforeEach(() => { setActivePinia(createPinia()); forgetNodeRuntimeReading(); query.mockReset(); });
afterEach(() => vi.restoreAllMocks());

describe('resetOf (autobyteus-83 DEC-010: the reset is read, never stored)', () => {
  it('names when the failed model\'s block ends, from the node\'s reading', () => {
    expect(resetOf(REPORT, 'codex_app_server', 'gpt-5.5')).toBe('2026-12-10T12:50:00.000Z');
  });

  it('is null when the node does not know it: another model, an unreadable runtime, a block with no end, no reading', () => {
    expect(resetOf(REPORT, 'codex_app_server', 'gpt-5.4')).toBeNull();
    expect(resetOf(REPORT, 'claude_agent_sdk', 'sonnet')).toBeNull();
    expect(resetOf(REPORT, 'autobyteus', 'gpt-4o')).toBeNull();
    expect(resetOf(REPORT, 'grok_build', 'x')).toBeNull();
    expect(resetOf(null, 'codex_app_server', 'gpt-5.5')).toBeNull();
  });
});

describe('readNodeRuntimes', () => {
  it('one reading serves every card shown together, and a reading is current for a short while', async () => {
    query.mockResolvedValue({ data: { availableAgentRuntimes: REPORT }, errors: undefined });
    const [first, second] = await Promise.all([readNodeRuntimes(), readNodeRuntimes()]);
    expect(first).toBe(REPORT);
    expect(second).toBe(REPORT);
    expect(await readNodeRuntimes()).toBe(REPORT);
    expect(query).toHaveBeenCalledOnce();
    await readNodeRuntimes({ force: true });
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('a node that cannot answer is no reading (null), and the next call asks again', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    query.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ data: { availableAgentRuntimes: REPORT } });
    expect(await readNodeRuntimes()).toBeNull();
    expect(await readNodeRuntimes()).toBe(REPORT);
  });

  it('says that its readings were forgotten, so that what shows them reads again (autobyteus-902)', () => {
    const before = nodeRuntimeReadingVersion.value;
    forgetNodeRuntimeReading();
    expect(nodeRuntimeReadingVersion.value).toBe(before + 1);
  });

  it('a GraphQL error is no reading', async () => {
    query.mockResolvedValue({ data: null, errors: [{ message: 'unavailable' }] });
    expect(await readNodeRuntimes()).toBeNull();
  });
});

describe('account-specific reset readings', () => {
  const reading = (accountIdentityId: string, until: string): AvailableAgentRuntimesReport => ({
    checkedAt: 'test', agentRuntimes: [{ runtime: 'codex_app_server', name: 'Codex', accountIdentityId, limits: 'not reported',
      models: [{ id: 'gpt-5.5', name: 'GPT', blocked: { by: 'Weekly', until } }] }],
  });
  const reset = (report: AvailableAgentRuntimesReport | null, id?: string) => resetOf(report, 'codex_app_server', 'gpt-5.5', id);
  const old = reading('default', '2027-01-02T10:45:00.000Z');
  const work = reading('work', '2027-01-02T13:00:00.000Z');

  it('selects by process identity, not label, matching legacy records only on a single line', () => {
    expect(reset(old)).toBe('2027-01-02T10:45:00.000Z');
    expect(reset(old, 'work')).toBeUndefined();
    expect(resetOf(work, 'codex_app_server', 'gpt-5.5', undefined, 2)).toBeNull();
    expect(reset(work, 'removed')).toBeUndefined();
    expect(reset(work, 'work')).toBe('2027-01-02T13:00:00.000Z');
    expect(reset(REPORT)).toBe('2026-12-10T12:50:00.000Z');
  });

  it('shares one mismatch retry across replayed cards, skips just-read data, and forgets after Use', async () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
    for (const value of [old, work, old]) query.mockResolvedValueOnce({ data: { availableAgentRuntimes: value } });
    const retry = () => readNodeRuntimes({ retryMismatch: true });
    expect(await readNodeRuntimes()).toBe(old);
    expect(await retry()).toBe(old);
    clock.mockReturnValue(3100);
    expect(await Promise.all([retry(), retry()])).toEqual([work, work]);
    clock.mockReturnValue(7000);
    expect(await retry()).toBe(work);
    expect(query).toHaveBeenCalledTimes(2);
    forgetNodeRuntimeReading();
    expect(await readNodeRuntimes()).toBe(old);
    expect(query).toHaveBeenCalledTimes(3);
  });
});
