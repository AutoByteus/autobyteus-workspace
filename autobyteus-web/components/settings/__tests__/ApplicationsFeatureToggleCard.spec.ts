import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ApplicationsFeatureToggleCard from '../ApplicationsFeatureToggleCard.vue'

const {
  applicationsCapabilityStoreMock,
  serverSettingsStoreMock,
  refreshTreeQuietly,
} = vi.hoisted(() => ({
  refreshTreeQuietly: vi.fn(),
  applicationsCapabilityStoreMock: {
    capability: {
      enabled: false,
      scope: 'BOUND_NODE',
      settingKey: 'ENABLE_APPLICATIONS',
      source: 'INITIALIZED_EMPTY_CATALOG',
    },
    status: 'resolved',
    error: null as Error | null,
    get isEnabled() {
      return this.capability?.enabled === true && this.status === 'resolved'
    },
    ensureResolved: vi.fn().mockResolvedValue(null),
    setEnabled: vi.fn().mockImplementation(async (enabled: boolean) => {
      applicationsCapabilityStoreMock.capability = {
        enabled,
        scope: 'BOUND_NODE',
        settingKey: 'ENABLE_APPLICATIONS',
        source: 'SERVER_SETTING',
      }
      applicationsCapabilityStoreMock.status = 'resolved'
      return applicationsCapabilityStoreMock.capability
    }),
  },
  serverSettingsStoreMock: {
    settings: [] as { key: string; value: string }[],
    getSettingByKey(key: string) { return serverSettingsStoreMock.settings.find((setting) => setting.key === key) },
    reloadServerSettings: vi.fn().mockResolvedValue([]),
    updateServerSetting: vi.fn(),
  },
}))

vi.mock('~/stores/applicationsCapabilityStore', () => ({
  useApplicationsCapabilityStore: () => applicationsCapabilityStoreMock,
}))

vi.mock('~/stores/serverSettings', () => ({
  useServerSettingsStore: () => serverSettingsStoreMock,
}))

vi.mock('~/stores/runHistoryStore', () => ({
  useRunHistoryStore: () => ({ refreshTreeQuietly }),
}))

const flushPromises = async () => {
  await Promise.resolve()
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
}

const mountCard = () =>
  mount(ApplicationsFeatureToggleCard, {
    global: {
      mocks: {
        $t: (key: string) => key,
      },
    },
  })

describe('ApplicationsFeatureToggleCard', () => {
  beforeEach(() => {
    applicationsCapabilityStoreMock.capability = {
      enabled: false,
      scope: 'BOUND_NODE',
      settingKey: 'ENABLE_APPLICATIONS',
      source: 'INITIALIZED_EMPTY_CATALOG',
    }
    applicationsCapabilityStoreMock.status = 'resolved'
    applicationsCapabilityStoreMock.error = null
    applicationsCapabilityStoreMock.ensureResolved.mockResolvedValue(null)
    serverSettingsStoreMock.reloadServerSettings.mockResolvedValue([])
    serverSettingsStoreMock.settings = []
    vi.clearAllMocks()
    serverSettingsStoreMock.updateServerSetting.mockResolvedValue(undefined)
    refreshTreeQuietly.mockResolvedValue(undefined)
  })

  it('resolves the capability on mount without reloading raw server settings', async () => {
    mountCard()
    await flushPromises()

    expect(applicationsCapabilityStoreMock.ensureResolved).toHaveBeenCalledOnce()
    expect(serverSettingsStoreMock.reloadServerSettings).not.toHaveBeenCalled()
  })

  it('enables applications and refreshes raw server settings after success', async () => {
    const wrapper = mountCard()
    await flushPromises()

    expect(wrapper.get('[data-testid="applications-feature-toggle"]').attributes('aria-checked')).toBe('false')

    await wrapper.get('[data-testid="applications-feature-toggle"]').trigger('click')
    await flushPromises()

    expect(applicationsCapabilityStoreMock.setEnabled).toHaveBeenCalledWith(true)
    expect(serverSettingsStoreMock.reloadServerSettings).toHaveBeenCalledTimes(1)
    expect(wrapper.get('[data-testid="applications-feature-toggle"]').attributes('aria-checked')).toBe('true')
  })

  it('disables applications and refreshes raw server settings after success', async () => {
    applicationsCapabilityStoreMock.capability = {
      enabled: true,
      scope: 'BOUND_NODE',
      settingKey: 'ENABLE_APPLICATIONS',
      source: 'SERVER_SETTING',
    }

    const wrapper = mountCard()
    await flushPromises()

    expect(wrapper.get('[data-testid="applications-feature-toggle"]').attributes('aria-checked')).toBe('true')

    await wrapper.get('[data-testid="applications-feature-toggle"]').trigger('click')
    await flushPromises()

    expect(applicationsCapabilityStoreMock.setEnabled).toHaveBeenCalledWith(false)
    expect(serverSettingsStoreMock.reloadServerSettings).toHaveBeenCalledTimes(1)
    expect(wrapper.get('[data-testid="applications-feature-toggle"]').attributes('aria-checked')).toBe('false')
  })

  // autobyteus-732 (DEC-013): the runs applications start are listed in the run history only when this is on.
  it('Show application runs is off by default, saves the server setting and refreshes the run history', async () => {
    applicationsCapabilityStoreMock.capability = { enabled: true, scope: 'BOUND_NODE', settingKey: 'ENABLE_APPLICATIONS', source: 'SERVER_SETTING' }
    const wrapper = mountCard()
    await flushPromises()
    const toggle = () => wrapper.get('[data-testid="show-application-runs-toggle"]')
    expect(toggle().attributes('aria-checked')).toBe('false')

    await toggle().trigger('click')
    await flushPromises()

    expect(serverSettingsStoreMock.updateServerSetting).toHaveBeenCalledWith('AUTOBYTEUS_SHOW_APPLICATION_RUNS', 'true')
    expect(refreshTreeQuietly).toHaveBeenCalledTimes(1)
    expect(toggle().attributes('aria-checked')).toBe('true')
  })

  it('Show application runs goes back and says so when the save fails, and is off while Applications are off', async () => {
    applicationsCapabilityStoreMock.capability = { enabled: true, scope: 'BOUND_NODE', settingKey: 'ENABLE_APPLICATIONS', source: 'SERVER_SETTING' }
    serverSettingsStoreMock.updateServerSetting.mockRejectedValueOnce(new Error('Server refused the setting.'))
    const wrapper = mountCard()
    await flushPromises()

    await wrapper.get('[data-testid="show-application-runs-toggle"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="show-application-runs-toggle"]').attributes('aria-checked')).toBe('false')
    expect(wrapper.get('[data-testid="show-application-runs-error"]').text()).toBe('Server refused the setting.')

    applicationsCapabilityStoreMock.capability = { enabled: false, scope: 'BOUND_NODE', settingKey: 'ENABLE_APPLICATIONS', source: 'SERVER_SETTING' }
    const off = mountCard()
    await flushPromises()
    expect(off.get('[data-testid="show-application-runs-toggle"]').attributes('disabled')).toBeDefined()
  })
})
