import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { AvailableAgentRuntimesReport } from '~/types/availableAgentRuntimes';

const query = vi.hoisted(() => vi.fn());
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ bindingRevision: 1, waitForBoundBackendReady: async () => true, lastReadyError: null }),
}));

import { forgetNodeRuntimeReading, readNodeRuntimes, resetOf } from '../nodeRuntimeReading';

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

  it('a GraphQL error is no reading', async () => {
    query.mockResolvedValue({ data: null, errors: [{ message: 'unavailable' }] });
    expect(await readNodeRuntimes()).toBeNull();
  });
});
