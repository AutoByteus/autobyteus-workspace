import { createTestingPinia } from '@pinia/testing'
import { mount } from '@vue/test-utils'
import { setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useLLMProviderConfigStore } from '~/stores/llmProviderConfig'
import { useProviderApiKeySectionRuntime } from '../useProviderApiKeySectionRuntime'

const translations: Record<string, string> = {
  'settings.components.settings.ProviderAPIKeyManager.models_reloaded_for_provider': 'Reloaded {{provider}}',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_reload_models_for_provider': 'Failed {{provider}}',
  'settings.components.settings.ProviderAPIKeyManager.new_custom_provider': 'New Provider',
}
const translate = (key: string, params?: Record<string, unknown>) =>
  (translations[key] ?? key).replace(/\{\{\s*(\w+)\s*\}\}/g, (_, token) => String(params?.[token] ?? ''))
vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({ t: translate }),
}))

const descriptor = (id: string, catalogMode: 'STATIC' | 'DISCOVERED') => ({
  id,
  name: id === 'OPENAI' ? 'OpenAI' : id === 'LMSTUDIO' ? 'LM Studio' : id,
  providerType: id,
  isCustom: false,
  baseUrl: null,
  catalogMode,
})
const setting = (id: string, configured: boolean, mode: 'STATIC' | 'DISCOVERED') => ({
  provider: descriptor(id, mode),
  apiKeyConfigured: configured,
})
const snapshot = (
  id: string,
  mode: 'STATIC' | 'DISCOVERED',
  state: 'IDLE' | 'READY' = mode === 'STATIC' ? 'READY' : 'IDLE',
) => ({
  runtimeKind: 'autobyteus',
  ownerProvider: descriptor(id, mode),
  sources: mode === 'STATIC' ? [] : [{
    state, modelCount: state === 'READY' ? 1 : 0,
    successfulUnitCount: state === 'READY' ? 1 : 0, failedUnitCount: 0, safeMessage: null,
  }],
  llmModels: state === 'READY' ? [{
    modelIdentifier: `${id}-model`, name: `${id} model`, value: `${id}-model`,
    canonicalName: `${id}-model`, providerId: id, providerName: id,
    providerType: id, runtime: 'api',
  }] : [],
  audioModels: [], imageModels: [], videoModels: [],
})
/** A discovered provider's one model source, with LLM rows when it reports any. */
const freshnessSnapshot = (
  source: { state: 'READY' | 'PARTIAL' | 'STALE_ERROR' | 'ERROR'; modelCount: number },
) => ({
  runtimeKind: 'autobyteus',
  ownerProvider: descriptor('LMSTUDIO', 'DISCOVERED'),
  sources: [{
    ...source,
    successfulUnitCount: source.state === 'READY' || source.state === 'PARTIAL' ? 1 : 0,
    failedUnitCount: source.state === 'READY' ? 0 : 1,
    safeMessage: source.state === 'READY' ? null : 'MODEL_DISCOVERY_UNAVAILABLE',
  }],
  llmModels: source.modelCount > 0 ? snapshot('LMSTUDIO', 'DISCOVERED', 'READY').llmModels : [],
  audioModels: [],
  imageModels: [],
  videoModels: [],
})

const RuntimeHarness = defineComponent({
  setup(_, { expose }) {
    expose(useProviderApiKeySectionRuntime())
    return () => h('div')
  },
})

const mountRuntime = (options: {
  settings?: ReturnType<typeof setting>[]
  snapshots?: ReturnType<typeof snapshot>[]
} = {}) => {
  const settings = options.settings ?? [setting('OPENAI', true, 'STATIC')]
  const snapshots = options.snapshots ?? [snapshot('OPENAI', 'STATIC')]
  const pinia = createTestingPinia({
    createSpy: vi.fn,
    stubActions: true,
    initialState: {
      llmProviderConfig: {
        providerCredentialSettings: settings,
        hasFetchedProviderCredentialSettings: true,
        catalogByRuntimeKind: {
          autobyteus: {
            runtimeKind: 'autobyteus', currentRequestId: 1, state: 'ready',
            hasSuccessfulPayload: true,
            providersById: Object.fromEntries(snapshots.map(row => [row.ownerProvider.id, row])),
            errorMessage: null,
          },
        },
        geminiSetup: {
          activeMode: null, aiStudioConfigured: false,
          vertexExpressConfigured: false, vertexProject: null,
        },
      },
    },
  })
  setActivePinia(pinia)
  const store = useLLMProviderConfigStore()
  store.fetchProviderCredentialSettings = vi.fn().mockResolvedValue(settings)
  store.fetchProvidersWithModels = vi.fn().mockResolvedValue(store.catalogSnapshot('autobyteus'))
  store.fetchGeminiSetupConfig = vi.fn().mockResolvedValue(store.geminiSetup)
  store.ensureProviderModelCatalog = vi.fn().mockResolvedValue(snapshots[0])
  store.reloadProvider = vi.fn().mockResolvedValue(snapshots[0])
  store.probeCustomProvider = vi.fn()
  store.createCustomProvider = vi.fn()
  store.deleteCustomProvider = vi.fn()
  store.activateGeminiConfigurationOption = vi.fn()
  const wrapper = mount(RuntimeHarness, { global: { plugins: [pinia] } })
  return { wrapper, store }
}

const flushMicrotasks = async () => {
  await Promise.resolve()
  await Promise.resolve()
}

