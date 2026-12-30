// autobyteus-896: one Team member changed in the phone's Settings. Production: MobileRunSettings, MobileTeamMemberRow, the
// desktop's saved-run settings store and its lock rule, and the run status store. Doubled: the node (the run read, its model
// options and the Team save), New run's rows (a stub that shows its props and emits as the rows do), the model catalog, the
// stop action, the launch-change subscription and the remote-run view.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { computed, defineComponent, h, reactive, ref } from 'vue';
import { createPinia, setActivePinia } from 'pinia';

const node = vi.hoisted(() => ({ read: vi.fn(), options: vi.fn(), save: vi.fn() }));

vi.mock('~/composables/chat/useChatModelCatalog', () => ({ useChatModelCatalog: () => ({
  ensureCatalog: vi.fn(),
  schemaFor: (runtime: string) => runtime === 'codex_app_server'
    ? { reasoning_effort: { type: 'string', enum: ['medium', 'high'], default: 'medium' } } : null,
  modelLabel: (_: string, id: string) => id,
}) }));
vi.mock('~/composables/runSettings/useRunStopAction', () => ({
  useRunStopAction: () => ({ pending: ref(false), error: ref(null), label: { value: 'Terminate run' }, stop: vi.fn() }),
}));
vi.mock('~/composables/runSettings/useFollowRunLaunchChanges', () => ({ useFollowRunLaunchChanges: vi.fn() }));
vi.mock('~/composables/remoteRuns/useRemoteRunView', () => ({
  useRemoteRunView: () => ({ remote: computed(() => null), unreachable: computed(() => false), headerActionsAllowed: computed(() => true), composerPlaceholder: (l: string | null) => l, retry: vi.fn() }),
}));
vi.mock('~/services/runConfigEditing/existingRunModelOptionsClient', () => ({ loadExistingRunModelOptions: node.options }));
vi.mock('~/services/runConfigEditing/existingRunModelConfigMutationClient', () => ({ updateStoppedAgentSelection: vi.fn(), updateTeamSelections: node.save }));
vi.mock('~/stores/runHistoryStore', () => ({
  useRunHistoryStore: () => ({ refreshTeamResumeConfig: node.read, teamResumeConfigByTeamRunId: {}, resumeConfigByRunId: {} }),
}));

import MobileRunSettings from '../MobileRunSettings.vue';
import { useRunStatusStore } from '~/stores/runStatusStore';
import { useExistingRunConfigStore } from '~/stores/existingRunConfigStore';

enableAutoUnmount(afterEach);

const RowsStub = defineComponent({
  name: 'MobileRuntimeModelRows',
  props: ['idPrefix', 'runtimeKind', 'llmModelIdentifier', 'seedModelIdentifier', 'llmConfig', 'disabled'],
  emits: ['update:runtimeKind', 'update:llmModelIdentifier', 'update:llmConfig'],
  setup: (props) => () => h('div', { 'data-disabled': String(Boolean(props.disabled)) }, `${props.runtimeKind}|${props.llmModelIdentifier || 'Choose'}`),
});

const MEMBERS = [['/lead', 'lead-1'], ['/mate', 'mate-1']] as const;
const launch = (model: string) => ({ runtime_kind: 'codex_app_server', llm_model_identifier: model, llm_config: null, auto_execute_tools: false, workspace_root_path: '/workspace' });
const teamRun = (isActive: boolean) => ({
  teamRunId: 'team-1', isActive, modelConfigEditability: { editable: true, reason: null },
  executionTree: {
    created_at: '2026-12-01T00:00:00.000Z', archived_at: null, application_binding: null, handoffs: [],
    root_team: {
      address: '/', team_definition_id: 'team-def', team_definition_name: 'Delivery Team', team_run_id: 'team-1', coordinator_address: '/lead',
      default_launch_configuration: launch('model-a'),
      members: MEMBERS.map(([address, agentRunId]) => ({ kind: 'configured_agent', address, agent_definition_id: 'agent-def', role: null,
        description: null, agent_run_id: agentRunId, platform_agent_run_id: null, launch_configuration: launch('model-a') })),
    },
  },
});
const option = (id: string) => ({ llmModelIdentifier: id, providerName: 'Provider', displayName: id, canonicalName: id, description: null, configSchema: null, recommended: false });
const offered = { status: 'ready', options: { currentModelIdentifier: 'model-a', currentModel: option('model-a'), replacements: [option('model-b'), option('model-c')], unavailableReason: null } };

