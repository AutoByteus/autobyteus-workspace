import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { matchesModelQuery, toChatModelOption, useChatModelCatalog } from '../../useChatModelCatalog'
import ChatModelList from '~/components/chat/ChatModelList.vue'
import type { ModelInfo } from '~/stores/llmProviderConfigSupport'

// The live catalog records from UVF-001 (Claude Agent SDK and Codex), trimmed to the label fields.
const claude = (modelIdentifier: string, name: string, canonicalName: string, recommended = false) => ({
  modelIdentifier, name, canonicalName, description: null, providerType: 'ANTHROPIC',
  selectionPresentation: { recommended },
}) as unknown as ModelInfo
const catalog = vi.hoisted(() => ({ providers: {} as Record<string, unknown[]> }))
vi.mock('~/stores/llmProviderConfig', () => ({
  useLLMProviderConfigStore: () => ({
    providersWithModelsForSelection: (runtimeKind: string) => catalog.providers[runtimeKind] ?? [],
    catalogSnapshot: () => ({ state: 'ready' }),
    fetchProvidersWithModels: vi.fn(async () => undefined),
    modelConfigSchemaByIdentifier: () => null,
  }),
}))
const availability = vi.hoisted(() => ({
  availabilities: [] as Array<{ runtimeKind: string; enabled: boolean; reason: string | null }>,
  fetchRuntimeAvailabilities: vi.fn(async () => [] as unknown[]),
  fetchRuntimeAvailability: vi.fn(async (_runtimeKind: string, _force?: boolean): Promise<unknown> => null),
}))
vi.mock('~/stores/runtimeAvailabilityStore', () => ({
  useRuntimeAvailabilityStore: () => availability,
}))

const withCatalog = () => {
  let api!: ReturnType<typeof useChatModelCatalog>
  mount(defineComponent({ setup() { api = useChatModelCatalog(); return () => h('div') } }))
  return api
}

describe('useChatModelCatalog labels (D-16)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    catalog.providers = {
      claude_agent_sdk: [{ provider: { name: 'Anthropic' }, models: [
        claude('sonnet', 'Sonnet 5', 'claude-sonnet-5'),
        claude('haiku', 'Haiku 4.5', 'claude-haiku-4-5-20251001'),
        claude('opus', 'Opus 5.5', 'claude-opus-5-5', true),
      ] }],
      codex_app_server: [{ provider: { name: 'OpenAI' }, models: [
        { modelIdentifier: 'gpt-6-astra', name: 'GPT-6-Astra (default reasoning: medium)', canonicalName: 'gpt-6-astra', description: null, providerType: 'OPENAI' },
      ] }],
      autobyteus: [{ provider: { name: 'OpenAI' }, models: [
        { modelIdentifier: 'gpt-5.5-rpa', name: 'GPT 5.5', canonicalName: 'gpt-5.5', description: null, providerType: 'OPENAI' },
      ] }],
    }
  })

  it('V-L1: Claude Agent SDK rows use the canonical name, the display name as secondary, Recommended first', () => {
    const models = withCatalog().modelGroups('claude_agent_sdk')[0]!.models
    expect(models.map((model) => model.llmModelIdentifier)).toEqual(['opus', 'haiku', 'sonnet'])
    expect(models[0]).toMatchObject({ label: 'claude-opus-5-5', secondary: 'Opus 5.5', recommended: true })
    expect(withCatalog().modelLabel('claude_agent_sdk', 'opus')).toBe('claude-opus-5-5')
  })

  it('V-L3: Codex rows show display names; V-L4: AutoByteus rows show identifiers', () => {
    const api = withCatalog()
    expect(api.modelGroups('codex_app_server')[0]!.models[0]!.label).toBe('GPT-6-Astra (default reasoning: medium)')
    expect(api.modelGroups('autobyteus')[0]!.models[0]!.label).toBe('gpt-5.5-rpa')
  })

  it('search matches the display name, canonical name and identifier with one predicate', () => {
    const api = withCatalog()
    expect(api.search('Opus 5.5', ['claude_agent_sdk']).map((model) => model.llmModelIdentifier)).toEqual(['opus'])
    expect(api.search('claude-haiku', ['claude_agent_sdk']).map((model) => model.llmModelIdentifier)).toEqual(['haiku'])
    expect(api.search('sonnet claude', ['claude_agent_sdk']).map((model) => model.llmModelIdentifier)).toEqual(['sonnet'])
    expect(api.search('   ', ['claude_agent_sdk'])).toEqual([])
    const options = api.modelGroups('claude_agent_sdk')[0]!.models
    expect(matchesModelQuery(options[0]!, ['anthropic', 'claude agent sdk'])).toBe(true)
  })

  it('labels a model without a catalog record by its identifier', () => {
    const bare = toChatModelOption({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-legacy', providerName: 'OpenAI' })
    expect(bare).toMatchObject({ label: 'gpt-legacy', secondary: null, recommended: false })
  })

  it('renders label + Recommended on one line, the secondary line below, and the full text as title', () => {
    const groups = withCatalog().modelGroups('claude_agent_sdk')
    const wrapper = mount(ChatModelList, {
      props: { runtimeKind: 'claude_agent_sdk', state: 'ready', groups, currentModelIdentifier: 'opus' },
      global: { mocks: { $t: (key: string) => (key === 'chat.model.recommended' ? 'Recommended' : key) } },
    })
    const row = wrapper.get('[data-test="chat-model-option-opus"]')
    expect(row.get('[data-test="chat-model-option-label"]').text()).toBe('claude-opus-5-5')
    expect(row.get('[data-test="chat-model-option-recommended"]').text()).toBe('Recommended')
    expect(row.get('[data-test="chat-model-option-secondary"]').text()).toBe('Opus 5.5')
    expect(row.attributes('title')).toBe('claude-opus-5-5 — Opus 5.5')
    expect(wrapper.find('[data-test="chat-model-option-haiku"] [data-test="chat-model-option-recommended"]').exists()).toBe(false)
  })
})

