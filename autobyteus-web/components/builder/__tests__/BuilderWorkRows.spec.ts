import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { flushPromises, mount } from '@vue/test-utils';
import BuilderWorkRows from '../BuilderWorkRows.vue';
import { useBuilderRunsStore } from '~/stores/builderRunsStore';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useAgentRunStore } from '~/stores/agentRunStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { useAgentTeamRunStore } from '~/stores/agentTeamRunStore';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import type { RunHistoryItem, TeamRunHistoryItem } from '~/stores/runHistoryTypes';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { historyAgentRun, historyGroup, historyTeamRun } from '~/test-support/agentBuilderHistoryFixtures';

const io = vi.hoisted(() => ({
  query: vi.fn(), mutate: vi.fn(), toast: vi.fn(), push: vi.fn(), route: { path: '/agent-builder', query: {} as Record<string, string> },
}));
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }));
vi.mock('vue-router', () => ({ useRoute: () => io.route, useRouter: () => ({ push: io.push, replace: vi.fn() }) }));
vi.mock('~/composables/useToasts', () => ({ useToasts: () => ({ addToast: io.toast }) }));

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
/** A conversation of the Agent Builder, `age` days after the newest one, all of them older than a day. */
const builderRun = (age: number, overrides: Partial<RunHistoryItem> = {}) => historyAgentRun(`built-${age}`, {
  summary: `Built ${age}`, builderPage: 'AGENT_BUILDER' as const, lastActivityAt: hoursAgo(48 + age), ...overrides,
});
const show = (agentRuns: RunHistoryItem[], teamRuns: TeamRunHistoryItem[] = []) => {
  const groups = [historyGroup(agentRuns, teamRuns)];
  useRunHistoryStore().workspaceGroups = groups;
  useBuilderRunsStore().noteListed(groups);
};

let wrapper: ReturnType<typeof mount> | undefined;
const mountRows = async () => {
  wrapper = mount(BuilderWorkRows, {
    props: { page: 'agentBuilder' },
    attachTo: document.body,
    global: { stubs: { Icon: { props: ['icon'], template: '<span :data-icon="icon" />' } } },
  });
  await flushPromises();
  return wrapper;
};
const rowIds = () => wrapper!.findAll('[data-test="builder-work"]').map((row) => row.attributes('data-run-id'));
const row = (runId: string) => wrapper!.get(`[data-test="builder-work"][data-run-id="${runId}"]`);
const confirmButton = () => document.body.querySelector<HTMLButtonElement>('[data-test="builder-delete-confirm"]');
const deleteRow = async (runId: string) => {
  await row(runId).get('[data-test="builder-work-delete"]').trigger('click');
  await flushPromises();
  confirmButton()!.click();
  await flushPromises();
};

