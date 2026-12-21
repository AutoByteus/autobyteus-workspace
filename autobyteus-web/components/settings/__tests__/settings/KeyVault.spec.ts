import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useLLMProviderConfigStore } from '~/stores/llmProviderConfig'
import type { KeyVaultView, VaultKeyring } from '~/types/keyVault'
import VaultManager from '../../vault/VaultManager.vue'

const io = vi.hoisted(() => ({ fetch: vi.fn(), sharing: vi.fn(), query: vi.fn(), mutate: vi.fn(), revision: 1, provider: '' }))
vi.mock('vue-router', () => ({ useRoute: () => ({ path: '/settings', query: { provider: io.provider } }), useRouter: () => ({}) }))
vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({ authorizedFetch: (url: string, options: { method: string }) =>
  url.includes('/sharing?') && options.method === 'GET' ? io.sharing() : io.fetch(url, options) }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    get bindingRevision() { return io.revision },
    getBoundEndpoints: () => ({ rest: 'https://node.invalid/rest/' }),
  }),
}))

const summary = (id: string, label: string) => ({ id, label, addedAt: null })
const ring = (keys = [summary('a', 'Work'), summary('b', 'Personal')], inUse: string | null = 'a'): VaultKeyring =>
  ({ id: 'provider.openai.api-key', keys, inUse })
const page = (keyrings: VaultKeyring[] = [ring()]): KeyVaultView =>
  ({ vault: { kind: 'own', state: 'READY' }, keyrings, showTestKeys: false })
const answer = (body: object, ok = true) => io.fetch.mockResolvedValueOnce({ ok, json: async () => body })
const credential = (id: string) => ({
  apiKeyConfigured: false, provider: { id, name: id, isCustom: false, providerType: id, catalogMode: 'STATIC' },
})
const lastWrite = () => {
  const [url, init] = io.fetch.mock.calls.at(-1)!
  return { url, method: init.method, body: init.body && JSON.parse(init.body) }
}

let panel: VueWrapper
const by = (id: string) => '[data-testid="' + id + '"]'
const get = (id: string) => panel.get(by(id))
const has = (id: string) => panel.find(by(id)).exists()
const click = async (id: string) => { await get(id).trigger('click'); await flushPromises() }
const enter = async (id: string, value: string) => { await get(id).setValue(value) }
const open = async (initial: KeyVaultView) => {
  answer(initial)
  panel = mount(VaultManager, { attachTo: document.body, global: { stubs: { teleport: true, NuxtLink: true } } })
  await flushPromises()
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  io.provider = ''
  io.fetch.mockReset()
  io.sharing.mockResolvedValue({ ok: true, json: async () => ({ sharing: false, addresses: [], accessKeys: [] }) })
  io.query.mockResolvedValue({ data: {
    providerCredentialSettings: ['OPENAI', 'GEMINI', 'QWEN', 'OLLAMA'].map(credential),
    providerModelCatalogSnapshots: [],
    activeSearchProvider: null,
    getGeminiSetupConfig: { activeMode: null, vertexProject: null },
  } })
})
afterEach(() => { panel?.unmount(); vi.unstubAllGlobals() })

