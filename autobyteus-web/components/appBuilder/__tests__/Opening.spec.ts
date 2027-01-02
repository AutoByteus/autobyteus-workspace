import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useApplicationOpening } from '~/composables/useApplicationOpening'

const io = vi.hoisted(() => ({
  settings: vi.fn(), enterApplication: vi.fn(), check: vi.fn(), isRunning: vi.fn(), mobile: false,
}))
mockNuxtImport('navigateTo', () => io.settings)
vi.mock('~/composables/useApplicationEntry', () => ({ useApplicationEntry: () => io }))
vi.mock('~/stores/runningApplicationsStore', () => ({ useRunningApplicationsStore: () => io }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({
  bindingRevision: 1, getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:39184/rest' }),
}) }))
vi.mock('~/stores/applicationStore', () => ({ useApplicationStore: () => ({ getCatalogEntryById: () => ({ name: 'Maps' }) }) }))
vi.mock('~/utils/application/applicationLaunchReadiness', () => ({ readApplicationLaunchReadiness: io.check }))
vi.mock('~/utils/remoteAccess/mobileRuntime', () => ({ isMobileRemoteAccessRuntime: () => io.mobile }))

describe('Open from a card, app row or message', () => {
  beforeEach(() => {
    io.mobile = false
    vi.clearAllMocks()
  })
  it('enters a running app without a setup check', async () => {
    io.isRunning.mockReturnValueOnce(true)
    await useApplicationOpening().openApplication('a')
    expect(io.check).not.toHaveBeenCalled()
    expect(io.enterApplication).toHaveBeenCalledWith('a')
  })
  it('enters a ready app; sends a missing or unreadable setup to Settings', async () => {
    const { openApplication } = useApplicationOpening()
    io.check.mockResolvedValueOnce({ isLaunchReady: true }).mockResolvedValueOnce({ isLaunchReady: false })
      .mockRejectedValueOnce(new Error('Offline'))
    for (const id of ['a', 'b', 'c']) await openApplication(id)
    expect(io.enterApplication.mock.calls).toEqual([['a']])
    expect(io.settings.mock.calls).toEqual([['/applications/b'], ['/applications/c']])
  })
  it('uses the phone route without the desktop check', async () => {
    io.mobile = true
    await useApplicationOpening().openApplication('app:%2F')
    expect(io.settings).toHaveBeenCalledWith('/applications/app%3A%252F')
    expect(io.check).not.toHaveBeenCalled()
  })
})
