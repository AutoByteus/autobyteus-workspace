import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const setActiveTab = vi.fn();
const setHighlightedActivity = vi.fn();
const postToolExecutionApproval = vi.fn();

const activeContextStoreMock = {
  activeAgentContext: {
    state: {
      runId: 'run-1',
    },
  },
  postToolExecutionApproval,
};

vi.mock('@iconify/vue', () => ({
  Icon: {
    name: 'Icon',
    props: ['icon'],
    template: '<i class="icon-stub" :data-icon="icon" />',
  },
}));

vi.mock('~/stores/activeContextStore', () => ({
  useActiveContextStore: () => activeContextStoreMock,
}));

vi.mock('~/composables/useRightSideTabs', () => ({
  useRightSideTabs: () => ({
    setActiveTab,
  }),
}));

const phone = vi.hoisted(() => ({ isPhone: false }));
vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({ isMobileRemoteAccessRuntime: () => phone.isPhone }));

const otherNode = vi.hoisted(() => ({ runs: false }));
vi.mock('~/composables/remoteRuns/useRemoteRun', async () => {
  const { computed } = await import('vue');
  return { useRemoteRun: () => computed(() => (otherNode.runs ? { nodeName: 'office-mac' } : null)) };
});

vi.mock('~/stores/agentActivityStore', () => ({
  useAgentActivityStore: () => ({
    setHighlightedActivity,
  }),
}));

import ToolCallIndicator from '../../ToolCallIndicator.vue';
import { createMobileTestRouter } from '~/composables/mobile/__tests__/mobileTestRouter';
import { buildToolCardPresentation } from '~/utils/toolCardPresentation';
import { toolActivityStatusPresentation } from '~/utils/activity/toolActivityPresentation';

const baseSegment = {
  type: 'tool_call' as const,
  invocationId: 'abc123def456',
  toolName: 'ReadFile',
  arguments: {
    path: '/tmp/project/report.md',
  },
  status: 'success' as const,
  approvalTarget: null,
  logs: [],
  result: null,
  error: null,
};

const mountIndicator = (overrides: Record<string, unknown>, plugins: unknown[] = []) => mount(ToolCallIndicator, {
  props: { presentation: buildToolCardPresentation({
    ...baseSegment,
    ...overrides,
    arguments: overrides.args ?? baseSegment.arguments,
    error: overrides.errorMessage ?? baseSegment.error,
  } as any) },
  global: {
    plugins: plugins as never[],
    mocks: {
      $t: (key: string) => {
        if (key.endsWith('.approve')) return 'Approve';
        if (key.endsWith('.deny')) return 'Deny';
        return key;
      },
    },
  },
});

