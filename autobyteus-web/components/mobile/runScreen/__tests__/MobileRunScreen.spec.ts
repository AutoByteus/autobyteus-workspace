import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { computed, reactive } from 'vue';
import { createPinia, setActivePinia, type Pinia } from 'pinia';

const active = vi.hoisted(() => ({ state: null as null | { target: any } }));
vi.mock('~/stores/activeContextStore', () => ({ useActiveContextStore: () => ({ get activeWorkspaceTarget() { return active.state!.target; } }) }));
const remote = vi.hoisted(() => ({ unreachable: false, onOtherNode: false }));
vi.mock('~/composables/remoteRuns/useRemoteRunView', async () => {
  const { computed: c } = await import('vue');
  return { useRemoteRunView: () => ({
    remote: c(() => (remote.unreachable ? { nodeName: 'office-mac', reachable: false }
      : remote.onOtherNode ? { nodeName: 'office-mac', reachable: true } : null)),
    unreachable: c(() => remote.unreachable), headerActionsAllowed: c(() => true),
    composerPlaceholder: (local: string | null) => local, retry: vi.fn(),
  }) };
});

import MobileRunScreen from '../MobileRunScreen.vue';
import { useMobileRunOpeningStore } from '~/stores/mobileRunOpeningStore';
import { createMobileTestRouter } from '~/composables/mobile/__tests__/mobileTestRouter';
import { useTeamStreamRecoveryStore } from '~/stores/teamStreamRecoveryStore';
import { useAgentRunStreamReachabilityStore } from '~/stores/agentRunStreamReachabilityStore';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';

const contextOf = (runId: string, name: string) => reactive({
  submissionPending: false,
  config: { agentDefinitionId: 'def', agentDefinitionName: name, agentAvatarUrl: null, runtimeKind: 'autobyteus' },
  state: { runId, currentStatus: 'idle', conversation: { messages: [] }, eventMonitorPresentationRevision: 0 },
});
/** A standalone run without a messages view is an application-owned run (no collaboration root, autobyteus-565 AR-005). */
const targetOf = (kind: string, runId: string, name: string, standaloneMessages = false) => ({ kind, access: 'live', context: contextOf(runId, name), browse: { kind: 'run', runId }, workspaceRootPath: null,
  ...(kind === 'standalone_agent'
    ? (standaloneMessages ? { collaborationMessages: { rootKind: 'agent', memberIdentityByAgentRunId: () => ({}) } } : {})
    : { team: { rootRunId: 'team-root', focusedMemberAddress: '/team/m', teamDefinitionName: 'Team' }, collaborationMessages: { memberIdentityByAgentRunId: () => ({}) } }) });
const tree = (parentName: string | null) => ({ openRowParent: computed(() => (parentName ? { name: parentName } : null)) });

let pinia: Pinia;
const mountScreen = async (parentName: string | null = null) => {
  const router = await createMobileTestRouter();
  await router.push({ path: '/mobile', query: { screen: 'run' } });
  const wrapper = mount(MobileRunScreen, { props: { tree: tree(parentName) as never }, global: { plugins: [router, pinia], stubs: { AgentEventMonitor: { name: 'AgentEventMonitor', props: ['agentName', 'runId', 'readOnly'], template: '<div data-testid="conversation-stub">{{ agentName }}:{{ runId }}</div>' } } } });
  await flushPromises();
  return { router, wrapper };
};

