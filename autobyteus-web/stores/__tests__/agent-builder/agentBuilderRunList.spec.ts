import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useBuilderRunListStore, type BuilderRowsView } from '~/stores/builderRunListStore';
import { useBuilderRunsStore } from '~/stores/builderRunsStore';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { useUserActionRequestsStore } from '~/stores/userActionRequestsStore';
import { historyAgentRun, historyGroup } from '~/test-support/agentBuilderHistoryFixtures';
import { AgentStatus } from '~/types/agent/AgentStatus';

const NOW = Date.parse('2026-12-20T12:00:00.000Z');
const hoursAgo = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
/** `run-1` is the newest, `run-9` the oldest; the first two are of the last day. */
const AGES = [1, 20, 30, 40, 50, 60, 70, 80, 90];

const view = (overrides: Partial<BuilderRowsView>): BuilderRowsView => ({
  inPlace: true, openRunId: null, earlierShown: false, now: NOW, ...overrides,
});

describe('which conversations of the Agent Builder stand below its menu item (autobyteus-927)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    const history = useRunHistoryStore();
    history.workspaceGroups = [historyGroup(AGES.map((age, index) => historyAgentRun(`run-${index + 1}`, {
      builderPage: 'AGENT_BUILDER' as const,
      lastActivityAt: hoursAgo(age),
      // The eighth works; it is old.
      ...(index === 7 ? { status: AgentStatus.Running, isActive: true } : {}),
    })), [])];
    useBuilderRunsStore().noteListed(history.workspaceGroups);
    useUserActionRequestsStore().applyMessage({ type: 'USER_ACTION_REQUESTS', payload: { requests: [
      { requestId: 'ua_1234567890', agentRunId: 'run-9', runIds: ['run-9'] },
    ] } });
  });

  const standing = (overrides: Partial<BuilderRowsView>) =>
    useBuilderRunListStore('agentBuilder').standing(view(overrides)).map((entry) => entry.runId);

  it('in the place: the newest five, the working one, the waiting one and the open one', () => {
    expect(standing({ openRunId: 'run-7' })).toEqual(['run-1', 'run-2', 'run-3', 'run-4', 'run-5', 'run-7', 'run-8', 'run-9']);
  });

  it('in the place, all of them once he asked for the earlier ones', () => {
    expect(standing({ earlierShown: true })).toHaveLength(9);
  });

  it('on every other page: those of the last day, the working one and the waiting one', () => {
    expect(standing({ inPlace: false })).toEqual(['run-1', 'run-2', 'run-8', 'run-9']);
  });
});
