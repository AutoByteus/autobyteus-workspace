import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { flushPromises, mount } from '@vue/test-utils';
import BuilderWorkRows from '../BuilderWorkRows.vue';
import { useAgentRunCollaborationStore } from '~/stores/agentRunCollaborationStore';
import { useAppLayoutStore } from '~/stores/appLayoutStore';
import { useDelegatedRunsStore } from '~/stores/delegatedRunsStore';
import { useRunTreeStore } from '~/stores/runTreeStore';
import { useTaskWorkerTaskStore } from '~/stores/taskWorkerTaskStore';
import { useWorkspaceCenterViewStore } from '~/stores/workspaceCenterViewStore';
import { buildMultiTeamContext, multiTeamView } from '~/services/agentCollaboration/__tests__/agentRootMultiTeamFixture';
import { multiTeamTree, teamRows } from '~/test-support/runTreeFixtures';
import AgentRunTaskRows from '~/components/workspace/history/AgentRunTaskRows.vue';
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
const showChat = (runId: string) => {
  const createdAt = hoursAgo(48);
  const state = new AgentRunState(runId, { id: runId, createdAt, updatedAt: createdAt, messages: [] });
  useAgentContextsStore().runs.set(runId, new AgentContext({
    agentDefinitionId: 'writer', agentDefinitionName: 'Writer', llmModelIdentifier: 'model', runtimeKind: 'autobyteus',
    workspaceId: null, workspaceMetadata: null, autoExecuteTools: false, isLocked: true,
  }, state));
  useAgentSelectionStore().selectRunWithoutShellNavigation(runId);
  Object.assign(io.route, { path: '/chat', query: { id: runId } });
};
const mountRows = async (page: 'agentBuilder' | 'appBuilder' = 'agentBuilder') => {
  wrapper = mount(BuilderWorkRows, {
    props: { page },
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

describe('BuilderWorkRows: conversations below each builder', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    io.query.mockResolvedValue({ data: { agentDefinitions: [], agentTeamDefinitions: [] } });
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
    useRunTreeStore().streamSnapshot({ kind: 'agent_team', runId: 'team-built' },
      teamRows('team-built', '', 0, ['team-built-lead']).map(r => r.kind === 'team' ? { ...r, parentKey: null } : r));
    show([], [historyTeamRun('team-built', { summary: 'Build a team', builderPage: 'AGENT_BUILDER' as const })]);
    await mountRows();
    const arrow = row('team-built').get('[data-test="builder-work-arrow"]');
    const button = row('team-built').get('[data-test="builder-work-row"]');
    expect(button.attributes('aria-expanded')).toBe('false');
    expect(arrow.attributes('aria-expanded')).toBe('false');
    expect(row('team-built').text()).not.toContain('lead');
    await arrow.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('true');
    expect(arrow.attributes('aria-expanded')).toBe('true');
    expect(row('team-built').text()).toContain('lead');
  });

  describe('App Builder conversations', () => {
    const host = { kind: 'agent' as const, runId: 'reading' };
    const button = () => row(host.runId).get('[data-test="builder-work-row"]');
    const arrow = () => row(host.runId).get('[data-test="builder-work-arrow"]');
    const delegate = (count = 1) => useRunTreeStore().streamSnapshot(host, multiTeamTree(count, host.runId).rows);
    const prepare = (hasCollaboration = true) => {
      show([historyAgentRun(host.runId, { builderPage: 'APP_BUILDER', lastActivityAt: hoursAgo(2), hasCollaboration })]);
      useAgentRunCollaborationStore().contexts = { reading: buildMultiTeamContext(multiTeamView(1, host.runId)) };
      vi.spyOn(useTaskWorkerTaskStore(), 'retain').mockReturnValue(() => {});
      vi.spyOn(useDelegatedRunsStore(), 'ensureOpen').mockImplementation(() => {});
      if (hasCollaboration) delegate();
      return vi.spyOn(useRunHistoryStore(), 'selectTreeRun').mockResolvedValue({ disposition: 'committed' });
    };

    it('opens and unfolds on the row, retains the choice across menu mounts and new parts, but not a restart', async () => {
      io.route.path = '/projects';
      const select = prepare();
      await mountRows('appBuilder');
      expect(button().attributes('aria-expanded')).toBe('false');
      expect(row(host.runId).get('[role=tree]').isVisible()).toBe(false);
      await button().trigger('click');
      await flushPromises();
      expect(button().attributes('aria-expanded')).toBe('true');
      expect(select).toHaveBeenCalledOnce();
      expect(wrapper!.emitted('run-selected')).toEqual([[{ type: 'agent', runId: host.runId }]]);

      wrapper!.unmount();
      io.route.path = '/app-builder';
      await mountRows('appBuilder');
      expect(row(host.runId).get('[role=tree]').isVisible()).toBe(true);
      delegate(0);
      await flushPromises();
      expect(button().attributes('aria-expanded')).toBeUndefined();
      delegate(2);
      await flushPromises();
      expect(arrow().attributes('aria-expanded')).toBe('true');
      expect(row(host.runId).findAll('[role=treeitem]')).toHaveLength(2);

      wrapper!.unmount();
      setActivePinia(createPinia());
      prepare();
      await mountRows('appBuilder');
      expect(button().attributes('aria-expanded')).toBe('false');
    });

    it('remembers opening before delegation and does not ask for a view without collaboration', async () => {
      const select = prepare(false);
      const inspect = vi.spyOn(useAgentRunCollaborationStore(), 'ensureStoredView');
      await mountRows('appBuilder');
      expect(button().attributes('aria-expanded')).toBeUndefined();
      await button().trigger('click');
      expect(select).toHaveBeenCalledOnce();
      expect(inspect).not.toHaveBeenCalled();
      delegate();
      await flushPromises();
      expect(button().attributes('aria-expanded')).toBe('true');
      expect(row(host.runId).get('[role=tree]').isVisible()).toBe(true);
    });

    it('only toggles on the open row; the arrow never opens; locating a Task never folds', async () => {
      const select = prepare();
      showChat(host.runId);
      useAppLayoutStore().openMobileMenu();
      await mountRows('appBuilder');
      expect(button().attributes('aria-current')).toBe('page');
      expect(button().attributes('aria-expanded')).toBe('false');
      useWorkspaceCenterViewStore().showConfig();
      await button().trigger('click');
      expect(useWorkspaceCenterViewStore().mode).toBe('chat');
      expect(button().classes()).toContain('bg-gray-100');
      expect(arrow().attributes('aria-expanded')).toBe('true');
      await button().trigger('click');
      expect(button().attributes('aria-expanded')).toBe('false');
      await arrow().trigger('click');
      expect(button().attributes('aria-expanded')).toBe('true');
      expect(select).not.toHaveBeenCalled();
      expect(wrapper!.emitted('run-selected')).toBeUndefined();
      expect(useAppLayoutStore().isMobileMenuOpen).toBe(true);

      wrapper!.getComponent(AgentRunTaskRows).vm.$emit('open-run');
      await flushPromises();
      expect(select).toHaveBeenCalledOnce();
      expect(button().attributes('aria-expanded')).toBe('true');
    });

    it('marks the selected member instead; a click on the parent returns to it and closes the same-route drawer', async () => {
      const select = prepare();
      showChat(host.runId);
      await mountRows('appBuilder');
      await arrow().trigger('click');
      const team = row(host.runId).get('[data-node-kind=agent_team]');
      await team.trigger('click');
      await flushPromises();
      expect(row(host.runId).get('[data-agent-run-id="software-team-0-member-0"]').attributes('aria-selected')).toBe('true');
      expect(button().attributes('aria-current')).toBeUndefined();
      expect(button().classes()).not.toContain('bg-gray-100');
      await arrow().trigger('click');
      useAppLayoutStore().openMobileMenu();
      await button().trigger('click');
      await flushPromises();
      expect(select).toHaveBeenCalledTimes(2);
      expect(useAgentRunCollaborationStore().selectedChild(host.runId)).toBeNull();
      expect(button().attributes('aria-current')).toBe('page');
      expect(button().classes()).toContain('bg-gray-100');
      expect(button().attributes('aria-expanded')).toBe('true');
      expect(useAppLayoutStore().isMobileMenuOpen).toBe(false);
    });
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
    showChat('built-0');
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