describe('ToolCallIndicator.vue', () => {
  beforeEach(() => {
    setActiveTab.mockReset();
    setHighlightedActivity.mockReset();
    postToolExecutionApproval.mockReset().mockResolvedValue(undefined);
    activeContextStoreMock.activeAgentContext.state.runId = 'run-1';
  });

  // 654-L1: every status's icon and tone come from the Activity's presentation (one owner); the card adds no other.
  it.each([
    { status: 'success', forbiddenLabel: 'success', tone: 'text-green-500' },
    { status: 'error', forbiddenLabel: 'failed', tone: 'text-red-500' },
    { status: 'approved', forbiddenLabel: 'approved', tone: 'text-cyan-500' },
    { status: 'awaiting-approval', forbiddenLabel: 'review', tone: 'text-amber-500' },
    { status: 'denied', forbiddenLabel: 'denied', tone: 'text-gray-400' },
    // autobyteus-609 D-D: a call the run's stop interrupted shows the Activity's "Stopped" icon, not the wrench.
    { status: 'interrupted', forbiddenLabel: 'stopped', tone: 'text-gray-500' },
    { status: 'parsed', forbiddenLabel: 'parsed', tone: 'text-slate-500' },
  ] as const)('omits the center status label for $status and shows the Activity\'s icon and tone', ({ status, forbiddenLabel, tone }) => {
    const wrapper = mountIndicator({ status });
    const icon = toolActivityStatusPresentation(status).icon;

    expect(wrapper.text().toLowerCase()).not.toContain(forbiddenLabel);
    const statusIcon = wrapper.find(`[data-icon="${icon}"]`);
    expect(statusIcon.exists()).toBe(true);
    expect(statusIcon.classes()).toContain(tone);
    expect(wrapper.find('[data-icon="heroicons:wrench-screwdriver-solid"]').exists()).toBe(false);
    expect(wrapper.find('[data-icon="heroicons:exclamation-circle-solid"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="tool-call-status-stopped"]').exists()).toBe(status === 'interrupted');
  });

  it('omits the center running label while preserving the executing spinner', () => {
    const wrapper = mountIndicator({ status: 'executing' });

    expect(wrapper.text().toLowerCase()).not.toContain('running');
    expect(wrapper.find('.animate-spin').exists()).toBe(true);
  });

  it('keeps the reclaimed header space focused on tool context content', () => {
    const wrapper = mountIndicator({
      status: 'success',
      toolName: 'read_file',
    });

    expect(wrapper.text()).toContain('read_file');
    expect(wrapper.text()).toContain('report.md');
    expect(wrapper.text().toLowerCase()).not.toContain('success');
  });

  it('renders AGY native generate_image pathless success and safe denial as normal chat cards', () => {
    const success = mountIndicator({ toolName: 'generate_image', args: {},
      result: { provider_state: 'DONE', output: null }, status: 'success' });
    expect(success.text()).toContain('generate_image');
    expect(success.find('[data-icon="heroicons:check-circle-solid"]').exists()).toBe(true);

    const denied = mountIndicator({ toolName: 'generate_image', args: {}, status: 'denied',
      errorMessage: 'Antigravity denied this tool invocation.' });
    expect(denied.text()).toContain('generate_image');
    expect(denied.find(`[data-icon="${toolActivityStatusPresentation('denied').icon}"]`).exists()).toBe(true);
    expect(denied.text()).not.toContain('PRIVATE_AGY_SECRET');
  });

  it('keeps the full command summary available for responsive truncation instead of hard-cutting it in JavaScript', () => {
    const command = 'printf "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda"';
    const wrapper = mountIndicator({
      status: 'success',
      toolName: 'run_bash',
      args: {
        command,
      },
    });

    const summary = wrapper.get('[data-test="tool-context-summary"]');
    expect(summary.text()).toContain('theta iota kappa lambda');
    expect(summary.attributes('title')).toBe(command);
  });

  it('keeps a failed tool compact without rendering any short error detail', () => {
    const wrapper = mountIndicator({
      status: 'error',
      errorMessage: 'Permission denied',
    });

    expect(wrapper.text()).not.toContain('Permission denied');
    expect(wrapper.text().toLowerCase()).not.toContain('failed');
    expect(wrapper.find('[data-test="tool-error-message"]').exists()).toBe(false);
    expect(wrapper.find(`[data-icon="${toolActivityStatusPresentation('error').icon}"]`).exists()).toBe(true);
  });

  it('does not copy a very large multiline diagnostic into center visible or DOM text', () => {
    const lines = Array.from({ length: 1915 }, (_, index) => `line-${index}: ${'x'.repeat(170)}`);
    const diagnosticPrefix = lines.join('\n');
    const diagnostic = `${diagnosticPrefix}${'x'.repeat(348_978 - diagnosticPrefix.length)}`;
    const wrapper = mountIndicator({
      status: 'error',
      toolName: 'run_bash',
      args: { command: 'rg evidence | head -1400' },
      errorMessage: diagnostic,
    });

    expect(diagnostic).toHaveLength(348_978);
    expect(diagnostic.split('\n')).toHaveLength(1915);
    expect(wrapper.text()).toContain('run_bash');
    expect(wrapper.text()).toContain('rg evidence | head -1400');
    expect(wrapper.text()).not.toContain('line-0:');
    expect(wrapper.find('[data-test="tool-error-message"]').exists()).toBe(false);
  });

  it('keeps non-awaiting rows navigable to the Activity panel', async () => {
    const wrapper = mountIndicator({ status: 'success' });

    await wrapper.get('[role="button"]').trigger('click');

    expect(setActiveTab).toHaveBeenCalledWith('progress');
    expect(setHighlightedActivity).toHaveBeenCalledWith('run-1', 'abc123def456');
  });

  it.each(['keydown.enter', 'keydown.space'])('keeps failed-row %s navigation to the exact Activity item', async (event) => {
    const wrapper = mountIndicator({ status: 'error', errorMessage: 'diagnostic' });

    await wrapper.get('[role="button"]').trigger(event);

    expect(setActiveTab).toHaveBeenCalledWith('progress');
    expect(setHighlightedActivity).toHaveBeenCalledWith('run-1', 'abc123def456');
  });

  it('keeps awaiting-approval rows on the inline approval path instead of Activity navigation', async () => {
    const wrapper = mountIndicator({ status: 'awaiting-approval' });

    expect(wrapper.text()).toContain('Approve');
    expect(wrapper.text()).toContain('Deny');
    expect(wrapper.find('[data-icon="heroicons:chevron-right"]').exists()).toBe(false);

    await wrapper.get('.rounded-lg').trigger('click');
    expect(setActiveTab).not.toHaveBeenCalled();
    expect(setHighlightedActivity).not.toHaveBeenCalled();

    await wrapper.get('button:last-of-type').trigger('click');
    expect(postToolExecutionApproval).toHaveBeenCalledWith('abc123def456', true, null, null);
  });

  describe('Open computer (autobyteus-739)', () => {
    const created = { computerId: 'cmp_0a1b2c3d4e', workspaceFolder: '/w', sharedFolders: [], node: null };

    beforeEach(() => { phone.isPhone = false; otherNode.runs = false; });

    it('a successful create_computer card opens the Computers tab and asks for that tile, without opening Activity', async () => {
      const { useComputerFocus } = await import('~/composables/useComputerFocus');
      const wrapper = mountIndicator({ toolName: 'create_computer', result: created });
      const button = wrapper.get('[data-testid="tool-card-open-computer"]');
      expect(button.text()).toBe('workspace.components.conversation.ToolCallIndicator.open');
      expect(button.attributes('aria-label')).toBe('workspace.components.conversation.ToolCallIndicator.open_computer');
      await button.trigger('click');
      expect(setActiveTab).toHaveBeenCalledTimes(1);
      expect(setActiveTab).toHaveBeenCalledWith('computers');
      expect(setHighlightedActivity).not.toHaveBeenCalled();
      expect(useComputerFocus().focusRequest.value?.computerId).toBe('cmp_0a1b2c3d4e');
    });

    it('offers nothing for a refused create_computer or another tool', () => {
      expect(mountIndicator({ toolName: 'create_computer', status: 'error', result: { error: { code: 'X', message: 'm' } } })
        .find('[data-testid="tool-card-open-computer"]').exists()).toBe(false);
      expect(mountIndicator({ toolName: 'destroy_computer', result: { computerId: 'cmp_0a1b2c3d4e' } })
        .find('[data-testid="tool-card-open-computer"]').exists()).toBe(false);
    });

    it("on the phone opens the computer's viewer above the conversation (autobyteus-996)", async () => {
      phone.isPhone = true;
      const router = await createMobileTestRouter({ row: 'agent:run-1', screen: 'run' });
      const wrapper = mountIndicator({ toolName: 'create_computer', result: created }, [router]);
      const button = wrapper.get('[data-testid="tool-card-open-computer"]');
      expect(button.text()).toBe('workspace.components.conversation.ToolCallIndicator.open');
      await button.trigger('click');
      await flushPromises();
      expect(router.currentRoute.value.query).toEqual({ row: 'agent:run-1', screen: 'desktop', computerId: 'cmp_0a1b2c3d4e' });
      expect(setActiveTab).not.toHaveBeenCalled();
      router.back();
      await flushPromises();
      expect(router.currentRoute.value.query).toEqual({ row: 'agent:run-1', screen: 'run' });
    });

    it('on the phone offers nothing for a run on another node, whose computers are not on this one', async () => {
      phone.isPhone = true;
      otherNode.runs = true;
      const router = await createMobileTestRouter({ row: 'agent:run-1', screen: 'run' });
      expect(mountIndicator({ toolName: 'create_computer', result: created }, [router])
        .find('[data-testid="tool-card-open-computer"]').exists()).toBe(false);
    });
  });
});

