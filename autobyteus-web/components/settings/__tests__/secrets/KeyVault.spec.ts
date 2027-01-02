import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useLLMProviderConfigStore } from '~/stores/llmProviderConfig'
import type { KeyVaultView, VaultKeyring } from '~/types/keyVault'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { nodeApplication, readApplicationCatalog } from '~/test-support/applicationCatalogFixture'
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
    waitForBoundBackendReady: async () => true,
  }),
}))

const summary = (id: string, label: string) => ({ id, label, key: { addedAt: null } })
const empty = (id: string, label: string) => ({ id, label, key: null })
const ring = (organizations: VaultKeyring['organizations'] = [summary('a', 'Work'), summary('b', 'Personal')], inUse: string | null = 'a'): VaultKeyring =>
  ({ id: 'provider.openai.api-key', organizations, inUse })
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
/** The open rows for new organizations, and what is typed in them: [name, key]. */
const rows = () => panel.findAll(by('vault-form-add'))
const nameOf = (index: number) => rows()[index]!.get(by('vault-label-input')).element as HTMLInputElement
const keyOf = (index: number) => rows()[index]!.get(by('vault-key-input')).element as HTMLInputElement
const typed = () => rows().map((_, index) => [nameOf(index).value, keyOf(index).value])
const type = async (index: number, key: string, name?: string) => {
  if (name !== undefined) await rows()[index]!.get(by('vault-label-input')).setValue(name)
  await rows()[index]!.get(by('vault-key-input')).setValue(key)
}
const inRow = async (index: number, id: string) => { await rows()[index]!.get(by(id)).trigger('click'); await flushPromises() }
const askToRemove = async (label: string) => { await get(`vault-organization-${label}`).get(by('vault-remove')).trigger('click') }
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
    expect(get('vault-organization-Work').find(by('vault-in-use')).exists()).toBe(true)
    expect(panel.findAll(by('vault-dots'))).toHaveLength(2)
    expect(get('vault-key-input').attributes('type')).toBe('password')
    answer(ring(undefined, 'b'))
    await click('vault-use')
    expect(lastWrite()).toEqual({ url: 'https://node.invalid/rest/vault/keyrings/provider.openai.api-key/in-use', method: 'PUT', body: { organizationId: 'b' } })
    await get('vault-organization-Personal').get(by('vault-remove')).trigger('click')
    expect(io.fetch).toHaveBeenCalledTimes(2)
    expect(get('vault-remove-confirm').text()).toContain('Remove the key of “Personal”?')
    answer(ring([summary('a', 'Work'), empty('b', 'Personal')], 'b'))
    await click('vault-remove-yes')
    expect(lastWrite()).toMatchObject({ method: 'DELETE', url: expect.stringMatching(/organizations\/b\/key$/) })
    const retained = get('vault-organization-Personal')
    expect(retained.get(by('vault-no-key')).text()).toBe('No key')
    expect(retained.find(by('vault-in-use')).exists()).toBe(true)
    expect(retained.get(by('vault-key-input')).element).toBe(document.activeElement)
    await askToRemove('Personal')
    expect(get('vault-remove-confirm').text()).toContain('Remove the organization “Personal”?')
    answer(ring([summary('a', 'Work')], null))
    await click('vault-remove-yes')
    expect(lastWrite()).toMatchObject({ method: 'DELETE', url: expect.stringMatching(/organizations\/b$/) })
    expect(has('vault-no-key-in-use')).toBe(true)
    expect(has('vault-in-use')).toBe(false)
    expect(has('vault-use')).toBe(true)
  })

  it('keeps a keyless organization instead of opening Default and saves a new key under its id', async () => {
    await open(page([ring([empty('a', 'Work')])]))
    expect(rows()).toHaveLength(0)
    expect(has('vault-head')).toBe(false)
    expect(has('vault-dots')).toBe(false)
    await click('vault-add')
    expect(has('vault-head')).toBe(true)
    await inRow(0, 'vault-add-cancel')
    await enter('vault-key-input', 'synthetic-only')
    answer(ring([summary('a', 'Work')]))
    await get('vault-key-input').trigger('keydown.enter')
    await flushPromises()
    expect(lastWrite()).toMatchObject({ method: 'PATCH', url: expect.stringMatching(/organizations\/a$/), body: { value: 'synthetic-only' } })
    expect(has('vault-in-use')).toBe(true)
    expect(has('vault-dots')).toBe(true)
    expect(has('vault-no-key')).toBe(false)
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
    expect(has('vault-organization-Work')).toBe(true)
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
    const saved = { id: 'provider.qwen.api-key', inUse: 'q', organizations: [{ id: 'q', label: 'Default', key: { addedAt: null, baseUrl: 'https://qwen.invalid/v1' } }] }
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

  it('names applications by their shown name, sorted by it in AutoByteus\'s language, and keeps the other kinds as the node sent them (autobyteus-1001)', async () => {
    const secrets = [{ field: 'token', label: 'Token', state: 'not-set', required: false }]
    const owner = (kind: string, ownerId: string, name: string) => ({ kind, ownerId, name, secrets })
    await localizationRuntime.setPreference('zh-CN')
    try {
      await open(page())
      await readApplicationCatalog(io.query, [
        nodeApplication({ id: 'anchor', name: 'Anchor', translations: { 'zh-CN': { name: '走' } } }),
        nodeApplication({ id: 'zebra', name: 'Zebra', translations: { 'zh-CN': { name: '安' } } }),
      ])
      answer({ owners: [
        owner('mcp-server', 'z', 'Zeta tools'), owner('mcp-server', 'a', 'Alpha tools'),
        owner('application', 'anchor', 'Anchor'), owner('application', 'zebra', 'Zebra'), owner('application', 'gone', 'Old Probe'),
      ] })
      await click('vault-tab-other')
      const menu = () => panel.findAll('[data-testid^="vault-owner-"]').map((entry) => entry.attributes('data-testid'))
        .filter((id) => /^vault-owner-(mcp|application)-/.test(id!))
      expect(menu().slice(0, 2)).toEqual(['vault-owner-mcp-z', 'vault-owner-mcp-a'])
      expect(menu().slice(2).filter((id) => id !== 'vault-owner-application-gone')).toEqual(['vault-owner-application-zebra', 'vault-owner-application-anchor'])
      expect(get('vault-owner-application-gone').text()).toContain('Old Probe')

      await click('vault-owner-application-zebra')
      expect(panel.get('#vault-owner-name').text()).toBe('安')
      await enter('vault-secret-input', 'synthetic-only')
      answer({ owners: [{ ...owner('application', 'zebra', 'Zebra'), secrets: [{ ...secrets[0], state: 'set' }] }] })
      await click('vault-save')
      expect(lastWrite().body).toEqual({ kind: 'application', ownerId: 'zebra', field: 'token', value: 'synthetic-only' })

      await localizationRuntime.setPreference('en')
      await flushPromises()
      expect(panel.get('#vault-owner-name').text()).toBe('Zebra')
    } finally {
      await localizationRuntime.setPreference('system')
    }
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
    expect(has('vault-organization-Work')).toBe(false)
    expect(has('vault-key-input')).toBe(true)
  })

  it('offers retry instead of reporting a damaged file when the node did not answer', async () => {
    io.fetch.mockRejectedValueOnce(new Error('unavailable'))
    await open(page())
    expect(has('vault-unreadable')).toBe(false)
    await click('vault-retry')
    expect(has('vault-organization-Work')).toBe(true)
  })

  it('gives a connected node a local choice without a key editor or any local fallback', async () => {
    const connection = { kind: 'connected', name: 'Studio', address: 'https://other.invalid', ownKeysUnused: [], state: 'READY', lastReachedAt: null } as const
    await open({ ...page([{ ...ring(), choice: 'b' }]), vault: { ...connection, ownKeysUnused: [] } })
    expect(get('vault-connection').text()).toContain('Studio')
    expect(has('vault-key-input')).toBe(false)
    expect(has('vault-remove')).toBe(false)
    expect(has('vault-add')).toBe(false)
    expect(get('vault-organization-Personal').find(by('vault-in-use')).exists()).toBe(true)
    expect(get('vault-organization-Work').find(by('vault-others-use')).exists()).toBe(true)
    answer({ ...ring(), choice: null })
    await click('vault-use')
    expect(lastWrite().body).toEqual({ organizationId: 'a' })
    expect(has('vault-others-use')).toBe(false)
  })

  it('names a removed choice even when no key remains, with no Add organization action', async () => {
    await open({ ...page([{ ...ring([], null), choice: 'b' }]),
      vault: { kind: 'connected', name: 'Studio', address: 'https://other.invalid', ownKeysUnused: [], state: 'READY', lastReachedAt: null } })
    await click('vault-provider-OPENAI')
    expect(get('vault-choice-removed').text()).toContain('Studio')
    expect(has('vault-key-input')).toBe(false)
    expect(has('vault-add')).toBe(false)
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
    expect(has('vault-add')).toBe(false)
  })

  it('offers Add organization for a provider, a Gemini mode and a search service that have no key', async () => {
    await open(page([]))
    for (const provider of ['OPENAI', 'GEMINI', 'WEB_SEARCH']) {
      await click(`vault-provider-${provider}`)
      expect(has('vault-add'), provider).toBe(true)
      expect(typed(), provider).toEqual([['Default', '']])
      expect(has('vault-add-cancel'), provider).toBe(false)
      expect(has('vault-no-key-in-use'), provider).toBe(false)
    }
  })

  it('adds one row on each click and keeps what was typed in the rows already open', async () => {
    await open(page([]))
    await click('vault-provider-OPENAI')
    await type(0, 'first-typed')
    await click('vault-add')
    expect(document.activeElement).toBe(nameOf(1))
    await type(1, 'second-typed', 'Second')
    await click('vault-add')
    expect(document.activeElement).toBe(nameOf(2))
    expect(typed()).toEqual([['Default', 'first-typed'], ['Second', 'second-typed'], ['', '']])
    expect(has('vault-add')).toBe(true)
    expect(has('vault-no-key-in-use')).toBe(false)
  })

  it('keeps the Default row and its typed key when the row below it is saved first', async () => {
    await open(page([]))
    await click('vault-provider-OPENAI')
    await type(0, 'default-typed')
    await click('vault-add')
    await type(1, 'work-typed', 'Work')
    const defaultRow = rows()[0]!.element
    answer(ring([summary('a', 'Work')]))
    await inRow(1, 'vault-save')
    expect(lastWrite().body).toEqual({ label: 'Work', value: 'work-typed' })
    expect(get('vault-organization-Work').find(by('vault-in-use')).exists()).toBe(true)
    expect(typed()).toEqual([['Default', 'default-typed']])
    expect(rows()[0]!.element).toBe(defaultRow)
    expect(has('vault-add-cancel')).toBe(true)
    answer(ring([summary('a', 'Work'), summary('b', 'Default')]))
    await inRow(0, 'vault-save')
    expect(lastWrite().body).toEqual({ label: 'Default', value: 'default-typed' })
    expect(has('vault-organization-Default')).toBe(true)
    expect(rows()).toHaveLength(0)
    expect(has('vault-add')).toBe(true)
  })

  it('keeps the other open row when a first Gemini or search key is saved and the node’s choice is read again', async () => {
    await open(page([]))
    for (const [provider, id, choiceThen] of [
      ['GEMINI', 'provider.google.ai-studio.api-key', { getGeminiSetupConfig: { activeMode: 'AI_STUDIO', vertexProject: null } }],
      ['WEB_SEARCH', 'search.serper.api-key', { activeSearchProvider: 'serper' }],
    ] as const) {
      await click(`vault-provider-${provider}`)
      await type(0, 'default-typed')
      await click('vault-add')
      await type(1, 'work-typed', 'Work')
      const defaultRow = rows()[0]!.element
      let readAgain!: (reply: object) => void
      io.query.mockImplementationOnce(() => new Promise((resolve) => { readAgain = resolve }))
      answer({ id, organizations: [summary('a', 'Work')], inUse: 'a' })
      await inRow(1, 'vault-save')
      // The choice is still being read: the saved key is there, and the other row is untouched
      expect(has('vault-organization-Work'), provider).toBe(true)
      expect(typed()[0], provider).toEqual(['Default', 'default-typed'])
      readAgain({ data: choiceThen })
      await flushPromises()
      expect(typed(), provider).toEqual([['Default', 'default-typed']])
      expect(rows()[0]!.element, provider).toBe(defaultRow)
    }
  })

  it('shows a refusal under its own row only, also for a name another row has just saved', async () => {
    await open(page([]))
    await click('vault-provider-OPENAI')
    await type(0, 'first-typed', 'Same')
    await click('vault-add')
    await type(1, '', 'Same')
    await inRow(1, 'vault-save')
    expect(panel.findAll(by('vault-form-error'))).toHaveLength(1)
    expect(rows()[1]!.find(by('vault-form-error')).exists()).toBe(true)
    await type(1, 'second-typed')
    answer({ code: 'VAULT_LABEL_TAKEN' }, false)
    await inRow(1, 'vault-save')
    expect(rows()[0]!.find(by('vault-form-error')).exists()).toBe(false)
    expect(rows()[1]!.get(by('vault-form-error')).text()).toContain('already exists')
    answer(ring([summary('a', 'Same')]))
    await inRow(1, 'vault-save')
    await inRow(0, 'vault-save')
    expect(rows()[0]!.get(by('vault-form-error')).text()).toContain('already exists')
    expect(typed()).toEqual([['Same', 'first-typed']])
    expect(io.fetch).toHaveBeenCalledTimes(3)
  })

  it('cancels only the row asked for, and keeps one row while a provider has no key', async () => {
    await open(page([]))
    await click('vault-provider-OPENAI')
    await click('vault-add')
    await click('vault-add')
    await type(0, 'one', 'One')
    await type(1, 'two', 'Two')
    await type(2, 'three', 'Three')
    expect(panel.findAll(by('vault-add-cancel'))).toHaveLength(3)
    await inRow(1, 'vault-add-cancel')
    expect(typed()).toEqual([['One', 'one'], ['Three', 'three']])
    await inRow(0, 'vault-add-cancel')
    expect(typed()).toEqual([['Three', 'three']])
    expect(has('vault-add-cancel')).toBe(false)
    await click('vault-provider-WEB_SEARCH')
    await click('vault-provider-OPENAI')
    expect(typed()).toEqual([['Default', '']])
  })

  it('closes the only added row of a provider that has a key', async () => {
    await open(page())
    expect(rows()).toHaveLength(0)
    await click('vault-add')
    await inRow(0, 'vault-add-cancel')
    expect(rows()).toHaveLength(0)
    expect(has('vault-add')).toBe(true)
  })

  it('keeps an open row and its text while a saved key is removed', async () => {
    await open(page())
    await click('vault-add')
    await type(0, 'third-typed', 'Third')
    await askToRemove('Personal')
    expect(typed()).toEqual([['Third', 'third-typed']])
    answer(ring([summary('a', 'Work'), empty('b', 'Personal')]))
    await click('vault-remove-yes')
    expect(typed()).toEqual([['Third', 'third-typed']])
    expect(get('vault-organization-Personal').find(by('vault-use')).exists()).toBe(false)
    await askToRemove('Personal')
    answer(ring([summary('a', 'Work')]))
    await click('vault-remove-yes')
    expect(typed()).toEqual([['Third', 'third-typed']])
    await askToRemove('Work')
    answer(ring([empty('a', 'Work')]))
    await click('vault-remove-yes')
    expect(has('vault-no-key')).toBe(true)
    expect(typed()).toEqual([['Third', 'third-typed']])
    expect(has('vault-add-cancel')).toBe(true)
    await askToRemove('Work')
    answer(ring([], null))
    await click('vault-remove-yes')
    expect(typed()).toEqual([['Third', 'third-typed']])
    expect(has('vault-add-cancel')).toBe(false)
  })

  it('opens the Default row when the last organization is removed, and Add organization closes an open Remove question', async () => {
    await open(page([ring([summary('a', 'Work')])]))
    await askToRemove('Work')
    await click('vault-add')
    expect(has('vault-remove-confirm')).toBe(false)
    await inRow(0, 'vault-add-cancel')
    await askToRemove('Work')
    answer(ring([empty('a', 'Work')]))
    await click('vault-remove-yes')
    expect(has('vault-no-key')).toBe(true)
    expect(rows()).toHaveLength(0)
    await askToRemove('Work')
    answer(ring([], null))
    await click('vault-remove-yes')
    expect(typed()).toEqual([['Default', '']])
    expect(has('vault-add-cancel')).toBe(false)
    expect(has('vault-no-key-in-use')).toBe(false)
    expect(has('vault-add')).toBe(true)
  })

  it('offers no Add organization for the Vertex project or a custom provider', async () => {
    io.query.mockResolvedValue({ data: {
      providerCredentialSettings: [...['OPENAI', 'GEMINI'].map(credential),
        { apiKeyConfigured: true, provider: { ...credential('custom-1').provider, name: 'Mine', isCustom: true, baseUrl: 'https://mine.invalid' } }],
      providerModelCatalogSnapshots: [],
      activeSearchProvider: null,
      getGeminiSetupConfig: { activeMode: null, vertexProject: null },
    } })
    await open(page())
    await click('vault-provider-GEMINI')
    await click('vault-choice-VERTEX_PROJECT')
    expect(has('vault-vertex-project')).toBe(true)
    expect(has('vault-add')).toBe(false)
    await click('vault-provider-custom-1')
    expect(has('custom-provider-address')).toBe(true)
    expect(has('vault-add')).toBe(false)
  })
})
