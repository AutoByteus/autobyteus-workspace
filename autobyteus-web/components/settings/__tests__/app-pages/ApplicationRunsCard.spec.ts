import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ApplicationRunsCard from '../../ApplicationRunsCard.vue'

const { serverSettingsStoreMock, refreshTreeQuietly } = vi.hoisted(() => ({
  refreshTreeQuietly: vi.fn(),
  serverSettingsStoreMock: {
    settings: [] as { key: string; value: string }[],
    getSettingByKey(key: string) { return serverSettingsStoreMock.settings.find((setting) => setting.key === key) },
    updateServerSetting: vi.fn(),
  },
}))

vi.mock('~/stores/serverSettings', () => ({ useServerSettingsStore: () => serverSettingsStoreMock }))
vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({ refreshTreeQuietly }) }))
vi.mock('~/composables/useLocalization', () => ({ useLocalization: () => ({ t: (key: string) => key }) }))

const toggle = (wrapper: ReturnType<typeof mount>) => wrapper.get('[data-testid="show-application-runs-toggle"]')

/** autobyteus-774 (REQ-007): Basics keeps "Show application runs" alone; there is no Applications switch any more. */
describe('ApplicationRunsCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    serverSettingsStoreMock.settings = []
    serverSettingsStoreMock.updateServerSetting.mockResolvedValue(undefined)
    refreshTreeQuietly.mockResolvedValue(undefined)
  })

  it('has only the Show application runs switch, off by default and always usable', () => {
    const wrapper = mount(ApplicationRunsCard)
    expect(wrapper.findAll('[role="switch"]')).toHaveLength(1)
    expect(toggle(wrapper).attributes('aria-checked')).toBe('false')
    expect(toggle(wrapper).attributes('disabled')).toBeUndefined()
    expect(wrapper.find('[data-testid="applications-feature-toggle"]').exists()).toBe(false)
  })

  it('reads the saved setting', () => {
    serverSettingsStoreMock.settings = [{ key: 'AUTOBYTEUS_SHOW_APPLICATION_RUNS', value: ' TRUE ' }]
    expect(toggle(mount(ApplicationRunsCard)).attributes('aria-checked')).toBe('true')
  })

  it('saves the switch and refreshes the run history', async () => {
    const wrapper = mount(ApplicationRunsCard)
    await toggle(wrapper).trigger('click')
    await flushPromises()
    expect(serverSettingsStoreMock.updateServerSetting).toHaveBeenCalledWith('AUTOBYTEUS_SHOW_APPLICATION_RUNS', 'true')
    expect(refreshTreeQuietly).toHaveBeenCalledOnce()
    expect(toggle(wrapper).attributes('aria-checked')).toBe('true')
  })

  it('turns back and says why when saving fails', async () => {
    serverSettingsStoreMock.updateServerSetting.mockRejectedValue(new Error('The node did not answer.'))
    const wrapper = mount(ApplicationRunsCard)
    await toggle(wrapper).trigger('click')
    await flushPromises()
    expect(toggle(wrapper).attributes('aria-checked')).toBe('false')
    expect(wrapper.get('[data-testid="show-application-runs-error"]').text()).toBe('The node did not answer.')
    expect(refreshTreeQuietly).not.toHaveBeenCalled()
  })
})
