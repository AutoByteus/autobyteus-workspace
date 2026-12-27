import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, reactive, ref } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { parseApplicationConfigurationFields } from '@autobyteus/application-sdk-contracts';

const mocks = vi.hoisted(() => ({
  setup: null as unknown as Record<string, any>,
  workspaces: null as unknown as Record<string, any>,
}));

vi.mock('~/composables/useApplicationLaunchSetup', () => ({ useApplicationLaunchSetup: () => mocks.setup }));
vi.mock('~/composables/mobile/useMobileLaunchWorkspaces', () => ({ useMobileLaunchWorkspaces: () => mocks.workspaces }));
// The required-extensions notice (autobyteus-72) has its own specs; here the application requires none.
vi.mock('~/composables/useApplicationRequiredExtensions', () => ({
  useApplicationRequiredExtensions: () => ({ extensions: [], checking: false, checkFailed: false, checkAgain: vi.fn() }),
}))

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({ resolvedLocale: { value: 'en' }, t: (key: string, params?: Record<string, unknown>) => (params?.name ? `${key}:${params.name}` : key) }),
}));

import MobileApplicationConfigure from '../MobileApplicationConfigure.vue';
import ApplicationRequiredExtensionsNotice from '~/components/applications/setup/ApplicationRequiredExtensionsNotice.vue';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';