describe('delegated run starts', () => {
  const row = { name: 'reviewer', runtime: 'codex_app_server', model: 'review', chosen_by: 'delegator', chooser: 'manager' };
  it('shows the single agent and the delegator directly', () => {
    const card = mountIndicator({ toolName: 'delegate_task', result: { delegated: true, target_kind: 'agent', launches: [row] } });
    expect(card.get('[data-test="delegated-launches"]').text()).toContain('reviewer · Codex App Server · review · Chosen by manager');
    expect(card.find('[aria-expanded]').exists()).toBe(false);
  });
  // AGY's scoped MCP step has the same result live and after reopening (delegation-runtime-choice.e2e).
  it('shows the AGY delegation receipt in the conversation, but invents no launches for an old call', () => {
    const model = { runtime: 'antigravity_cli', model: 'gemini-3.8-flash-low' };
    const launches = [
      { name: 'lead', ...model, chosen_by: 'inherited' },
      { name: 'writer', ...model, chosen_by: 'delegator', chooser: 'copy_planner' },
      { name: 'review', ...model, chosen_by: 'inherited' },
    ];
    const output = { delegated: true, target_kind: 'team', target_team_run_id: 'editors' };
    const render = (result: unknown) => mountIndicator({
      toolName: 'delegate_task', args: { recipient_address: '/editors' }, result,
    });
    const list = '[data-test="delegated-launches"]';
    expect(render({ provider_state: 'DONE', output }).find(list).exists()).toBe(false);
    const receipt = { ...output, launches };
    expect(render(receipt).findAll(`${list} li`)).toHaveLength(3);
    const card = render({ provider_state: 'DONE', output: receipt });
    expect(card.findAll(`${list} li`)).toHaveLength(3);
    expect(card.get(list).text()).toContain('writer · Antigravity CLI · gemini-3.8-flash-low · Chosen by copy_planner');
    expect(card.get(list).text()).toContain('Inherited from the run');
  });
  it('folds a large team, shows every member and reason, and keeps disclosure separate from navigation', async () => {
    const launches = [row, { ...row, name: 'lead', chosen_by: 'model_router', reason: 'Writes prose.' },
      { ...row, name: 'tester' }, { ...row, name: 'designer' }];
    const card = mountIndicator({ toolName: 'delegate_task', result: { delegated: true, target_kind: 'team', launches } });
    const button = card.get('button[aria-expanded]');
    expect(button.attributes('aria-expanded')).toBe('false');
    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('true');
    expect(card.findAll('li')).toHaveLength(4);
    expect(card.text()).toContain('Writes prose.');
    expect(setHighlightedActivity).not.toHaveBeenCalled();
    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('false');
  });
});

it('on a phone opens any ordinary call over the chat only once', async () => {
  phone.isPhone = true;
  try {
    const router = await createMobileTestRouter({ row: 'agent:run-1', screen: 'run' });
    const wrapper = mountIndicator({ toolName: 'run_bash', invocationId: 'call', status: 'success' }, [router]);
    const button = wrapper.get('[role=button]');
    await button.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ row: 'agent:run-1', screen: 'run', activityItem: 'call' });
    await button.trigger('click');
    await flushPromises();
    router.back();
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ row: 'agent:run-1', screen: 'run' });
    wrapper.unmount();
  } finally { phone.isPhone = false; }
});
