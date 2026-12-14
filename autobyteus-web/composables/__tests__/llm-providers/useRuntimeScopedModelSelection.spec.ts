import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => ({
  fetchProvidersWithModels: vi.fn(),
  refreshCatalog: vi.fn(),
  refreshModelList: vi.fn(),
  ensureMissingDynamicProviders: vi.fn(),
  providersWithModelsForSelection: vi.fn(),
  providerSnapshots: vi.fn(),
  catalogSnapshot: vi.fn(),
}))
const runtimeAvailabilityStore = vi.hoisted(() => ({
  availabilities: [{ runtimeKind: 'autobyteus', enabled: true, reason: null }],
  fetchRuntimeAvailability: vi.fn().mockResolvedValue(null), isRuntimePending: () => false, fetchRuntimeAvailabilities: vi.fn(),
  isRuntimeEnabled: vi.fn(() => true),
  availabilityByKind: vi.fn(() => ({ runtimeKind: 'autobyteus', enabled: true, reason: null })),
  runtimeReason: vi.fn(() => null),
}))
vi.mock('~/stores/llmProviderConfig', () => ({
  useLLMProviderConfigStore: () => store,
}))
vi.mock('~/stores/runtimeAvailabilityStore', () => ({
  useRuntimeAvailabilityStore: () => runtimeAvailabilityStore,
}))

import { useRuntimeScopedModelSelection } from '../../useRuntimeScopedModelSelection'