describe('useChatModelCatalog availability re-check (REQ-004)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    availability.availabilities = []
    availability.fetchRuntimeAvailabilities.mockReset().mockResolvedValue([])
    availability.fetchRuntimeAvailability.mockReset().mockResolvedValue(null)
  })

  it('loads availability on the first open without forcing any runtime (empty store)', async () => {
    await withCatalog().ensureAvailability()
    expect(availability.fetchRuntimeAvailabilities).toHaveBeenCalledTimes(1)
    expect(availability.fetchRuntimeAvailabilities).toHaveBeenCalledWith()
    expect(availability.fetchRuntimeAvailability).not.toHaveBeenCalled()
  })

  it('re-checks only the runtimes shown as unavailable on a later open (AC-004)', async () => {
    availability.availabilities = [
      { runtimeKind: 'codex_app_server', enabled: true, reason: null },
      { runtimeKind: 'antigravity_cli', enabled: false, reason: 'Antigravity CLI is not signed in.' },
    ]
    await withCatalog().ensureAvailability()
    expect(availability.fetchRuntimeAvailabilities).toHaveBeenCalledWith()
    expect(availability.fetchRuntimeAvailability).toHaveBeenCalledTimes(1)
    expect(availability.fetchRuntimeAvailability).toHaveBeenCalledWith('antigravity_cli', true)
  })

  it('sends no forced re-check when every runtime is available (AC-005)', async () => {
    availability.availabilities = [
      { runtimeKind: 'codex_app_server', enabled: true, reason: null },
      { runtimeKind: 'antigravity_cli', enabled: true, reason: null },
    ]
    await withCatalog().ensureAvailability()
    expect(availability.fetchRuntimeAvailability).not.toHaveBeenCalled()
  })

  it('swallows a failed re-check, leaving the store to keep the row unavailable', async () => {
    availability.availabilities = [{ runtimeKind: 'antigravity_cli', enabled: false, reason: 'x' }]
    availability.fetchRuntimeAvailability.mockRejectedValue(new Error('network'))
    await expect(withCatalog().ensureAvailability()).resolves.toBeUndefined()
  })
})