// autobyteus-277 REQ-003, AR-001, MP-001.
describe('MobileRunScreen', () => {
  beforeEach(() => { pinia = createPinia(); setActivePinia(pinia); active.state = reactive({ target: null }); remote.unreachable = false; remote.onOtherNode = false; });

  it('asks the keyboard to resize the run screen only while it is open', async () => {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width';
    document.head.prepend(meta);
    try {
      active.state!.target = targetOf('standalone_agent', 'run-1', 'Daily Assistant');
      const { wrapper } = await mountScreen();
      expect(meta.content).toBe('width=device-width, interactive-widget=resizes-content');
      wrapper.unmount();
      expect(meta.content).toBe('width=device-width');
    } finally {
      meta.remove();
    }
  });

  it('keeps the same chat mounted under details even for an unavailable call, and on Back', async () => {
    active.state!.target = targetOf('standalone_agent', 'run-1', 'Daily Assistant');
    const { router, wrapper } = await mountScreen();
    const chat = () => wrapper.get('[data-testid=mobile-run-conversation]').element;
    const original = chat();
    await router.push({ path: '/mobile', query: { screen: 'run', activityItem: 'gone' } });
    await flushPromises();
    expect(wrapper.find('[data-testid=mobile-activity-detail-missing]').exists()).toBe(true);
    expect(chat()).toBe(original);
    router.back();
    await flushPromises();
    expect(wrapper.find('[data-testid=mobile-activity-detail]').exists()).toBe(false);
    expect(chat()).toBe(original);
  });

  it('while an open is pending it shows "Opening…" only, never the previous target', async () => {
    active.state!.target = targetOf('standalone_agent', 'previous-run', 'Previous Agent');
    useMobileRunOpeningStore().begin('agent:next');
    const { wrapper } = await mountScreen();
    expect(wrapper.get('[data-testid="mobile-run-opening"]').text()).toBe('Opening…');
    expect(wrapper.find('[data-testid="mobile-run-conversation"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('Previous Agent');
    expect(wrapper.find('[data-testid="mobile-run-menu-button"]').exists()).toBe(false);
  });

  it('then the open target: its name, its state and where it is, and its conversation', async () => {
    useMobileRunOpeningStore().begin('team:t/m');
    const { wrapper } = await mountScreen('Software Engineering Team');
    active.state!.target = targetOf('agent_run_task_team_member', 'member-run', 'solution_designer');
    useMobileRunOpeningStore().commit('team:t/m');
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-run-name"]').text()).toBe('solution_designer');
    expect(wrapper.get('[data-testid="mobile-run-subtitle"]').text()).toBe('Idle · in Software Engineering Team');
    expect(wrapper.get('[data-testid="mobile-run-conversation"]').text()).toBe('solution_designer:member-run');
  });

  // CRR-006 F-10: the hosted conversation root is no scroll container, so focusing the composer cannot scroll it away.
  it('hosts the conversation in a clipping root (overflow: clip, not hidden)', async () => {
    active.state!.target = targetOf('standalone_agent', 'run-1', 'Daily Assistant');
    const { wrapper } = await mountScreen(null);
    const classes = wrapper.get('[data-testid="mobile-run-conversation"]').classes();
    expect(classes).toContain('!overflow-clip');
    expect(classes).not.toContain('overflow-hidden');
  });

  it('a top-level run has no "in"', async () => {
    active.state!.target = targetOf('standalone_agent', 'run-1', 'Daily Assistant');
    const { wrapper } = await mountScreen(null);
    expect(wrapper.get('[data-testid="mobile-run-subtitle"]').text()).toBe('Idle');
  });

  // Product finding 1 (E-20): a new run's id changes at its first message; the screen reads the target, not a copy.
  it('keeps the conversation open when the run\'s temporary id is promoted', async () => {
    const target = targetOf('standalone_agent', 'temp-123', 'Project Task Manager');
    active.state!.target = target;
    const { router, wrapper } = await mountScreen();
    target.context.state.runId = 'run-permanent';
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-run-conversation"]').text()).toBe('Project Task Manager:run-permanent');
    expect(router.currentRoute.value.query.screen).toBe('run');
  });

  it('a failed open goes back to the list', async () => {
    useMobileRunOpeningStore().begin('agent:x');
    const { router } = await mountScreen();
    useMobileRunOpeningStore().fail('agent:x');
    await flushPromises();
    expect(router.currentRoute.value.query.screen).toBeUndefined();
  });

  it('with neither an open pending nor a target (a reload) it is replaced by the list', async () => {
    const { router } = await mountScreen();
    expect(router.currentRoute.value.query.screen).toBeUndefined();
  });

  // autobyteus-522: Settings for every run, whatever its kind, a run on another node too (its screen says it can be
  // changed only on that node); the last entry (autobyteus-534). autobyteus-565 (AC-001, DEC-001): Messages for every
  // target with a messages view: a standalone run (with or without delegated runs) and a run it delegated, as a member.
  it.each([
    ['standalone_agent', false, false, false], ['standalone_agent', true, false, true], ['agent_run_task_agent', true, false, false],
    ['standalone_team_member', true, false, false], ['agent_run_task_team_member', true, false, false], ['agent_run_task_agent', true, true, false],
  ])('the ⋮ menu of a %s offers Messages=%s and Settings (remote=%s)', async (kind, messages, onOtherNode, standaloneMessages) => {
    remote.onOtherNode = onOtherNode;
    active.state!.target = targetOf(kind, 'r', 'Agent', standaloneMessages);
    const { wrapper } = await mountScreen();
    await wrapper.get('[data-testid="mobile-run-menu-button"]').trigger('click');
    const items = wrapper.findAll('[role="menuitem"]').map((item) => item.text());
    expect(items).toEqual(['Artifacts', 'Files', ...(messages ? ['Messages'] : []), 'Activity', ...(onOtherNode ? [] : ['Computers']), 'Settings']);
  });

  // autobyteus-996 REQ-003: always there for a run on the paired node, as the desktop's tab; the menu asks the node
  // nothing. A remote run's computers are on another node (DEC-S3-2).
  it.each([
    [false, ['Artifacts', 'Files', 'Activity', 'Computers', 'Settings']],
    [true, ['Artifacts', 'Files', 'Activity', 'Settings']],
  ])('Computers is offered unless the run is on another node (remote=%s)', async (onOtherNode, entries) => {
    remote.onOtherNode = onOtherNode;
    active.state!.target = targetOf('standalone_agent', 'r', 'Agent');
    const { wrapper } = await mountScreen();
    await wrapper.get('[data-testid="mobile-run-menu-button"]').trigger('click');
    expect(wrapper.findAll('[role="menuitem"]').map((item) => item.text())).toEqual(entries);
  });

  it('Computers opens the desktop screen', async () => {
    active.state!.target = targetOf('standalone_agent', 'r', 'Agent');
    const { router, wrapper } = await mountScreen();
    await wrapper.get('[data-testid="mobile-run-menu-button"]').trigger('click');
    await wrapper.get('[data-testid="mobile-run-menu-desktop"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.query.screen).toBe('desktop');
  });

  it('a menu item opens its view screen', async () => {
    active.state!.target = targetOf('standalone_agent', 'r', 'Agent');
    const { router, wrapper } = await mountScreen();
    await wrapper.get('[data-testid="mobile-run-menu-button"]').trigger('click');
    await wrapper.get('[data-testid="mobile-run-menu-files"]').trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.query.screen).toBe('files');
  });

  it('a run on a node that does not answer shows the remote notice instead of the conversation', async () => {
    remote.unreachable = true;
    active.state!.target = targetOf('agent_run_task_agent', 'remote-run', 'Market Researcher');
    const { wrapper } = await mountScreen('Project Task Manager');
    expect(wrapper.find('[data-testid="mobile-run-unreachable"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="mobile-run-conversation"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="mobile-run-subtitle"]').text()).toBe('Not reachable');
  });

  // autobyteus-541 D-A5: a Team member's stream that keeps failing to recover says so on the phone too.
  it.each([
    ['en', 'Live updates could not recover automatically. Select this Team member again to reload the complete conversation.'],
    ['zh-CN', '实时更新无法自动恢复。请再次选择此团队成员，以重新加载完整对话。'],
  ] as const)('shows the %s Team recovery notice only once the recovery keeps failing', async (locale, text) => {
    await localizationRuntime.setPreference(locale);
    active.state!.target = targetOf('standalone_team_member', 'member-run', 'Worker');
    useTeamStreamRecoveryStore().$patch({ states: { 'team-root': 'recovering' } });
    const { wrapper } = await mountScreen('Team');
    expect(wrapper.find('[data-testid="mobile-run-recovery-notice"]').exists()).toBe(false);
    useTeamStreamRecoveryStore().setProgress('team-root', 'exhausted');
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-run-recovery-notice"]').text()).toBe(text);
    // The conversation stays.
    expect(wrapper.find('[data-testid="mobile-run-conversation"]').exists()).toBe(true);
    useTeamStreamRecoveryStore().clear('team-root');
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-run-recovery-notice"]').exists()).toBe(false);
    await localizationRuntime.setPreference('en');
  });

  // autobyteus-738 D-2 (AC-008, AC-009): the run's own stream cannot reach its node: the bar says so, the conversation stays.
  it.each([
    ['standalone_agent', 'run-1', null, 'Idle'],
    ['standalone_team_member', 'member-run', 'Team', 'Idle · in Team'],
  ] as const)('a %s whose stream is not reachable shows the error dot and "Not reachable", then its status again', async (kind, runId, parent, status) => {
    active.state!.target = targetOf(kind, runId, 'Worker');
    const { wrapper } = await mountScreen(parent);
    const dot = () => wrapper.get('[data-testid="mobile-run-title"] span[aria-hidden="true"]').classes();
    const idleDot = dot();
    useAgentRunStreamReachabilityStore().markNotReachable('another-run');
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-run-subtitle"]').text()).toBe(status);
    useAgentRunStreamReachabilityStore().markNotReachable(runId);
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-run-subtitle"]').text()).toBe('Not reachable');
    expect(dot()).not.toEqual(idleDot);
    expect(wrapper.find('[data-testid="mobile-run-conversation"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="mobile-run-unreachable"]').exists()).toBe(false);
    useAgentRunStreamReachabilityStore().clear(runId);
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-run-subtitle"]').text()).toBe(status);
    expect(dot()).toEqual(idleDot);
  });

  it('shows no Team recovery notice for a run that is not a Team member', async () => {
    active.state!.target = targetOf('standalone_agent', 'run-1', 'Daily Assistant');
    useTeamStreamRecoveryStore().$patch({ states: { 'team-root': 'exhausted' } });
    const { wrapper } = await mountScreen();
    expect(wrapper.find('[data-testid="mobile-run-recovery-notice"]').exists()).toBe(false);
  });

  // autobyteus-279 REQ-008 (VIS-034): an iPad in landscape shows the list beside the run, so the run has no ←.
  it('has no Back to runs at 1024 px and wider, and has it below', async () => {
    const original = window.matchMedia;
    for (const [wide, back] of [[true, false], [false, true]] as const) {
      window.matchMedia = ((query: string) => ({ matches: wide && query === '(min-width: 1024px)', media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as never;
      active.state!.target = targetOf('standalone_agent', 'run-1', 'Daily Assistant');
      const { wrapper } = await mountScreen();
      expect(wrapper.find('[data-testid="mobile-run-back"]').exists()).toBe(back);
      wrapper.unmount();
    }
    window.matchMedia = original;
  });
});