const agentRef = { source: 'bundle', kind: 'AGENT', localId: 'writer' } as const;
const writerView = {
  slot: { slotKey: 'writer', defaultExecutionResourceRef: agentRef },
  resourceName: 'Week Writer',
  packageBaseline: {
    slotKey: 'writer', executionResourceRef: agentRef, resourceDefinitionId: 'bundle-writer', resourceKind: 'AGENT',
    leaves: [{ memberAddress: null, displayName: 'Week Writer', agentDefinitionId: 'bundle-writer', runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna', llmConfig: null, provenance: { runtimeKind: null, llmModelIdentifier: null, llmConfig: null } }],
    teamScopes: [],
  },
  savedOverride: null, savedOverrideState: 'ABSENT', effectiveConfiguration: null, issues: [], canResetToPackageDefaults: false, updatedAt: null,
};
const fields = parseApplicationConfigurationFields([
  { key: 'disclosureName', label: 'Your name', kind: 'text' },
  { key: 'apiKey', label: 'API key', kind: 'secret' },
]);

/** New run's rows, as their events: the test drives them. */
const rowEvents: Array<{ props: Record<string, unknown>; emit: (event: string, value: unknown) => void }> = [];
const RowsStub = defineComponent({
  name: 'MobileRuntimeModelRows',
  props: ['runtimeKind', 'llmModelIdentifier', 'seedModelIdentifier', 'llmConfig', 'disabled'],
  emits: ['update:runtimeKind', 'update:llmModelIdentifier', 'update:llmConfig'],
  setup(props, { emit }) {
    rowEvents.push({ props, emit: emit as never });
    return () => h('div', { 'data-testid': 'rows', 'data-runtime': props.runtimeKind, 'data-model': props.llmModelIdentifier });
  },
});
const SheetStub = defineComponent({
  name: 'MobileChoiceSheet',
  props: ['modelValue', 'label', 'items', 'disabled', 'selectedLabel', 'testId', 'itemNoun', 'help', 'error', 'sheetNote'],
  emits: ['update:modelValue', 'open'],
  setup(props, { slots }) {
    return () => h('div', { 'data-testid': props.testId, 'data-value': props.modelValue, 'data-label': props.selectedLabel }, slots.footer?.());
  },
});

const mountConfigure = () => mount(MobileApplicationConfigure, {
  props: { applicationId: 'week', appName: 'Week Planner', nodeName: 'Office Mac' },
  global: { stubs: { MobileRuntimeModelRows: RowsStub, MobileChoiceSheet: SheetStub } },
});

beforeEach(() => {
  setActivePinia(createPinia());
  rowEvents.length = 0;
  mocks.setup = reactive({
    loading: false,
    loadError: null,
    configurationViews: [writerView],
    drafts: { writer: { kind: 'AGENT', runtimeKind: '', llmModelIdentifier: '', workspaceRootPath: '' } },
    defaultWorkspaceRootPath: '/data/applications/week/workspace',
    saveErrors: {} as Record<string, string | null>,
    saveMessages: {} as Record<string, unknown>,
    notice: null as unknown,
    checking: false,
    configuration: reactive({
      view: { fields: [{ field: fields[0], state: { kind: 'VALUE', source: 'SAVED', value: 'Ryan', issue: null } }, { field: fields[1], state: { kind: 'SECRET', secretState: 'UNAVAILABLE' } }] },
      drafts: { disclosureName: { kind: 'text', value: 'Ryan' }, apiKey: { kind: 'secret', mode: 'keep', value: '' } },
      dirty: false,
      saveError: null,
      fieldIssues: {},
      loadError: null,
      updateDraft: vi.fn(),
    }),
    isSlotDirty: vi.fn(() => false),
    updateDraft: vi.fn((key: string, draft: unknown) => { mocks.setup.drafts[key] = draft; }),
    checkAgain: vi.fn(),
    saveAll: vi.fn(async () => true),
  });
  mocks.workspaces = {
    workspaceItems: ref([{ id: 'ws-1', label: 'notes', detail: '/Users/you/notes' }]),
    isLoadingPath: ref(false),
    error: ref<string | null>(null),
    refresh: vi.fn(async () => undefined),
    loadByPath: vi.fn(async (path: string) => ({ workspaceId: 'ws-2', rootPath: path })),
  };
});

describe('MobileApplicationConfigure', () => {
  it('shows each agent by name with Runtime, Model and Folder, then the settings; keys show their state only', async () => {
    const wrapper = mountConfigure();
    await flushPromises();
    const heading = wrapper.get('[data-testid="mobile-application-slot-writer"] h2');
    expect(heading.get('[aria-hidden="true"]').text()).toBe('WW');
    expect(heading.text()).toContain('Week Writer');
    expect(wrapper.get('[data-testid="rows"]').attributes()).toMatchObject({ 'data-runtime': 'codex_app_server', 'data-model': 'gpt-5.6-luna' });
    expect(wrapper.get('[data-testid="mobile-application-folder-writer"]').attributes('data-label')).toBe('Default folder');
    expect(wrapper.get('[data-testid="mobile-application-setting-apiKey-value"]').text()).toBe('Can’t be saved right now');
    expect(wrapper.find('[data-testid="mobile-application-setting-apiKey"] input').exists()).toBe(false);
    expect(wrapper.find('[data-testid="mobile-application-setting-apiKey-toggle"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="mobile-application-setting-disclosureName-value"]').text()).toBe('Ryan');
    expect(wrapper.get('[data-testid="mobile-application-configure-computer-note"]').text()).toBe('Keys change in AutoByteus on your computer.');
    // autobyteus-789 (DC-P05): no Save until something changes.
    expect(wrapper.find('[data-testid="mobile-application-configure-save-bar"]').exists()).toBe(false);
    expect(mocks.workspaces.refresh).toHaveBeenCalled();
  });

  it('a runtime waits for its model; the model choice changes the draft by the desktop rules', async () => {
    const wrapper = mountConfigure();
    await flushPromises();
    rowEvents[0]!.emit('update:runtimeKind', 'claude_agent_sdk');
    rowEvents[0]!.emit('update:llmModelIdentifier', '');
    rowEvents[0]!.emit('update:llmConfig', null);
    await flushPromises();
    expect(mocks.setup.updateDraft).not.toHaveBeenCalled();
    expect(wrapper.get('[data-testid="rows"]').attributes()).toMatchObject({ 'data-runtime': 'claude_agent_sdk', 'data-model': '' });
    rowEvents[0]!.emit('update:llmModelIdentifier', 'claude-sonnet-5');
    rowEvents[0]!.emit('update:llmConfig', null);
    await flushPromises();
    expect(mocks.setup.updateDraft).toHaveBeenCalledTimes(1);
    expect(mocks.setup.drafts.writer).toEqual({ kind: 'AGENT', runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-sonnet-5', workspaceRootPath: '' });
  });

  it('opens a folder by path through the node and chooses it; the node\'s refusal shows under the field', async () => {
    const wrapper = mountConfigure();
    await flushPromises();
    await wrapper.get('[data-testid="mobile-application-folder-path-writer"]').setValue('/Users/you/plans');
    await wrapper.get('[data-testid="mobile-application-folder-open-writer"]').trigger('click');
    await flushPromises();
    expect(mocks.workspaces.loadByPath).toHaveBeenCalledWith('/Users/you/plans');
    expect(mocks.setup.drafts.writer.workspaceRootPath).toBe('/Users/you/plans');

    mocks.workspaces.loadByPath = vi.fn(async () => { mocks.workspaces.error.value = 'No folder at this path.'; throw new Error('refused'); });
    await wrapper.get('[data-testid="mobile-application-folder-path-writer"]').setValue('/missing');
    await wrapper.get('[data-testid="mobile-application-folder-open-writer"]').trigger('click');
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-application-folder-error-writer"]').text()).toBe('No folder at this path.');
  });

  it('the readiness notice: title, problems, effect, the "choose another" fix and Check again (no sign-in fix)', async () => {
    mocks.setup.notice = {
      title: 'Week Planner can’t run yet',
      problems: [{ kind: 'SIGN_IN', text: 'Week Planner is set to use Codex, which isn’t signed in on Office Mac.' }],
      effect: 'Until this is fixed, Week Planner can’t start its agents, so you can’t enter it yet.',
      fixes: [{ kind: 'SIGN_IN', runtimeKind: 'codex_app_server', runtimeName: 'Codex', command: 'codex login' }, { kind: 'CHOOSE', text: 'Choose another runtime or model below, then press Save.' }],
      entryReason: '',
    };
    const wrapper = mountConfigure();
    await flushPromises();
    const notice = wrapper.get('[data-testid="mobile-application-readiness-notice"]');
    expect(notice.text()).toContain('isn’t signed in on Office Mac.');
    expect(notice.text()).toContain('Choose another runtime or model below, then press Save.');
    expect(notice.text()).not.toContain('codex login');
    await wrapper.get('[data-testid="mobile-application-readiness-check"]').trigger('click');
    expect(mocks.setup.checkAgain).toHaveBeenCalled();
  });

  it('Save sends every changed part; all saved closes it, a refused part shows its reason there and Save stays on', async () => {
    useRunningApplicationsStore().applyMessage({ type: 'RUNNING_APPLICATIONS', payload: { applications: [{ applicationId: 'week', state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }], stoppedApplicationIds: [], nodeInstanceId: 'n-1' } });
    mocks.setup.configuration.dirty = true;
    const wrapper = mountConfigure();
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-application-configure-running-note"]').text()).toBe('applications.fullMode.changesApplyNote:Week Planner');
    await wrapper.get('[data-testid="mobile-application-configure-save"]').trigger('click');
    await flushPromises();
    expect(wrapper.emitted('saved')).toHaveLength(1);

    // The node refuses the settings' save as a whole: its reason shows at the first changed setting (DC-P04).
    mocks.setup.configuration.drafts.disclosureName = { kind: 'text', value: 'Ryan Hart' };
    mocks.setup.saveAll = vi.fn(async () => { mocks.setup.saveErrors.writer = 'That model is not offered here.'; mocks.setup.configuration.saveError = 'The node could not save this setting: its disk is full.'; return false; });
    await wrapper.get('[data-testid="mobile-application-configure-save"]').trigger('click');
    await flushPromises();
    expect(wrapper.emitted('saved')).toHaveLength(1);
    expect(wrapper.get('[data-testid="mobile-application-slot-error-writer"]').text()).toBe('That model is not offered here.');
    expect(wrapper.get('[data-testid="mobile-application-setting-disclosureName-error"]').text()).toBe('The node could not save this setting: its disk is full.');
    expect(wrapper.find('[data-testid="mobile-application-setting-apiKey-error"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="mobile-application-configure-save"]').attributes('disabled')).toBeUndefined();

    // A rule the setting breaks shows under it before any save.
    mocks.setup.configuration.saveError = null;
    mocks.setup.configuration.fieldIssues = { disclosureName: 'This is required.' };
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-application-setting-disclosureName-error"]').text()).toBe('This is required.');
  });

  it('stays after a Save that told of conversations, shows that at its agent, and leaving then counts as saved (autobyteus-98)', async () => {
    mocks.setup.configuration.dirty = true;
    const back = '[data-testid="mobile-application-configure-back"]';
    const message = '[data-testid="mobile-application-slot-message-writer"]';
    const untouched = mountConfigure();
    await flushPromises();
    await untouched.get(back).trigger('click');
    expect(untouched.emitted('back')).toHaveLength(1);
    expect(untouched.emitted('saved')).toBeUndefined();

    const wrapper = mountConfigure();
    await flushPromises();
    mocks.setup.saveAll = vi.fn(async () => {
      mocks.setup.saveMessages.writer = { text: 'Saved. 1 conversation switched.', failed: false, aboutConversations: true };
      return true;
    });
    await wrapper.get('[data-testid="mobile-application-configure-save"]').trigger('click');
    await flushPromises();
    expect(wrapper.emitted('saved')).toBeUndefined();
    expect(wrapper.get(message).text()).toBe('Saved. 1 conversation switched.');
    expect(wrapper.get(message).classes()).toContain('text-emerald-800');

    mocks.setup.saveMessages.writer = { text: 'Saved. 1 conversation could not switch: no. Choose the model in its chat to try again.', failed: true, aboutConversations: true };
    await flushPromises();
    expect(wrapper.get(message).classes()).toContain('text-amber-900');

    await wrapper.get(back).trigger('click');
    expect(wrapper.emitted('saved')).toHaveLength(1);
    expect(wrapper.emitted('back')).toBeUndefined();
  });

  it('says nothing and closes after a Save with no conversations to tell of (autobyteus-98)', async () => {
    mocks.setup.configuration.dirty = true;
    mocks.setup.saveAll = vi.fn(async () => {
      mocks.setup.saveMessages.writer = { text: 'Saved.', failed: false, aboutConversations: false };
      return true;
    });
    const wrapper = mountConfigure();
    await flushPromises();
    await wrapper.get('[data-testid="mobile-application-configure-save"]').trigger('click');
    await flushPromises();
    expect(wrapper.emitted('saved')).toHaveLength(1);
    expect(wrapper.find('[data-testid="mobile-application-slot-message-writer"]').exists()).toBe(false);
  });

  it('Save shows only after a change, and "Saving…" with the rows waiting while it saves', async () => {
    let finish: (saved: boolean) => void = () => undefined;
    mocks.setup.saveAll = vi.fn(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const wrapper = mountConfigure();
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-application-configure-save-bar"]').exists()).toBe(false);
    mocks.setup.configuration.dirty = true;
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-application-configure-running-note"]').exists()).toBe(false);
    await wrapper.get('[data-testid="mobile-application-configure-save"]').trigger('click');
    expect(wrapper.get('[data-testid="mobile-application-configure-save"]').text()).toBe('Saving…');
    expect(wrapper.get('[data-testid="mobile-application-configure-save"]').attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-testid="mobile-application-setting-disclosureName-toggle"]').attributes('disabled')).toBeDefined();
    mocks.setup.configuration.dirty = false;
    finish(true);
    await flushPromises();
    expect(wrapper.emitted('saved')).toHaveLength(1);
    expect(wrapper.find('[data-testid="mobile-application-configure-save-bar"]').exists()).toBe(false);
  });

  it('says once, above the first agent or team and below the notice, which conversations the settings reach, in every state (autobyteus-86)', async () => {
    useRunningApplicationsStore().applyMessage({ type: 'RUNNING_APPLICATIONS', payload: { applications: [{ applicationId: 'week', state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }], stoppedApplicationIds: [], nodeInstanceId: 'n-1' } });
    mocks.setup.configurationViews = [writerView, { ...writerView, slot: { ...writerView.slot, slotKey: 'helper' }, resourceName: 'Week Helper' }];
    mocks.setup.drafts.helper = { ...mocks.setup.drafts.writer };
    mocks.setup.notice = { title: 'Week Planner can’t run yet', problems: [], effect: '', fixes: [], entryReason: '' };
    const wrapper = mountConfigure();
    await flushPromises();
    const order = () => [...wrapper.get('[data-testid="mobile-application-configure-scroll"]').element.querySelectorAll('[data-testid]')]
      .map((element) => element.getAttribute('data-testid')!)
      .filter((id) => ['mobile-application-readiness-notice', 'mobile-application-new-conversations-note', 'mobile-application-slot-writer', 'mobile-application-slot-helper'].includes(id));
    const expected = ['mobile-application-readiness-notice', 'mobile-application-new-conversations-note', 'mobile-application-slot-writer', 'mobile-application-slot-helper'];
    const sentence = () => wrapper.get('[data-testid="mobile-application-new-conversations-note"]').text();

    // Untouched.
    expect(order()).toEqual(expected);
    expect(sentence()).toBe('applications.components.applications.ApplicationLaunchSetupPanel.newConversationsNote');
    expect(wrapper.find('[data-testid="mobile-application-configure-save-bar"]').exists()).toBe(false);

    // Only an agent changed while the application runs: Save, and no note about new work.
    mocks.setup.isSlotDirty = vi.fn(() => true);
    await wrapper.get('[data-testid="mobile-application-folder-path-writer"]').setValue('/Users/you/plans');
    await wrapper.get('[data-testid="mobile-application-folder-open-writer"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-application-configure-save-bar"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="mobile-application-configure-running-note"]').exists()).toBe(false);
    expect(order()).toEqual(expected);

    // A Settings field changed too: the note is back, for that field.
    mocks.setup.configuration.dirty = true;
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-application-configure-running-note"]').text()).toBe('applications.fullMode.changesApplyNote:Week Planner');
    expect(order()).toEqual(expected);
  });

  it('shows no sentence when Configure lists no agent or team (autobyteus-86)', async () => {
    mocks.setup.configurationViews = [];
    const wrapper = mountConfigure();
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-application-settings"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="mobile-application-new-conversations-note"]').exists()).toBe(false);
  });

  it('puts the required-extensions notice first, told the node\'s name and no link, whatever the setup\'s state (autobyteus-72)', () => {
    mocks.setup.loading = true;
    mocks.setup.configurationViews = [];
    const wrapper = mountConfigure();
    const notice = wrapper.getComponent(ApplicationRequiredExtensionsNotice);
    expect(notice.props()).toMatchObject({ applicationId: 'week', appName: 'Week Planner', nodeName: 'Office Mac', linksToSettings: false });
    expect(wrapper.get('[data-testid="mobile-application-configure-scroll"]').text()).toContain('Loading…');
  });
});
