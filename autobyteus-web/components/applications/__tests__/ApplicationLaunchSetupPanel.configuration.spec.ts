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

/** One optional slot, enough for the panel to list it (its editor is stubbed in the header cases). */
const SLOT_VIEW = {
  slot: { slotKey: 'team', name: 'Team', required: false, allowedExecutionResourceKinds: ['AGENT_TEAM'], defaultExecutionResourceRef: null },
  packageBaseline: null, selectedResourceBaseline: null, savedOverride: null, savedOverrideState: 'ABSENT',
  effectiveConfiguration: null, issues: [], canResetToPackageDefaults: false, updatedAt: null,
}

const respond = (routes: { configuration: () => unknown; slots?: unknown[] }) => {
  fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
    const body = url.endsWith('/execution-resource-configurations')
      ? { applicationId: 'app-1', slots: routes.slots ?? [], readiness: { status: 'RUNNABLE', issues: [] } }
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

  // The template's $t is the test setup's: the key's last word(s), humanized ("headingSettings" → "Heading settings").
  const headerOf = (wrapper: ReturnType<typeof mount>) => [
    wrapper.find('[data-testid="application-launch-setup-title"]').text(),
    wrapper.find('[data-testid="application-launch-setup-heading"]').exists() ? wrapper.get('[data-testid="application-launch-setup-heading"]').text() : null,
    wrapper.find('[data-testid="application-launch-setup-description"]').exists() ? wrapper.get('[data-testid="application-launch-setup-description"]').text() : null,
  ]
  const stubs = { ApplicationExecutionResourceSlotEditor: { template: '<div />' } }

  it('AC-013 shows the settings header for a settings-only application, on the page and in the Configure panel', async () => {
    for (const presentation of ['page', 'panel'] as const) {
      respond({ configuration: () => configurationView('Ryan') })
      const wrapper = mount(ApplicationLaunchSetupPanel, { props: { applicationId: 'app-1', presentation }, global: { stubs } })
      await flushPromises()
      expect(headerOf(wrapper), presentation).toEqual(['Title app setup', 'Heading settings', 'Description settings'])
    }
  })

  it('AC-013 shows the combined header for an application with slots and settings, and today\'s for slots only', async () => {
    respond({ configuration: () => configurationView('Ryan'), slots: [SLOT_VIEW] })
    const both = mount(ApplicationLaunchSetupPanel, { props: { applicationId: 'app-1' }, global: { stubs } })
    await flushPromises()
    expect(headerOf(both)).toEqual(['Title app setup', 'Heading both', 'Description both'])

    respond({ configuration: () => ({ fields: [], readiness: { status: 'READY', issues: [] } }), slots: [SLOT_VIEW] })
    const slotsOnly = mount(ApplicationLaunchSetupPanel, { props: { applicationId: 'app-1' }, global: { stubs } })
    await flushPromises()
    expect(headerOf(slotsOnly)).toEqual(['Title', 'Heading', 'Description'])
  })

  it('AC-013 shows only the "App setup" pill while the setup loads', async () => {
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    respond({ configuration: () => configurationView('Ryan') })
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => { await held; return answer(url, init) })
    const wrapper = mount(ApplicationLaunchSetupPanel, { props: { applicationId: 'app-1' }, global: { stubs } })
    await flushPromises()
    expect(headerOf(wrapper)).toEqual(['Title app setup', null, null])

    release()
    await flushPromises()
    expect(headerOf(wrapper)).toEqual(['Title app setup', 'Heading settings', 'Description settings'])
    expect(wrapper.emitted('setup-kind-change')?.map(([kind]) => kind)).toEqual(['loading', 'settings'])
  })

  it('DEC-009 reports the setup kind it shows, on the page and in the Configure panel, for every kind', async () => {
    const cases = [
      { kind: 'settings', configuration: () => configurationView('Ryan'), slots: [] },
      { kind: 'both', configuration: () => configurationView('Ryan'), slots: [SLOT_VIEW] },
      { kind: 'slots', configuration: () => ({ fields: [], readiness: { status: 'READY', issues: [] } }), slots: [SLOT_VIEW] },
    ] as const
    for (const presentation of ['page', 'panel'] as const) {
      for (const { kind, configuration, slots } of cases) {
        respond({ configuration, slots: [...slots] })
        const wrapper = mount(ApplicationLaunchSetupPanel, { props: { applicationId: 'app-1', presentation }, global: { stubs } })
        await flushPromises()
        expect(wrapper.emitted('setup-kind-change')?.at(-1), `${presentation} ${kind}`).toEqual([kind])
      }
    }
  })
})
