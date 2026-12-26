import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { ExtensionItem, ExtensionList } from '~/types/extensions'

const { queryMock, mutateMock, toastMock, refreshAvailabilityMock, actionMock, windowNode } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  mutateMock: vi.fn(),
  toastMock: vi.fn(),
  refreshAvailabilityMock: vi.fn(),
  actionMock: vi.fn(),
  windowNode: { isEmbeddedWindow: true, bindingRevision: 1, nodeBaseUrl: 'http://127.0.0.1:29695' },
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: queryMock, mutate: mutateMock }) }))
vi.mock('~/composables/useToasts', () => ({ useToasts: () => ({ addToast: toastMock }) }))
vi.mock('~/stores/voiceInputStore', () => ({ useVoiceInputStore: () => ({ refreshAvailability: refreshAvailabilityMock }) }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/services/extensions/extensionActionClient', () => ({ callExtensionAction: actionMock }))

import { EXTENSIONS_POLL_INTERVAL_MS, useExtensionsStore } from '../../extensionsStore'

const item = (overrides: Partial<ExtensionItem> = {}): ExtensionItem => ({
  id: 'voice-input', name: 'Voice Input', description: 'Dictate.', translations: null, platforms: ['darwin-arm64'], agentTools: [], agentSkills: [], requiredDesktops: [], provides: null, networkKind: null,
  state: 'notInstalled', catalogVersion: '1.0.0', notAvailableReason: null, progress: null, installedVersion: null,
  enabled: null, ready: null, message: null, messageTranslations: null, turnOffWarning: null, ownerRun: false, needsSetup: false, removeWarning: null, starting: false, update: null, failureMessage: null, updateFailure: null, ...overrides,
})
const list = (items: ExtensionItem[], catalog: ExtensionList['catalog'] = 'verified') => ({ data: { extensions: { catalog, platform: 'darwin-arm64', userDesktop: null, extensions: items } } })
const installed = (overrides: Partial<ExtensionItem> = {}) => item({ state: 'installed', installedVersion: '1.0.0', enabled: true, ready: true, message: 'Ready.', update: 'none', ...overrides })

describe('extensionsStore (Settings → Extensions of this window\'s node)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
    for (const mock of [queryMock, mutateMock, toastMock, refreshAvailabilityMock, actionMock]) mock.mockReset()
    Object.assign(windowNode, { isEmbeddedWindow: true, bindingRevision: 1 })
  })
  afterEach(() => {
    useExtensionsStore().close()
    vi.useRealTimers()
  })

  it('opens with a catalog fetch, then reads every second only while something installs, updates or starts (DS-009)', async () => {
    queryMock.mockResolvedValueOnce(list([item({ state: 'installing', progress: { message: 'Downloading Voice Input 1.0.0', percent: null } })]))
    const store = useExtensionsStore()
    await store.open()
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { refreshCatalog: true } }))
    expect(store.isBusy).toBe(true)

    queryMock.mockResolvedValueOnce(list([installed({ starting: true })]))
    await vi.advanceTimersByTimeAsync(EXTENSIONS_POLL_INTERVAL_MS)
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { refreshCatalog: false } }))
    queryMock.mockResolvedValueOnce(list([installed()]))
    await vi.advanceTimersByTimeAsync(EXTENSIONS_POLL_INTERVAL_MS)
    expect(queryMock).toHaveBeenCalledTimes(3)
    queryMock.mockResolvedValueOnce(list([installed({ ready: false, message: 'Choose a transcription provider.' })]))
    await vi.advanceTimersByTimeAsync(3999)
    expect(queryMock).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(1)
    expect(queryMock).toHaveBeenCalledTimes(4)
    expect(store.itemOf('voice-input')?.ready).toBe(false)
    store.close()
    await vi.advanceTimersByTimeAsync(4000)
    expect(queryMock).toHaveBeenCalledTimes(4)
  })

  it('autobyteus-951: a read after the window changed its node starts over before it asks, also without the page', async () => {
    queryMock.mockResolvedValueOnce(list([installed()]))
    const store = useExtensionsStore()
    await store.refresh()
    store.openPages['voice-input'] = true

    queryMock.mockResolvedValueOnce(list([installed()]))
    await store.refresh()
    expect(store.openPages).toEqual({ 'voice-input': true })

    windowNode.bindingRevision = 2
    let whileReading: unknown
    queryMock.mockImplementationOnce(async () => {
      whileReading = { list: store.list, openPages: { ...store.openPages } }
      return list([item()])
    })
    await store.refresh()
    expect(whileReading).toEqual({ list: null, openPages: {} })
    expect(store.itemOf('voice-input')?.state).toBe('notInstalled')
  })

  it('readList reads once for a page that only names extensions: no catalog fetch, no polling, another node starts empty', async () => {
    const store = useExtensionsStore()
    queryMock.mockResolvedValueOnce(list([installed()]))
    await store.readList()
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({ variables: { refreshCatalog: false } }))
    await vi.advanceTimersByTimeAsync(10_000)
    expect(queryMock).toHaveBeenCalledTimes(1)

    windowNode.bindingRevision = 2
    queryMock.mockRejectedValueOnce(new Error('offline'))
    await store.readList()
    expect(store.items).toEqual([])
  })

  it('allows Install and Update only with a verified catalog (V13)', async () => {
    const store = useExtensionsStore()
    queryMock.mockResolvedValueOnce(list([item()], 'unreachable'))
    await store.open()
    expect(store.canInstall).toBe(false)
    queryMock.mockResolvedValueOnce(list([item()], 'verified'))
    await store.refresh(true)
    expect(store.canInstall).toBe(true)
  })

  it('shows the owner note when the node refuses this credential (REQ-005)', async () => {
    queryMock.mockRejectedValueOnce(Object.assign(new Error('This credential does not open this action.'), {
      graphQLErrors: [{ extensions: { code: 'NODE_ROUTE_NOT_PERMITTED' } }],
    }))
    const store = useExtensionsStore()
    await store.open()
    expect(store.notOwner).toBe(true)
    expect(store.error).toBeNull()
  })

  it('installs on this window\'s node, says "Installed and on" while it starts, and tells this computer\'s voice store', async () => {
    queryMock.mockResolvedValueOnce(list([item()]))
    const store = useExtensionsStore()
    await store.open()
    mutateMock.mockResolvedValueOnce({ data: { installExtension: item({ state: 'installing', progress: { message: 'Downloading', percent: null } }) } })
    queryMock.mockResolvedValueOnce(list([installed({ starting: true })]))
    await store.install('voice-input')
    expect(mutateMock).toHaveBeenCalledWith(expect.objectContaining({ variables: { id: 'voice-input' } }))
    expect(store.justInstalled['voice-input']).toBe(true)
    expect(refreshAvailabilityMock).toHaveBeenCalled()
    queryMock.mockResolvedValueOnce(list([installed()]))
    await vi.advanceTimersByTimeAsync(EXTENSIONS_POLL_INTERVAL_MS)
    expect(store.justInstalled['voice-input']).toBeUndefined()
  })

  it('autobyteus-945: a network its owner still has to set up opens its settings once installed here', async () => {
    const vpn = (over: Partial<ExtensionItem>) => installed({ id: 'private-network-autobyteus', provides: 'private-network', ownerRun: true, ready: false, needsSetup: true, ...over })
    queryMock.mockResolvedValueOnce(list([item({ id: 'private-network-autobyteus' })]))
    const store = useExtensionsStore()
    await store.open()
    mutateMock.mockResolvedValueOnce({ data: { installExtension: item({ id: 'private-network-autobyteus', state: 'installing' }) } })
    queryMock.mockResolvedValueOnce(list([vpn({ starting: true })]))
    await store.install('private-network-autobyteus')
    expect(store.openPages['private-network-autobyteus']).toBeUndefined()
    queryMock.mockResolvedValueOnce(list([vpn({})]))
    await vi.advanceTimersByTimeAsync(EXTENSIONS_POLL_INTERVAL_MS)
    expect(store.openPages['private-network-autobyteus']).toBe(true)
  })

  it('tells this computer\'s voice store again when a followed install ends installed and ready (AR-001)', async () => {
    queryMock.mockResolvedValueOnce(list([item({ state: 'installing', progress: { message: 'Preparing', percent: null } })]))
    const store = useExtensionsStore()
    await store.open()
    refreshAvailabilityMock.mockClear()
    queryMock.mockResolvedValueOnce(list([installed({ ready: false, starting: true })]))
    await vi.advanceTimersByTimeAsync(EXTENSIONS_POLL_INTERVAL_MS)
    expect(refreshAvailabilityMock).toHaveBeenCalledTimes(1)
    queryMock.mockResolvedValueOnce(list([installed({ ready: false, starting: true })]))
    await vi.advanceTimersByTimeAsync(EXTENSIONS_POLL_INTERVAL_MS)
    expect(refreshAvailabilityMock).toHaveBeenCalledTimes(1)
    queryMock.mockResolvedValueOnce(list([installed()]))
    await vi.advanceTimersByTimeAsync(EXTENSIONS_POLL_INTERVAL_MS)
    expect(refreshAvailabilityMock).toHaveBeenCalledTimes(2)
  })

  it('does not tell the voice store about another node\'s window, and shows a refusal as a toast', async () => {
    Object.assign(windowNode, { isEmbeddedWindow: false })
    queryMock.mockResolvedValue(list([installed()]))
    const store = useExtensionsStore()
    await store.open()
    mutateMock.mockRejectedValueOnce(new Error('voice-input is being installed, updated or removed.'))
    await store.setEnabled('voice-input', false)
    expect(toastMock).toHaveBeenCalledWith('voice-input is being installed, updated or removed.', 'error')
    expect(refreshAvailabilityMock).not.toHaveBeenCalled()
    expect(store.pending).toEqual({})
  })

  it('answers whether the node removed an extension (autobyteus-808: the Computer Engine\'s Remove forgets on it)', async () => {
    queryMock.mockResolvedValue(list([installed()]))
    const store = useExtensionsStore()
    await store.open()
    mutateMock.mockRejectedValueOnce(new Error('The extension could not be stopped.'))
    expect(await store.remove('voice-input')).toBe(false)
    mutateMock.mockResolvedValueOnce({ data: { removeExtension: item() } })
    expect(await store.remove('voice-input')).toBe(true)
  })

  it('reads the log and calls a page action on this window\'s node', async () => {
    queryMock.mockResolvedValueOnce({ data: { extensionLog: ['2026-11-26T10:00:00.000Z install: done'] } })
    const store = useExtensionsStore()
    await store.showLog('voice-input')
    expect(store.logLines).toEqual(['2026-11-26T10:00:00.000Z install: done'])
    actionMock.mockResolvedValueOnce({ language: 'en' })
    await expect(store.callAction('voice-input', 'setLanguage', { language: 'en' })).resolves.toEqual({ language: 'en' })
    expect(actionMock).toHaveBeenCalledWith('http://127.0.0.1:29695', 'voice-input', 'setLanguage', { json: { language: 'en' } })
  })

  it('autobyteus-737 REQ-014: the network providers are the installed extensions with the role; the one shown is the one on, else the installed one', () => {
    const store = useExtensionsStore()
    const network = (overrides: Partial<ExtensionItem>) => item({ provides: 'private-network', ...overrides })
    const set = (items: ExtensionItem[]) => { store.list = { catalog: 'verified', platform: 'darwin-arm64', userDesktop: null, extensions: items } }
    set([installed()])
    expect(store.networkProviders).toEqual([])
    expect(store.networkExtension).toBeNull()
    // Offered but not installed: not a provider of this node (installing is on the Extensions page).
    set([installed(), network({ id: 'tailscale', name: 'Tailscale' })])
    expect(store.networkProviders).toEqual([])
    expect(store.networkExtension).toBeNull()
    set([network({ id: 'tailscale' }), network({ id: 'wireguard' })])
    expect(store.networkExtension).toBeNull()
    set([network({ id: 'tailscale' }), installed({ id: 'wireguard', provides: 'private-network', enabled: false })])
    expect(store.networkExtension?.id).toBe('wireguard')
    set([installed({ id: 'tailscale', provides: 'private-network', enabled: false }), installed({ id: 'wireguard', provides: 'private-network' })])
    expect(store.networkExtension?.id).toBe('wireguard')
    expect(store.networkProviders.map((entry) => entry.id)).toEqual(['tailscale', 'wireguard'])
  })

  it('autobyteus-737 REQ-016: a paired peer\'s provider by its id, and whether it is on; unknown until the list is read', () => {
    const store = useExtensionsStore()
    expect(store.peerNetworkProvider('tailscale')).toEqual({ item: null, on: null })
    store.list = { catalog: 'verified', platform: 'darwin-arm64', userDesktop: null, extensions: [installed({ id: 'tailscale', provides: 'private-network', enabled: false })] }
    expect(store.peerNetworkProvider('tailscale')).toMatchObject({ item: { id: 'tailscale' }, on: false })
    expect(store.peerNetworkProvider('removed')).toEqual({ item: null, on: false })
    store.list = { catalog: 'verified', platform: 'darwin-arm64', userDesktop: null, extensions: [installed({ id: 'tailscale', provides: 'private-network' })] }
    expect(store.peerNetworkProvider('tailscale').on).toBe(true)
  })
})
