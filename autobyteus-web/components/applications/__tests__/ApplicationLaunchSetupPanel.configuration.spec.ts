import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { parseApplicationConfigurationFields, type ApplicationConfigurationView } from '@autobyteus/application-sdk-contracts'
import ApplicationLaunchSetupPanel from '../ApplicationLaunchSetupPanel.vue'

/**
 * The application's own configuration on the setup page (autobyteus-37), with the real composable and a REST double
 * that answers by route: the section appears (also for an application without execution-resource slots), and the
 * entry gate follows the configuration (required value, unsaved edits, saved and valid).
 */
const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    resolvedLocale: { value: 'en' },
    t: (key: string) => (key.endsWith('saveOrResetBeforeEntry') ? 'Save settings before entry' : key.split('.').at(-1) ?? key),
  }),
}))

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))

const fields = parseApplicationConfigurationFields([
  { key: 'disclosureName', label: 'Your name', kind: 'text', required: true },
  { key: 'tavilyApiKey', label: 'Tavily API key', kind: 'secret' },
])

const configurationView = (name: string | null): ApplicationConfigurationView => ({
  fields: [
    { field: fields[0]!, state: { kind: 'VALUE', source: name ? 'SAVED' : 'NONE', value: name, issue: null } },
    { field: fields[1]!, state: { kind: 'SECRET', secretState: 'NOT_SET' } },
  ],
  readiness: name
    ? { status: 'READY', issues: [] }
    : { status: 'INCOMPLETE', issues: [{ fieldKey: 'disclosureName', code: 'REQUIRED_MISSING', message: 'Your name is required.' }] },
})

const respond = (routes: { configuration: () => unknown }) => {
  fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
    const body = url.endsWith('/execution-resource-configurations')
      ? { applicationId: 'app-1', slots: [], readiness: { status: 'RUNNABLE', issues: [] } }
      : url.endsWith('/available-execution-resources')
        ? []
        : url.endsWith('/configuration') && (init?.method ?? 'GET') in { GET: 1, PUT: 1 }
          ? routes.configuration()
          : null
    return { ok: body !== null, status: body !== null ? 200 : 404, json: async () => body }
  })
}

const lastGate = (wrapper: ReturnType<typeof mount>) => wrapper.emitted('setup-state-change')?.at(-1)?.[0]

describe('ApplicationLaunchSetupPanel with application configuration', () => {
  beforeEach(() => { fetchMock.mockReset() })

  it('shows the settings section for an application without slots and blocks entry with the missing required value', async () => {
    respond({ configuration: () => configurationView(null) })
    const wrapper = mount(ApplicationLaunchSetupPanel, { props: { applicationId: 'app-1' } })
    await flushPromises()

    expect(wrapper.find('[data-testid="application-configuration-section"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('No slots title')
    expect(lastGate(wrapper)).toEqual({ phase: 'ready', isLaunchReady: false, blockingReason: 'Your name is required.' })
  })

  it('blocks entry on unsaved settings and opens it once a valid value is saved', async () => {
    let current = configurationView(null)
    respond({ configuration: () => current })
    const wrapper = mount(ApplicationLaunchSetupPanel, { props: { applicationId: 'app-1' } })
    await flushPromises()

    await wrapper.get('#application-configuration-disclosureName').setValue('Ryan')
    expect(lastGate(wrapper)).toMatchObject({ isLaunchReady: false, blockingReason: 'Save settings before entry' })

    current = configurationView('Ryan')
    await wrapper.get('[data-testid="application-configuration-save"]').trigger('click')
    await flushPromises()

    const put = fetchMock.mock.calls.find(([, init]) => (init as RequestInit | undefined)?.method === 'PUT')
    expect(JSON.parse(String((put?.[1] as RequestInit).body))).toEqual({ changes: [{ key: 'disclosureName', action: 'SET_VALUE', value: 'Ryan' }] })
    expect(lastGate(wrapper)).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })

  it('keeps the empty state and an open gate for an application with neither slots nor fields', async () => {
    respond({ configuration: () => ({ fields: [], readiness: { status: 'READY', issues: [] } }) })
    const wrapper = mount(ApplicationLaunchSetupPanel, { props: { applicationId: 'app-1' } })
    await flushPromises()

    expect(wrapper.find('[data-testid="application-configuration-section"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('No slots title')
    expect(lastGate(wrapper)).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })
})