describe('Settings → Key Vault', () => {
  it('uses the node’s selection and does not silently select a replacement after removal', async () => {
    await open(page())
    expect(get('vault-key-Work').find(by('vault-in-use')).exists()).toBe(true)
    expect(panel.findAll(by('vault-dots'))).toHaveLength(2)
    expect(get('vault-key-input').attributes('type')).toBe('password')
    answer(ring(undefined, 'b'))
    await click('vault-use')
    expect(lastWrite()).toEqual({ url: 'https://node.invalid/rest/vault/keyrings/provider.openai.api-key/in-use', method: 'PUT', body: { keyId: 'b' } })
    await get('vault-key-Personal').get(by('vault-remove')).trigger('click')
    expect(io.fetch).toHaveBeenCalledTimes(2)
    answer(ring([summary('a', 'Work')], null))
    await click('vault-remove-yes')
    expect(lastWrite()).toMatchObject({ method: 'DELETE', url: expect.stringMatching(/keys\/b$/) })
    expect(has('vault-no-key-in-use')).toBe(true)
    expect(has('vault-in-use')).toBe(false)
    expect(has('vault-use')).toBe(true)
  })

  it('labels the first key, never echoes its value, and sends only the edited field when renaming', async () => {
    await open(page([]))
    await click('vault-provider-OPENAI')
    expect((get('vault-label-input').element as HTMLInputElement).value).toBe('Default')
    await enter('vault-key-input', 'synthetic-only')
    answer(ring([summary('a', 'Default')]))
    await click('vault-save')
    expect(lastWrite()).toMatchObject({ method: 'POST', body: { label: 'Default', value: 'synthetic-only' } })
    expect((get('vault-key-input').element as HTMLInputElement).value).toBe('')
    expect(JSON.stringify(useLLMProviderConfigStore().$state)).not.toContain('synthetic-only')
    await click('vault-rename')
    await enter('vault-rename-input', 'Work')
    answer(ring([summary('a', 'Work')]))
    await get('vault-rename-input').trigger('keydown.enter')
    await flushPromises()
    expect(lastWrite().body).toEqual({ label: 'Work' })
    expect(has('vault-key-Work')).toBe(true)
    await click('vault-add')
    await enter('vault-label-input', ' w OR k ')
    await get('vault-form-add').get(by('vault-key-input')).setValue('other')
    await get('vault-form-add').get(by('vault-save')).trigger('click')
    expect(get('vault-form-error').text()).toContain('already exists')
    expect(io.fetch).toHaveBeenCalledTimes(3)
  })

  it('checks and saves Qwen in one action, keeping a refused edit private and retryable', async () => {
    await open(page())
    await click('vault-provider-QWEN')
    await enter('vault-key-input', 'synthetic-only')
    await enter('vault-extra-input', 'https://qwen.invalid/v1')
    answer({ code: 'QWEN_KEY_REFUSED', message: 'do not display' }, false)
    await click('vault-save')
    expect(get('vault-form-error').text()).toContain('Qwen refused')
    expect(panel.text()).not.toContain('do not display')
    expect(io.fetch).toHaveBeenCalledTimes(2)
    expect(lastWrite().body).toEqual({ label: 'Default', value: 'synthetic-only', baseUrl: 'https://qwen.invalid/v1' })
    const saved = { id: 'provider.qwen.api-key', inUse: 'q', keys: [{ ...summary('q', 'Default'), baseUrl: 'https://qwen.invalid/v1' }] }
    answer(saved)
    await click('vault-save')
    expect(has('vault-dots')).toBe(true)
    await enter('vault-extra-input', 'https://other.invalid/v1')
    answer({ code: 'QWEN_ADDRESS_NO_ANSWER' }, false)
    await click('vault-save')
    expect(lastWrite().body).toEqual({ baseUrl: 'https://other.invalid/v1' })
    expect(get('vault-form-error').text()).toContain('other.invalid')
  })

  it('reads Others only there, preserves owner identity, and updates just the specified field', async () => {
    await open(page())
    const owner = { kind: 'mcp-server', ownerId: 'tools', name: 'Tools' }
    const field = { field: 'env.API', label: 'API', state: 'not-set', required: false }
    answer({ owners: [{ ...owner, secrets: [field] }] })
    await click('vault-tab-other')
    expect(lastWrite().url).toBe('https://node.invalid/rest/vault/others')
    expect(panel.get('#vault-owner-name').text()).toBe('Tools')
    await enter('vault-secret-input', 'synthetic-only')
    answer({ owners: [{ ...owner, secrets: [{ ...field, state: 'set' }] }] })
    await click('vault-save')
    expect(lastWrite().body).toEqual({ kind: owner.kind, ownerId: 'tools', field: 'env.API', value: 'synthetic-only' })
    expect(has('vault-dots')).toBe(true)
    expect((get('vault-secret-input').element as HTMLInputElement).value).toBe('')
  })

  it('can change the search service without resubmitting its key or asking for the other ones', async () => {
    await open(page([{ ...ring([summary('a', 'Default')]), id: 'search.serpapi.api-key' }]))
    await click('vault-provider-WEB_SEARCH')
    expect(has('vault-keys-SERPAPI')).toBe(true)
    io.mutate.mockResolvedValueOnce({ data: { useSearchProvider: 'serpapi' } })
    await click('vault-activate')
    expect(io.mutate.mock.calls.at(-1)?.[0].variables).toEqual({ provider: 'serpapi' })
    expect(has('vault-activate')).toBe(false)
    expect(io.fetch).toHaveBeenCalledTimes(1)
  })

  it('clears a new provider draft on leaving and never shows an old probe result on return', async () => {
    await open(page())
    await click('vault-provider-__new_custom_provider__')
    await enter('custom-provider-name', 'Test')
    await enter('custom-provider-base-url', 'https://test.invalid')
    await enter('custom-provider-key', 'synthetic-only')
    io.mutate.mockResolvedValueOnce({ data: { probeCustomProvider: { discoveredModels: [{ id: 'a', name: 'Model' }] } } })
    await click('custom-provider-load')
    expect(has('custom-provider-save')).toBe(true)
    await click('vault-provider-WEB_SEARCH')
    await click('vault-provider-__new_custom_provider__')
    expect(has('custom-provider-save')).toBe(false)
    expect((get('custom-provider-key').element as HTMLInputElement).value).toBe('')
  })

  it('never sends a pending edit to a new node', async () => {
    await open(page())
    await enter('vault-key-input', 'synthetic-only')
    io.revision++
    await click('vault-save')
    expect(io.fetch).toHaveBeenCalledTimes(1)
  })

  it('opens the exact keyring from a failed turn, even if another Gemini option has keys', async () => {
    io.provider = 'GEMINI_VERTEX_EXPRESS'
    await open(page([{ ...ring(), id: 'provider.google.ai-studio.api-key' }]))
    expect(has('vault-options-gemini')).toBe(true)
    expect(has('vault-key-Work')).toBe(false)
    expect(has('vault-key-input')).toBe(true)
  })

  it('offers retry instead of reporting a damaged file when the node did not answer', async () => {
    io.fetch.mockRejectedValueOnce(new Error('unavailable'))
    await open(page())
    expect(has('vault-unreadable')).toBe(false)
    await click('vault-retry')
    expect(has('vault-key-Work')).toBe(true)
  })

  it('gives a connected node a local choice without a key editor or any local fallback', async () => {
    const connection = { kind: 'connected', name: 'Studio', address: 'https://other.invalid', ownKeysUnused: [], state: 'READY', lastReachedAt: null } as const
    await open({ ...page([{ ...ring(), choice: 'b' }]), vault: { ...connection, ownKeysUnused: [] } })
    expect(get('vault-connection').text()).toContain('Studio')
    expect(has('vault-key-input')).toBe(false)
    expect(has('vault-remove')).toBe(false)
    expect(get('vault-key-Personal').find(by('vault-in-use')).exists()).toBe(true)
    expect(get('vault-key-Work').find(by('vault-others-use')).exists()).toBe(true)
    answer({ ...ring(), choice: null })
    await click('vault-use')
    expect(lastWrite().body).toEqual({ keyId: 'a' })
    expect(has('vault-others-use')).toBe(false)
  })

  it('names a removed choice even when no key remains, with no Add key action', async () => {
    await open({ ...page([{ ...ring([], null), choice: 'b' }]),
      vault: { kind: 'connected', name: 'Studio', address: 'https://other.invalid', ownKeysUnused: [], state: 'READY', lastReachedAt: null } })
    await click('vault-provider-OPENAI')
    expect(get('vault-choice-removed').text()).toContain('Studio')
    expect(has('vault-key-input')).toBe(false)
  })

  it('does not present a missing index as an empty vault and shows test keys only when enabled', async () => {
    await open({ ...page([]), vault: { kind: 'own', state: 'KEY_INDEX_MISSING' } })
    expect(has('vault-unreadable')).toBe(true)
    expect(has('vault-tab-keys')).toBe(false)
    answer({ ...page(), showTestKeys: true })
    await get('vault-unreadable').get('button').trigger('click')
    await flushPromises()
    expect(has('vault-provider-TEST_GITHUB')).toBe(true)
    await click('vault-provider-OLLAMA')
    expect(has('vault-ollama')).toBe(true)
    expect(has('vault-key-input')).toBe(false)
  })
})
