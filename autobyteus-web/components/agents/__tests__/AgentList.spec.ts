import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createTestingPinia } from '@pinia/testing';
import { setActivePinia } from 'pinia';
import AgentList from '../AgentList.vue';
import { useApplicationStore } from '~/stores/applicationStore';
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore';
import { useServerSettingsStore } from '~/stores/serverSettings';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useNodeStore } from '~/stores/nodeStore';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { FEATURED_CATALOG_ITEMS_SETTING_KEY } from '~/utils/catalog/featuredCatalogItems';

const { addToastMock } = vi.hoisted(() => ({
  addToastMock: vi.fn(),
}));

vi.mock('~/composables/useToasts', () => ({
  useToasts: () => ({
    addToast: addToastMock,
    removeToast: vi.fn(),
    toasts: { value: [] },
  }),
}));

const AgentCardStub = {
  name: 'AgentCard',
  template: '<div class="agent-card"></div>',
  props: ['agentDef'],
  emits: ['run-agent', 'view-details'],
};

async function flushAsyncUi(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('AgentList', () => {
  const mockAgentDefs = [
    { id: '1', name: 'Agent Alpha', description: 'Alpha Desc', ownershipScope: 'SHARED' },
    { id: '2', name: 'Agent Beta', description: 'Beta Desc', ownershipScope: 'SHARED' },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    addToastMock.mockReset();
  });

  const mountComponent = async (options?: {
    agentDefs?: any[];
    deleteResult?: { success: boolean; message: string } | null;
    featuredSettingValue?: string | null;
    /** The window's node entry when it is not this computer's own window. */
    windowEntry?: { id: string; name: string };
  }) => {
    const pinia = createTestingPinia({
      createSpy: vi.fn,
      stubActions: true,
    });
    setActivePinia(pinia);

    const store = useAgentDefinitionStore();
    store.agentDefinitions = (options?.agentDefs ?? mockAgentDefs) as any;
    store.loading = false;
    store.error = null;
    store.deleteResult = options?.deleteResult ?? null;

    const serverSettingsStore = useServerSettingsStore();
    serverSettingsStore.settings = options?.featuredSettingValue === undefined || options.featuredSettingValue === null
      ? []
      : [{
          key: FEATURED_CATALOG_ITEMS_SETTING_KEY,
          value: options.featuredSettingValue,
          description: 'Featured catalog items',
          isEditable: true,
          isDeletable: false,
        }];
    (serverSettingsStore.fetchServerSettings as any).mockResolvedValue(serverSettingsStore.settings);
    (serverSettingsStore.reloadServerSettings as any).mockResolvedValue(serverSettingsStore.settings);
    if (options?.windowEntry) {
      const entry = { ...options.windowEntry, baseUrl: 'http://127.0.0.1:41001', nodeType: 'remote', createdAt: '', updatedAt: '' };
      (useNodeStore().getEntryById as any).mockImplementation((id: string) => (id === entry.id ? entry : null));
      useWindowNodeContextStore().entryId = options.windowEntry.id;
    }

    const wrapper = mount(AgentList, {
      global: {
        plugins: [pinia],
        stubs: {
          AgentCard: AgentCardStub,
          navigateTo: vi.fn(),
        },
        mocks: {
          navigateTo: vi.fn(),
        },
      },
    });

    await wrapper.vm.$nextTick();
    await Promise.resolve();
    return wrapper;
  };

  it('renders list of agents', async () => {
    const wrapper = await mountComponent();
    const cards = wrapper.findAllComponents({ name: 'AgentCard' });
    expect(cards).toHaveLength(2);
  });

  it('renders configured featured agents first without duplicating them in origin sections', async () => {
    const wrapper = await mountComponent({
      featuredSettingValue: JSON.stringify({
        version: 1,
        items: [{ resourceKind: 'AGENT', definitionId: '2', sortOrder: 10 }],
      }),
    });

    expect(wrapper.text()).toContain('Featured agents');
    expect(wrapper.text()).toContain('Shared agents');
    const cards = wrapper.findAllComponents({ name: 'AgentCard' });
    expect(cards).toHaveLength(2);
    expect(cards[0].props('agentDef')).toMatchObject({ id: '2' });
    expect(cards[1].props('agentDef')).toMatchObject({ id: '1' });
  });

  it('renders regular agents by application and shared origin sections while excluding team-local agents', async () => {
    const wrapper = await mountComponent({
      agentDefs: [
        {
          id: 'shared-agent',
          name: 'Shared Agent',
          description: 'Shared Desc',
          ownershipScope: 'SHARED',
        },
        {
          id: 'app-agent',
          name: 'Application Agent',
          description: 'Application Desc',
          ownershipScope: 'APPLICATION_OWNED',
          ownerApplicationId: 'app-research',
          ownerApplicationName: 'Research Workspace',
        },
        {
          id: 'team-agent',
          name: 'Team Agent',
          description: 'Team Desc',
          ownershipScope: 'TEAM_LOCAL',
          ownerTeamId: 'team-literature',
          ownerTeamName: 'Literature Review Team',
          ownerApplicationId: 'app-research',
          ownerApplicationName: 'Research Workspace',
        },
      ],
    });

    const text = wrapper.text();
    expect(text).not.toContain('Team local agents');
    expect(text).not.toContain('Literature Review Team');
    expect(text).toContain('Application agents');
    expect(text).toContain('Research Workspace');
    expect(text).toContain('Shared agents');

    const cards = wrapper.findAllComponents({ name: 'AgentCard' });
    expect(cards.map((card) => (card.props('agentDef') as any).id)).toEqual([
      'app-agent',
      'shared-agent',
    ]);
  });

  it('names an application\'s group by its shown name, and search finds its agents by that and by its own name (autobyteus-1001)', async () => {
    const wrapper = await mountComponent({
      agentDefs: [
        { id: 'app-agent', name: 'Collector', ownershipScope: 'APPLICATION_OWNED', ownerApplicationId: 'app-research', ownerApplicationName: 'Research Workspace' },
        { id: 'shared-agent', name: 'Shared Agent', ownershipScope: 'SHARED' },
      ],
    });
    (useApplicationStore() as any).applications = [{ id: 'app-research', name: '研究空间' }];
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('研究空间');
    expect(wrapper.text()).not.toContain('Research Workspace');

    const found = () => wrapper.findAllComponents({ name: 'AgentCard' }).map((card) => (card.props('agentDef') as any).id);
    for (const query of ['研究', 'research work']) {
      await wrapper.find('input[name="agent-search"]').setValue(query);
      expect(found(), query).toEqual(['app-agent']);
    }
    await wrapper.find('input[name="agent-search"]').setValue('花园');
    expect(found()).toEqual([]);
  });

  it('hides featured grouping during search and searches the full agent list', async () => {
    const wrapper = await mountComponent({
      featuredSettingValue: JSON.stringify({
        version: 1,
        items: [{ resourceKind: 'AGENT', definitionId: '2', sortOrder: 10 }],
      }),
    });

    await wrapper.find('input[name="agent-search"]').setValue('Agent');

    expect(wrapper.text()).not.toContain('Featured agents');
    expect(wrapper.text()).not.toContain('Shared agents');
    const cards = wrapper.findAllComponents({ name: 'AgentCard' });
    expect(cards).toHaveLength(2);
    expect(cards.map((card) => (card.props('agentDef') as any).id)).toEqual(['1', '2']);
  });

  it('excludes featured team-local agents from browse results', async () => {
    const wrapper = await mountComponent({
      agentDefs: [
        { id: 'shared-agent', name: 'Shared Agent', description: 'Shared Desc', ownershipScope: 'SHARED' },
        { id: 'team-agent', name: 'Team Agent', description: 'Team Desc', ownershipScope: 'TEAM_LOCAL' },
      ],
      featuredSettingValue: JSON.stringify({
        version: 1,
        items: [{ resourceKind: 'AGENT', definitionId: 'team-agent', sortOrder: 10 }],
      }),
    });

    expect(wrapper.text()).not.toContain('Featured agents');
    const cards = wrapper.findAllComponents({ name: 'AgentCard' });
    expect(cards).toHaveLength(1);
    expect(cards[0].props('agentDef')).toMatchObject({ id: 'shared-agent' });
  });

  it('searches only discoverable owner names in a flat result grid', async () => {
    const wrapper = await mountComponent({
      agentDefs: [
        {
          id: 'source-collector',
          name: 'Source Collector',
          description: 'Collects source material.',
          ownershipScope: 'TEAM_LOCAL',
          ownerTeamId: 'team-literature',
          ownerTeamName: 'Literature Review Team',
          ownerApplicationId: 'app-research',
          ownerApplicationName: 'Research Workspace',
        },
        {
          id: 'app-agent',
          name: 'Application Agent',
          description: 'Application work.',
          ownershipScope: 'APPLICATION_OWNED',
          ownerApplicationId: 'app-research',
          ownerApplicationName: 'Research Workspace',
        },
        {
          id: 'general-agent',
          name: 'Daily Assistant',
          description: 'General work.',
          ownershipScope: 'SHARED',
        },
      ],
    });

    await wrapper.find('input[name="agent-search"]').setValue('Research Workspace');

    expect(wrapper.text()).not.toContain('Team local agents');
    expect(wrapper.text()).not.toContain('Application agents');
    expect(wrapper.text()).not.toContain('Shared agents');
    const cards = wrapper.findAllComponents({ name: 'AgentCard' });
    expect(cards).toHaveLength(1);
    expect(cards[0].props('agentDef')).toMatchObject({ id: 'app-agent' });
  });

  describe('with no agents (autobyteus-808 UIS-006)', () => {
    it("another node's window names that node and offers New agent", async () => {
      const wrapper = await mountComponent({ agentDefs: [], windowEntry: { id: 'remote-books', name: 'Books' } });
      const empty = wrapper.find('[data-testid="computer-agents-empty"]');
      expect(empty.exists()).toBe(true);
      expect(empty.text()).toContain('Books has no agents yet');
      expect(empty.text()).toContain('It is a separate AutoByteus with its own agents. Make its first one here.');
      await wrapper.find('[data-testid="computer-agents-new"]').trigger('click');
      expect(wrapper.emitted('navigate')).toEqual([[{ view: 'create' }]]);
    });

    it("this computer's own window keeps today's empty state", async () => {
      const wrapper = await mountComponent({ agentDefs: [] });
      expect(wrapper.find('[data-testid="computer-agents-empty"]').exists()).toBe(false);
      expect(wrapper.text()).toContain('No agents found');
    });

    it("a search with no matches keeps today's empty state, in another node's window too", async () => {
      const wrapper = await mountComponent({ agentDefs: [], windowEntry: { id: 'remote-books', name: 'Books' } });
      await wrapper.find('input[name="agent-search"]').setValue('nothing here');
      expect(wrapper.find('[data-testid="computer-agents-empty"]').exists()).toBe(false);
      expect(wrapper.text()).toContain('No agents found');
    });
  });

  it('reloads agent definitions when reload is clicked', async () => {
    const wrapper = await mountComponent();
    const store = useAgentDefinitionStore();

    const reloadButton = wrapper.findAll('button').find((button) => button.text().includes('Reload'));
    expect(reloadButton).toBeDefined();
    await reloadButton!.trigger('click');
    await flushAsyncUi();

    expect(store.refreshAndReloadAllAgentDefinitions).toHaveBeenCalledTimes(1);
  });

  it('routes existing delete result to global toaster on mount', async () => {
    const message = 'Agent definition deleted successfully.';

    await mountComponent({
      deleteResult: {
        success: true,
        message,
      },
    });
    const agentDefinitionStore = useAgentDefinitionStore();

    expect(addToastMock).toHaveBeenCalledWith(message, 'success');
    expect(agentDefinitionStore.clearDeleteResult).toHaveBeenCalledTimes(1);
  });

  it('reads the extensions when an agent has a tick, and finds it by the extension, a tool or a skill', async () => {
    const wrapper = await mountComponent({
      agentDefs: [mockAgentDefs[0], { ...mockAgentDefs[1], extensionIds: ['desktop-control'] }],
    });
    const extensions = useExtensionsStore();
    expect(extensions.readList).toHaveBeenCalledTimes(1);
    extensions.list = {
      catalog: 'verified', platform: 'linux-x64',
      extensions: [{ id: 'desktop-control', name: 'Desktop Control', translations: null, agentTools: ['desktop_see'], agentSkills: ['screen-work'] }],
    } as never;

    for (const query of ['desktop control', 'desktop_see', 'screen-work']) {
      await wrapper.find('input[name="agent-search"]').setValue(query);
      expect(wrapper.findAllComponents(AgentCardStub).map((card) => card.props('agentDef').id)).toEqual(['2']);
    }
  });

  it('does not read the extensions when no agent has a tick', async () => {
    await mountComponent();
    expect(useExtensionsStore().readList).not.toHaveBeenCalled();
  });
});