/** Settings opened from the lead's conversation, switched to Team settings. A running Team lists which members run. */
const openTeamSettings = async (options: { teamRunning?: boolean; running?: string[] } = {}) => {
  const status = useRunStatusStore();
  for (const [, agentRunId] of MEMBERS) status.statuses[agentRunId] = options.running?.includes(agentRunId) ? 'running' : 'offline';
  node.read.mockResolvedValue(teamRun(options.teamRunning ?? false));
  const context = reactive({ config: { agentDefinitionId: 'agent-def', agentDefinitionName: 'lead', runtimeKind: 'codex_app_server' },
    state: { runId: 'lead-1', currentStatus: 'offline' } });
  const target = { kind: 'standalone_team_member', access: 'live', context, workspaceRootPath: null,
    browse: { kind: 'teamMember', teamRunId: 'team-1', memberAddress: '/lead', agentRunId: 'lead-1' },
    team: { rootRunId: 'team-1', focusedMemberAddress: '/lead', teamDefinitionName: 'Delivery Team' },
    collaborationMessages: { memberIdentityByAgentRunId: () => ({}) } };
  const wrapper = mount(MobileRunSettings, { props: { target: target as any, parentName: 'Delivery Team' }, global: { stubs: { MobileRuntimeModelRows: RowsStub } } });
  await flushPromises();
  const tab = async (name: 'This agent' | 'Team settings') => {
    await wrapper.findAll('[aria-pressed]').find(button => button.text() === name)!.trigger('click');
  };
  await tab('Team settings');
  const member = (name: 'lead' | 'mate') => wrapper.findAll('ul > li')[name === 'lead' ? 0 : 1]!;
  const openMember = async (name: 'lead' | 'mate') => { await member(name).get('button').trigger('click'); };
  /** The rows of one opened member, or of the shown subject (the Team or "This agent"). */
  const rowsOf = (name: 'lead' | 'mate') => member(name).getComponent(RowsStub);
  const topRows = () => wrapper.findAllComponents(RowsStub)[0]!;
  const saveDisabled = () => wrapper.get('[data-testid="mobile-run-settings-save"]').attributes('disabled') !== undefined;
  const save = async () => { await wrapper.get('[data-testid="mobile-run-settings-save"]').trigger('click'); await flushPromises(); };
  return { wrapper, status, tab, member, openMember, rowsOf, topRows, saveDisabled, save };
};
const choose = async (rows: any, patch: { runtimeKind?: string; llmModelIdentifier?: string }) => {
  // As New run's rows emit: another runtime is followed by the cleared model and settings.
  if (patch.runtimeKind) rows.vm.$emit('update:runtimeKind', patch.runtimeKind);
  rows.vm.$emit('update:llmModelIdentifier', patch.llmModelIdentifier ?? '');
  rows.vm.$emit('update:llmConfig', null);
  await flushPromises();
};
const draftOf = (address: string) => (useExistingRunConfigStore().draft as any).planner.scopesByAddress[address].draftSelection;
const savedPatches = () => node.save.mock.calls[0]![0].selectionPatches.map((patch: any) => [patch.scopeAddress, patch.runtimeKind, patch.llmModelIdentifier]);

beforeEach(() => {
  setActivePinia(createPinia());
  node.read.mockReset();
  node.save.mockReset();
  node.save.mockResolvedValue({ success: true, outcome: 'SAVED', message: 'Saved', isActive: false, editability: { editable: true, reason: null },
    canonicalExecutionTree: teamRun(false).executionTree, fieldErrors: [] });
  node.options.mockResolvedValue({ '/': offered, '/lead': offered, '/mate': offered });
});

