import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ServerSettingsBasicsPanel from '../../ServerSettingsBasicsPanel.vue'

const endpointStub = {
  emits: ['notify'],
  template: '<button data-testid="server-settings-endpoint-cards-stub" @click="$emit(\'notify\', { type: \'success\', message: \'Endpoint settings saved\' })">Endpoint Cards</button>',
}

const webSearchStub = {
  emits: ['notify'],
  template: '<button data-testid="web-search-configuration-card-stub" @click="$emit(\'notify\', { type: \'error\', message: \'Search save failed\' })">Web Search</button>',
}

const mountComponent = () => mount(ServerSettingsBasicsPanel, {
  global: {
    stubs: {
      ServerSettingsEndpointCards: endpointStub,
      ApplicationRunsCard: { template: '<div data-testid="application-runs-card-stub">Application runs</div>' },
      MediaDefaultModelsCard: { template: '<div data-testid="media-default-models-card-stub">Media Models</div>' },
      CodexFullAccessCard: { template: '<div data-testid="codex-full-access-card-stub">Codex Full Access</div>' },
      ClaudeRuntimeCard: { template: '<div data-testid="claude-runtime-card-stub">Claude runtime</div>' },
      LiveResponseStreamingCard: { template: '<div data-testid="live-response-streaming-card-stub">Live response</div>' },
      ShowInternalAgentsCard: { template: '<div data-testid="show-internal-agents-card-stub">Internal agents</div>' },
      FeaturedCatalogItemsCard: { template: '<div data-testid="featured-catalog-items-card-stub">Featured Catalog</div>' },
      WebSearchConfigurationCard: webSearchStub,
      CompactionConfigCard: { template: '<div data-testid="compaction-config-card-stub">Compaction</div>' },
      UpdateChecksCard: { template: '<div data-testid="update-checks-card-stub">Update checks</div>' },
    },
  },
})

describe('ServerSettingsBasicsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('composes only current endpoint and focused Basics cards', () => {
    const wrapper = mountComponent()

    expect(wrapper.find('[data-testid="server-settings-endpoint-cards-stub"]').exists()).toBe(true)
    // autobyteus-774 (REQ-002, REQ-012): Applications is always on; Basics keeps only the application-runs setting.
    expect(wrapper.find('[data-testid="application-runs-card-stub"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="applications-feature-toggle-card"]').exists()).toBe(false)
    // projects-always-on (AC-003): Projects is always available; Basics has no Projects switch.
    expect(wrapper.text()).not.toMatch(/Projects/)
    expect(wrapper.find('[data-testid="media-default-models-card-stub"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="codex-full-access-card-stub"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="claude-runtime-card-stub"]').exists()).toBe(true)
    expect(wrapper.html().indexOf('codex-full-access-card-stub')).toBeLessThan(wrapper.html().indexOf('claude-runtime-card-stub'))
    expect(wrapper.find('[data-testid="live-response-streaming-card-stub"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="show-internal-agents-card-stub"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="featured-catalog-items-card-stub"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="web-search-configuration-card-stub"]').exists()).toBe(true)
    // autobyteus-337 (REQ-007): GitHub is set up on the Integrations page, not in Basics.
    expect(wrapper.text()).not.toContain('GitHub')
    expect(wrapper.find('[data-testid="compaction-config-card-stub"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="update-checks-card-stub"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="streaming-parser-card"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="streaming-parser-toggle"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Streaming Parser')
    expect(wrapper.text()).not.toContain('XML tool calling')
  })

  it('owns Basics notifications emitted by endpoint and web search cards', async () => {
    const wrapper = mountComponent()

    await wrapper.get('[data-testid="server-settings-endpoint-cards-stub"]').trigger('click')
    expect(wrapper.get('[data-testid="server-settings-basics-notification"]').text()).toContain('Endpoint settings saved')

    await wrapper.get('[data-testid="web-search-configuration-card-stub"]').trigger('click')
    expect(wrapper.get('[data-testid="server-settings-basics-notification"]').text()).toContain('Search save failed')
  })
})