const deferred = () => {
  let resolve!: () => void
  let reject!: (error: Error) => void
  const promise = new Promise<void>((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  return { promise, reject, resolve }
}
const rows = (modelIdentifiers: string[]) => [{
  provider: {
    id: 'OPENAI', name: 'OpenAI', providerType: 'OPENAI',
    isCustom: false, baseUrl: null, catalogMode: 'STATIC',
  },
  models: modelIdentifiers.map(modelIdentifier => ({
    modelIdentifier,
    name: modelIdentifier,
    value: modelIdentifier,
    canonicalName: modelIdentifier,
    providerId: 'OPENAI', providerName: 'OpenAI', providerType: 'OPENAI', runtime: 'api',
  })),
}]
const snapshots = (state: 'IDLE' | 'READY' | 'ERROR' | 'STALE_ERROR') => [{
  runtimeKind: 'autobyteus',
  ownerProvider: rows([])[0]!.provider,
  sources: [{
    state,
    modelCount: state === 'ERROR' ? 0 : 1,
    successfulUnitCount: state === 'ERROR' ? 0 : 1,
    failedUnitCount: state === 'ERROR' || state === 'STALE_ERROR' ? 1 : 0,
    safeMessage: state === 'ERROR' || state === 'STALE_ERROR' ? 'Discovery unavailable.' : null,
  }],
  llmModels: [], audioModels: [], imageModels: [], videoModels: [],
}]
const flush = async () => {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

const catalogPublication = ref<Record<string, unknown>>({ runtimeKind: 'autobyteus', state: 'ready', errorMessage: null, currentRequestId: 1 })
describe('useRuntimeScopedModelSelection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    catalogPublication.value = { runtimeKind: 'autobyteus', state: 'ready', errorMessage: null, currentRequestId: 1 }
    store.catalogSnapshot.mockImplementation((runtimeKind: string) => ({ ...catalogPublication.value, runtimeKind }))
    runtimeAvailabilityStore.fetchRuntimeAvailabilities.mockResolvedValue(undefined)
    store.fetchProvidersWithModels.mockResolvedValue(undefined)
    store.refreshCatalog.mockResolvedValue(undefined)
    store.ensureMissingDynamicProviders.mockResolvedValue(undefined)
    store.providersWithModelsForSelection.mockReturnValue([])
    store.providerSnapshots.mockReturnValue([])
  })

  it('limits both runtime and model choices to allowed pairs without falling back when blank', async () => {
    const runtimeKind = ref('')
    const allowed = ref([{ runtimeKind: 'codex_app_server', llmModelIdentifier: 'remaining' }])
    store.providersWithModelsForSelection.mockReturnValue(rows(['failed', 'remaining']))
    const selection = useRuntimeScopedModelSelection({ runtimeKind, allowed, allowBlankRuntime: true, useDefaultRuntimeFallback: false })
    expect(selection.runtimeOptions.value).toEqual([])
    expect(selection.effectiveRuntimeKind.value).toBeNull()
    runtimeKind.value = 'codex_app_server'
    await flush()
    expect(selection.runtimeOptions.value.map(row => row.value)).toEqual(['codex_app_server'])
    expect(selection.hasModelIdentifier('failed')).toBe(false)
    expect(selection.hasModelIdentifier('remaining')).toBe(true)
    runtimeKind.value = 'autobyteus'
    await flush()
    expect(selection.hasModelIdentifier('remaining')).toBe(false)
  })

  it('publishes current rows immediately, then re-reads rows and source status after settlement', async () => {
    const dynamic = deferred()
    store.ensureMissingDynamicProviders.mockReturnValue(dynamic.promise)
    store.providersWithModelsForSelection
      .mockReturnValueOnce(rows(['gpt-4.1']))
      .mockReturnValue(rows(['gpt-4.1', 'gateway-model']))
    store.providerSnapshots
      .mockReturnValueOnce(snapshots('READY'))
      .mockReturnValue(snapshots('STALE_ERROR'))

    const selection = useRuntimeScopedModelSelection({ runtimeKind: ref('autobyteus') })
    await flush()

    expect(selection.isLoadingModels.value).toBe(false)
    expect(selection.modelIdentifiers.value).toEqual(['gpt-4.1'])
    expect(selection.providerSourceStatuses.value[0]?.sources[0]?.state).toBe('READY')
    expect(store.ensureMissingDynamicProviders).toHaveBeenCalledWith('autobyteus')

    catalogPublication.value = { ...catalogPublication.value, currentRequestId: 2 }
    dynamic.resolve()
    await flush()
    expect(selection.modelIdentifiers.value).toEqual(['gpt-4.1', 'gateway-model'])
    expect(selection.providerSourceStatuses.value[0]?.sources[0]).toMatchObject({
      state: 'STALE_ERROR',
      safeMessage: 'Discovery unavailable.',
    })
  })

  it('asks the store to re-read the selected runtime when its picker opens, and for "Refresh models" (REQ-010, REQ-011)', async () => {
    const selection = useRuntimeScopedModelSelection({ runtimeKind: ref('claude_agent_sdk') })
    await flush()

    selection.refreshModelsOnOpen()
    expect(store.refreshCatalog).toHaveBeenCalledExactlyOnceWith('claude_agent_sdk')
    expect(store.refreshModelList).not.toHaveBeenCalled()

    selection.refreshModels()
    expect(store.refreshModelList).toHaveBeenCalledExactlyOnceWith('claude_agent_sdk')
  })

  it('does not re-read anything when no runtime is chosen', async () => {
    const selection = useRuntimeScopedModelSelection({
      runtimeKind: ref(''), allowBlankRuntime: true, useDefaultRuntimeFallback: false,
    })
    await flush()

    selection.refreshModelsOnOpen()
    selection.refreshModels()

    expect(store.refreshCatalog).not.toHaveBeenCalled()
    expect(store.refreshModelList).not.toHaveBeenCalled()
  })

  it('reports the runtime catalog\'s refresh state without hiding the loaded rows (QR-001)', async () => {
    store.providersWithModelsForSelection.mockReturnValue(rows(['gpt-4.1']))
    const selection = useRuntimeScopedModelSelection({ runtimeKind: ref('autobyteus') })
    await flush()
    expect(selection.modelListRefreshing.value).toBe(false)
    expect(selection.modelListRefreshFailed.value).toBe(false)

    catalogPublication.value = { ...catalogPublication.value, refreshing: true }
    expect(selection.modelListRefreshing.value).toBe(true)
    expect(selection.isLoadingModels.value).toBe(false)
    expect(selection.modelIdentifiers.value).toEqual(['gpt-4.1'])

    catalogPublication.value = { ...catalogPublication.value, refreshing: false, refreshError: 'MODEL_CATALOG_REQUEST_FAILED' }
    expect(selection.modelListRefreshFailed.value).toBe(true)
    expect(selection.modelLoadError.value).toBeNull()
    expect(selection.modelIdentifiers.value).toEqual(['gpt-4.1'])
  })

  it('uses inherited runtime when the sparse stored runtime is absent', async () => {
    useRuntimeScopedModelSelection({
      runtimeKind: ref(null),
      inheritedRuntimeKind: ref('claude_agent_sdk'),
      useDefaultRuntimeFallback: false,
    })
    await flush()

    expect(store.fetchProvidersWithModels).toHaveBeenCalledExactlyOnceWith('claude_agent_sdk')
    expect(store.ensureMissingDynamicProviders).toHaveBeenCalledExactlyOnceWith('claude_agent_sdk')
  })

  it('does not query catalogs when stored and inherited runtime are blank and fallback is disabled', async () => {
    const selection = useRuntimeScopedModelSelection({
      runtimeKind: ref(''),
      inheritedRuntimeKind: ref(null),
      allowBlankRuntime: true,
      useDefaultRuntimeFallback: false,
    })
    await flush()

    expect(selection.effectiveRuntimeKind.value).toBeNull()
    expect(selection.modelIdentifiers.value).toEqual([])
    expect(selection.providerSourceStatuses.value).toEqual([])
    expect(store.fetchProvidersWithModels).not.toHaveBeenCalled()
    expect(store.ensureMissingDynamicProviders).not.toHaveBeenCalled()
  })

  it('logs only an unexpected aggregate rejection and still re-reads retained rows/status', async () => {
    const dynamic = deferred()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    store.ensureMissingDynamicProviders.mockReturnValue(dynamic.promise)
    store.providersWithModelsForSelection.mockReturnValue(rows(['retained-static']))
    store.providerSnapshots
      .mockReturnValueOnce(snapshots('READY'))
      .mockReturnValue(snapshots('ERROR'))

    const selection = useRuntimeScopedModelSelection({ runtimeKind: ref('autobyteus') })
    await flush()
    expect(selection.providerSourceStatuses.value[0]?.sources[0]?.state).toBe('READY')
    catalogPublication.value = { ...catalogPublication.value, currentRequestId: 2 }
    dynamic.reject(new Error('unexpected aggregate failure'))
    await flush()

    expect(consoleError).toHaveBeenCalledWith(
      "Failed to discover dynamic models for 'autobyteus'.",
      expect.objectContaining({ message: 'unexpected aggregate failure' }),
    )
    expect(selection.modelIdentifiers.value).toEqual(['retained-static'])
    expect(selection.providerSourceStatuses.value[0]?.sources[0]?.state).toBe('ERROR')
  })
})