describe('useProviderApiKeySectionRuntime provider-scoped behavior', () => {
  beforeEach(() => vi.clearAllMocks())

  it('leaves selection and discovery to the vault rather than opening an unrelated provider', async () => {
    const { wrapper, store } = mountRuntime()
    store.fetchProvidersWithModels = vi.fn().mockReturnValue(new Promise(() => undefined))

    await expect((wrapper.vm as never as { initialize: () => Promise<void> }).initialize())
      .resolves.toBeUndefined()
    expect(store.fetchProviderCredentialSettings).toHaveBeenCalledOnce()
    expect((wrapper.vm as never as { selectedProviderId: string }).selectedProviderId).toBe('')
    expect(store.fetchProvidersWithModels).not.toHaveBeenCalled()
  })

  it('does not ensure or expose Reload for a static provider', async () => {
    const { wrapper, store } = mountRuntime()
    const runtime = wrapper.vm as never as {
      initialize: () => Promise<void>
      selectProvider: (id: string) => Promise<void>
      canReloadSelectedProvider: boolean
    }

    await runtime.initialize()
    await flushMicrotasks()
    await runtime.selectProvider('OPENAI')
    expect(store.ensureProviderModelCatalog).not.toHaveBeenCalled()
    expect(runtime.canReloadSelectedProvider).toBe(false)
  })

  it('ensures only a selected cold dynamic provider and reuses a warm snapshot', async () => {
    const settings = [
      setting('OPENAI', true, 'STATIC'),
      setting('LMSTUDIO', false, 'DISCOVERED'),
      setting('OLLAMA', false, 'DISCOVERED'),
    ]
    const { wrapper, store } = mountRuntime({
      settings,
      snapshots: [
        snapshot('OPENAI', 'STATIC'),
        snapshot('LMSTUDIO', 'DISCOVERED', 'IDLE'),
        snapshot('OLLAMA', 'DISCOVERED', 'READY'),
      ],
    })
    const runtime = wrapper.vm as never as { selectProvider: (id: string) => Promise<void> }

    await runtime.selectProvider('LMSTUDIO')
    expect(store.ensureProviderModelCatalog).toHaveBeenCalledWith('autobyteus', 'LMSTUDIO')
    vi.mocked(store.ensureProviderModelCatalog).mockClear()
    await runtime.selectProvider('OLLAMA')
    expect(store.ensureProviderModelCatalog).not.toHaveBeenCalled()
  })

  it('reloads only the selected dynamic provider', async () => {
    const { wrapper, store } = mountRuntime({
      settings: [setting('LMSTUDIO', true, 'DISCOVERED')],
      snapshots: [snapshot('LMSTUDIO', 'DISCOVERED', 'READY')],
    })
    const runtime = wrapper.vm as never as {
      selectProvider: (id: string) => Promise<void>
      reloadSelectedProvider: (id?: string) => Promise<void>
      canReloadSelectedProvider: boolean
    }

    await runtime.selectProvider('LMSTUDIO')
    expect(runtime.canReloadSelectedProvider).toBe(true)
    await runtime.reloadSelectedProvider('LMSTUDIO')
    expect(store.reloadProvider).toHaveBeenCalledWith('autobyteus', 'LMSTUDIO')
  })

  it('classifies a partial discovery with current rows as partial, not stale', async () => {
    const { wrapper } = mountRuntime({
      settings: [setting('LMSTUDIO', false, 'DISCOVERED')],
      snapshots: [freshnessSnapshot({ state: 'PARTIAL', modelCount: 1 }) as never],
    })
    const runtime = wrapper.vm as never as {
      selectProvider: (id: string) => Promise<void>
      hasPartialModelResult: boolean
      hasStaleModelResult: boolean
      hasUnavailableModelSource: boolean
    }

    await runtime.selectProvider('LMSTUDIO')
    expect(runtime.hasPartialModelResult).toBe(true)
    expect(runtime.hasStaleModelResult).toBe(false)
    expect(runtime.hasUnavailableModelSource).toBe(false)
  })

  it('classifies a successful-empty plus peer-failure aggregate as a zero-row partial result', async () => {
    const { wrapper } = mountRuntime({
      settings: [setting('LMSTUDIO', false, 'DISCOVERED')],
      snapshots: [freshnessSnapshot({ state: 'PARTIAL', modelCount: 0 }) as never],
    })
    const runtime = wrapper.vm as never as {
      selectProvider: (id: string) => Promise<void>
      hasPartialModelResult: boolean
      hasStaleModelResult: boolean
      hasUnavailableModelSource: boolean
      selectedProviderLlmModels: unknown[]
    }

    await runtime.selectProvider('LMSTUDIO')
    expect(runtime.selectedProviderLlmModels).toEqual([])
    expect(runtime.hasPartialModelResult).toBe(true)
    expect(runtime.hasStaleModelResult).toBe(false)
    expect(runtime.hasUnavailableModelSource).toBe(false)
  })

  it('classifies kept rows of a failed refresh as stale, and a failed source without rows as unavailable', async () => {
    const classify = async (source: Parameters<typeof freshnessSnapshot>[0]) => {
      const runtime = mountRuntime({
        settings: [setting('LMSTUDIO', false, 'DISCOVERED')],
        snapshots: [freshnessSnapshot(source) as never],
      }).wrapper.vm as never as {
        selectProvider: (id: string) => Promise<void>
        hasPartialModelResult: boolean
        hasStaleModelResult: boolean
        hasUnavailableModelSource: boolean
      }
      await runtime.selectProvider('LMSTUDIO')
      return [runtime.hasPartialModelResult, runtime.hasStaleModelResult, runtime.hasUnavailableModelSource]
    }

    expect(await classify({ state: 'STALE_ERROR', modelCount: 1 })).toEqual([false, true, false])
    expect(await classify({ state: 'STALE_ERROR', modelCount: 0 })).toEqual([false, false, true])
    expect(await classify({ state: 'ERROR', modelCount: 0 })).toEqual([false, false, true])
    expect(await classify({ state: 'READY', modelCount: 1 })).toEqual([false, false, false])
  })
})