describe('the phone Team settings: a member\'s own settings (autobyteus-896)', () => {
  it('shows only the effective settings on both a changed member and a member following the Team', async () => {
    const view = await openTeamSettings();
    await view.openMember('mate');
    view.rowsOf('mate').vm.$emit('update:llmConfig', { reasoning_effort: 'high' });
    await flushPromises();
    await view.member('mate').get('button').trigger('click');
    expect(view.member('mate').get('button').text()).toMatch(/mate\s*model-a · Codex App Server · Thinking: High$/);
    expect(view.member('lead').get('button').text()).toMatch(/lead\s*model-a · Codex App Server · Thinking: Medium$/);
  });

  it('AC-003 while the Team runs, a running member opens locked with the sentence; a stopped member is changed and saved', async () => {
    const view = await openTeamSettings({ teamRunning: true, running: ['lead-1'] });
    expect(view.topRows().props('disabled')).toBe(true);

    await view.openMember('lead');
    expect(view.rowsOf('lead').props('disabled')).toBe(true);
    expect(view.member('lead').get('[role="status"]').text()).toBe('Stop lead to change its settings.');

    await view.openMember('mate');
    expect(view.rowsOf('mate').props('disabled')).toBe(false);
    expect(view.member('mate').find('[role="status"]').exists()).toBe(false);
    await choose(view.rowsOf('mate'), { llmModelIdentifier: 'model-b' });
    expect(view.saveDisabled()).toBe(false);
    await view.save();
    expect(savedPatches()).toEqual([['/mate', 'codex_app_server', 'model-b']]);
  });

  it('UC-001 a refused Save shows the node\'s message and keeps the member\'s edit', async () => {
    node.save.mockResolvedValue({ success: false, outcome: 'MODEL_UNAVAILABLE', message: 'model-b is not offered now.', isActive: false,
      editability: { editable: true, reason: null }, canonicalExecutionTree: teamRun(false).executionTree, fieldErrors: [] });
    const view = await openTeamSettings();
    await view.openMember('mate');
    await choose(view.rowsOf('mate'), { llmModelIdentifier: 'model-b' });
    await view.save();

    expect(view.wrapper.get('[data-testid="mobile-run-settings-error"]').text()).toBe('model-b is not offered now.');
    expect(view.rowsOf('mate').text()).toBe('codex_app_server|model-b');
    expect(view.wrapper.emitted('back')).toBeUndefined();
  });

  it('AC-004 a member with an unsaved edit that starts again keeps the edit; its rows lock, the note names it and Save is off', async () => {
    const view = await openTeamSettings({ teamRunning: true, running: ['lead-1'] });
    await view.openMember('mate');
    await choose(view.rowsOf('mate'), { llmModelIdentifier: 'model-b' });

    view.status.statuses['mate-1'] = 'idle';
    await flushPromises();

    expect(view.rowsOf('mate').props('disabled')).toBe(true);
    expect(view.rowsOf('mate').text()).toBe('codex_app_server|model-b');
    expect(view.wrapper.get('[role="alert"]').text()).toContain('mate started again');
    expect(view.saveDisabled()).toBe(true);
  });

  it('AC-005 a member left with another runtime and no model keeps Save off in both views until its model is chosen', async () => {
    const view = await openTeamSettings();
    await view.openMember('mate');
    await choose(view.rowsOf('mate'), { runtimeKind: 'claude_agent_sdk' });

    // The three changes of another runtime all reached the member's draft.
    expect(draftOf('/mate')).toEqual({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: '', llmConfig: null });
    expect(view.saveDisabled()).toBe(true);
    await view.tab('This agent');
    expect(view.saveDisabled()).toBe(true);

    await view.tab('Team settings');
    await view.openMember('mate');
    await choose(view.rowsOf('mate'), { llmModelIdentifier: 'claude-opus-5' });
    expect(view.saveDisabled()).toBe(false);
    await view.tab('This agent');
    expect(view.saveDisabled()).toBe(false);
  });

  it('AC-006 a member changed and then the Team: the member keeps its own choice, the others get the Team\'s', async () => {
    const view = await openTeamSettings();
    await view.openMember('mate');
    await choose(view.rowsOf('mate'), { llmModelIdentifier: 'model-b' });
    expect([draftOf('/'), draftOf('/lead')].map(draft => draft.llmModelIdentifier)).toEqual(['model-a', 'model-a']);

    await choose(view.topRows(), { llmModelIdentifier: 'model-c' });
    await view.save();

    // Nobody loses an own setting, so the Save asks nothing.
    expect(view.wrapper.findComponent({ name: 'MobileTeamChangeSheet' }).exists()).toBe(false);
    expect(savedPatches()).toEqual([['/', 'codex_app_server', 'model-c'], ['/lead', 'codex_app_server', 'model-c'], ['/mate', 'codex_app_server', 'model-b']]);
  });
});