describe('BuilderWorkRows: the conversations of the Agent Builder (autobyteus-927)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    Object.assign(io.route, { path: '/agent-builder', query: {} });
  });
  afterEach(() => { wrapper?.unmount(); wrapper = undefined; document.body.innerHTML = ''; });

  it('lists only the conversations started there: the newest five, and the earlier ones when asked', async () => {
    show([...Array.from({ length: 7 }, (_, age) => builderRun(age)), historyAgentRun('ordinary', { lastActivityAt: hoursAgo(1) })]);
    await mountRows();
    expect(rowIds()).toEqual(['built-0', 'built-1', 'built-2', 'built-3', 'built-4']);
    expect(row('built-0').get('[data-test="builder-work-name"]').text()).toBe('Built 0');
    expect(wrapper!.get('[data-test="builder-work-rows"]').attributes('aria-label')).toBe('Your work with the Agent Builder');

    await wrapper!.get('[data-test="builder-work-earlier"]').trigger('click');
    expect(rowIds()).toHaveLength(7);
    expect(wrapper!.find('[data-test="builder-work-earlier"]').exists()).toBe(false);
  });

  it('keeps elsewhere in the app those of the last day only, and draws nothing without any', async () => {
    io.route.path = '/projects';
    show([builderRun(0, { lastActivityAt: hoursAgo(2) }), builderRun(1)]);
    await mountRows();
    expect(rowIds()).toEqual(['built-0']);
    expect(wrapper!.find('[data-test="builder-work-earlier"]').exists()).toBe(false);

    wrapper!.unmount();
    setActivePinia(createPinia());
    show([builderRun(1)]);
    await mountRows();
    expect(wrapper!.find('[data-test="builder-work-rows"]').exists()).toBe(false);
  });

  it('unfolds a team conversation to its members with its arrow', async () => {
    show([], [historyTeamRun('team-built', { summary: 'Build a team', builderPage: 'AGENT_BUILDER' as const })]);
    await mountRows();
    const arrow = row('team-built').get('[data-test="builder-work-arrow"]');
    expect(arrow.attributes('aria-expanded')).toBe('false');
    expect(row('team-built').text()).not.toContain('lead');
    await arrow.trigger('click');
    expect(arrow.attributes('aria-expanded')).toBe('true');
    expect(row('team-built').text()).toContain('lead');
  });

  it('deletes after the question only, and leaves the row when he keeps it', async () => {
    show([builderRun(0)]);
    const deleteRun = vi.spyOn(useRunHistoryStore(), 'deleteRun').mockResolvedValue(true);
    const terminate = vi.spyOn(useAgentRunStore(), 'terminateRun');
    await mountRows();
    await row('built-0').get('[data-test="builder-work-delete"]').trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('Delete this conversation?');
    expect(confirmButton()!.textContent?.trim()).toBe('Delete');
    expect(deleteRun).not.toHaveBeenCalled();

    const keep = [...document.body.querySelectorAll('button')].find((button) => button.textContent?.trim() === 'Cancel')!;
    keep.click();
    await flushPromises();
    expect(confirmButton()).toBeNull();
    expect(deleteRun).not.toHaveBeenCalled();

    await deleteRow('built-0');
    expect(deleteRun).toHaveBeenCalledExactlyOnceWith('built-0');
    expect(terminate).not.toHaveBeenCalled();
    expect(io.push).not.toHaveBeenCalled();
  });

  it('stops a conversation that still works before deleting it, and keeps it when the stop is refused', async () => {
    show([builderRun(0, { isActive: true, status: 'running' as RunHistoryItem['status'] })]);
    const deleteRun = vi.spyOn(useRunHistoryStore(), 'deleteRun').mockResolvedValue(true);
    const terminate = vi.spyOn(useAgentRunStore(), 'terminateRun').mockResolvedValue(false);
    await mountRows();
    await row('built-0').get('[data-test="builder-work-delete"]').trigger('click');
    await flushPromises();
    expect(confirmButton()!.textContent?.trim()).toBe('Stop and delete');
    confirmButton()!.click();
    await flushPromises();
    expect(terminate).toHaveBeenCalledExactlyOnceWith('built-0');
    expect(deleteRun).not.toHaveBeenCalled();

    terminate.mockResolvedValue(true);
    await deleteRow('built-0');
    expect(deleteRun).toHaveBeenCalledExactlyOnceWith('built-0');
    expect(terminate.mock.invocationCallOrder[1]!).toBeLessThan(deleteRun.mock.invocationCallOrder[0]!);
  });

  it('stops and deletes a team conversation through the team operations', async () => {
    show([], [historyTeamRun('team-built', { builderPage: 'AGENT_BUILDER' as const, isActive: true })]);
    const deleteTeamRun = vi.spyOn(useRunHistoryStore(), 'deleteTeamRun').mockResolvedValue(true);
    const terminate = vi.spyOn(useAgentTeamRunStore(), 'terminateTeamRun').mockResolvedValue(true);
    await mountRows();
    await deleteRow('team-built');
    expect(terminate).toHaveBeenCalledExactlyOnceWith('team-built');
    expect(deleteTeamRun).toHaveBeenCalledExactlyOnceWith('team-built');
  });

  it('leaves the open conversation for the main page before it deletes it', async () => {
    show([builderRun(0), builderRun(1)]);
    const createdAt = hoursAgo(48);
    const state = new AgentRunState('built-0', { id: 'built-0', createdAt, updatedAt: createdAt, messages: [] });
    useAgentContextsStore().runs.set('built-0', new AgentContext({
      agentDefinitionId: 'writer', agentDefinitionName: 'Writer', llmModelIdentifier: 'model', runtimeKind: 'autobyteus',
      workspaceId: null, workspaceMetadata: null, autoExecuteTools: false, isLocked: true,
    }, state));
    useAgentSelectionStore().selectRunWithoutShellNavigation('built-0');
    Object.assign(io.route, { path: '/chat', query: { id: 'built-0' } });
    const deleteRun = vi.spyOn(useRunHistoryStore(), 'deleteRun').mockResolvedValue(true);
    await mountRows();
    expect(row('built-0').get('[data-test="builder-work-row"]').attributes('aria-current')).toBe('page');

    await deleteRow('built-1');
    expect(io.push).not.toHaveBeenCalled();

    await deleteRow('built-0');
    expect(io.push).toHaveBeenCalledExactlyOnceWith('/agent-builder');
    expect(deleteRun).toHaveBeenLastCalledWith('built-0');
    expect(io.push.mock.invocationCallOrder[0]!).toBeLessThan(deleteRun.mock.invocationCallOrder[1]!);
  });
});
