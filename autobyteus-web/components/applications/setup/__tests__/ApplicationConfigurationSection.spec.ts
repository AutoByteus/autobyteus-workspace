import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { parseApplicationConfigurationFields, type ApplicationConfigurationView } from '@autobyteus/application-sdk-contracts'
import ApplicationConfigurationSection from '../ApplicationConfigurationSection.vue'
import { useApplicationConfiguration } from '~/composables/useApplicationConfiguration'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

// Same wording as tests/setup/localization.ts, which supplies the template's $t: the key's last word(s), humanized.
vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    t: (key: string) => {
      const text = (key.split('.').at(-1) ?? key).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
      return text.charAt(0).toUpperCase() + text.slice(1)
    },
  }),
}))

const SECRET = 'dummy-typed-secret-0001'

const fields = parseApplicationConfigurationFields([
  { key: 'disclosureName', label: 'Your name', description: 'Shown in drafts.', kind: 'text', required: true, maxLength: 80 },
  { key: 'draftTone', label: 'Draft tone', kind: 'choice', default: 'friendly', options: [{ value: 'friendly', label: 'Friendly' }, { value: 'direct', label: 'Direct' }] },
  { key: 'platforms', label: 'Platforms', kind: 'multiChoice', default: ['reddit'], options: [{ value: 'reddit', label: 'Reddit' }, { value: 'x', label: 'X' }] },
  { key: 'maxLeads', label: 'Maximum leads', kind: 'number', integer: true, min: 1, max: 50, default: 10 },
  { key: 'verbose', label: 'Verbose', kind: 'boolean' },
  { key: 'tavilyApiKey', label: 'Tavily API key', kind: 'secret' },
])

const view = (secretState: 'SET' | 'NOT_SET' | 'UNAVAILABLE', name: string | null = null): ApplicationConfigurationView => ({
  fields: fields.map((field) => ({
    field,
    state: field.kind === 'secret'
      ? { kind: 'SECRET' as const, secretState }
      : field.key === 'disclosureName'
        ? { kind: 'VALUE' as const, source: name ? 'SAVED' as const : 'NONE' as const, value: name, issue: null }
        : { kind: 'VALUE' as const, source: field.default !== undefined ? 'DEFAULT' as const : 'NONE' as const, value: field.default ?? null, issue: null },
  })),
  readiness: name
    ? { status: 'READY', issues: [] }
    : { status: 'INCOMPLETE', issues: [{ fieldKey: 'disclosureName', code: 'REQUIRED_MISSING', message: 'Your name is required.' }] },
})

const okJson = (body: unknown) => ({ ok: true, status: 200, json: async () => body })

const mountSection = async (initial: ApplicationConfigurationView) => {
  fetchMock.mockResolvedValueOnce(okJson(initial))
  const configuration = useApplicationConfiguration({ applicationId: ref('app-1'), restBaseUrl: ref('http://127.0.0.1:1/rest') })
  await configuration.load()
  const wrapper = mount(ApplicationConfigurationSection, { props: { configuration } })
  return { wrapper, configuration }
}

describe('ApplicationConfigurationSection', () => {
  beforeEach(() => { fetchMock.mockReset() })

  it('renders nothing for an application without fields', async () => {
    const { wrapper } = await mountSection({ fields: [], readiness: { status: 'READY', issues: [] } })
    expect(wrapper.find('[data-testid="application-configuration-section"]').exists()).toBe(false)
  })

  it('renders every field in declared order with its label, help, required marker, default and the missing-value reason', async () => {
    const { wrapper } = await mountSection(view('NOT_SET'))

    const rendered = wrapper.findAll('[data-testid^="application-configuration-field-"]').map((node) => node.attributes('data-testid'))
    expect(rendered).toEqual(fields.map((field) => `application-configuration-field-${field.key}`))
    const name = wrapper.get('[data-testid="application-configuration-field-disclosureName"]')
    expect(name.text()).toContain('Your name')
    expect(name.text()).toContain('Shown in drafts.')
    expect(name.text()).toContain('Required field')
    expect(wrapper.get('[data-testid="application-configuration-issue-disclosureName"]').text()).toBe('Your name is required.')
    expect((wrapper.get('#application-configuration-draftTone').element as HTMLSelectElement).value).toBe('friendly')
    expect((wrapper.get('#application-configuration-maxLeads').element as HTMLInputElement).value).toBe('10')
    expect((wrapper.get('[data-testid="application-configuration-field-platforms"] input[type="checkbox"]').element as HTMLInputElement).checked).toBe(true)
  })

  // autobyteus-732 (DEC-012): Save and Cancel appear only with unsaved changes.
  it('shows Save only with a change, enables it only for a valid edit, and Cancel restores the saved view', async () => {
    const { wrapper } = await mountSection(view('NOT_SET'))
    expect(wrapper.find('[data-testid="application-configuration-save"]').exists()).toBe(false)

    await wrapper.get('#application-configuration-maxLeads').setValue('500')
    expect(wrapper.get('[data-testid="application-configuration-issue-maxLeads"]').text()).toContain('at most 50')
    expect(wrapper.get('[data-testid="application-configuration-save"]').attributes('disabled')).toBeDefined()

    await wrapper.get('#application-configuration-maxLeads').setValue('20')
    expect(wrapper.find('[data-testid="application-configuration-issue-maxLeads"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="application-configuration-save"]').attributes('disabled')).toBeUndefined()

    await wrapper.get('[data-testid="application-configuration-reset"]').trigger('click')
    expect((wrapper.get('#application-configuration-maxLeads').element as HTMLInputElement).value).toBe('10')
    expect(wrapper.find('[data-testid="application-configuration-save"]').exists()).toBe(false)
  })

  // autobyteus-55 REQ-023 (AC-031): the row stays at the bottom of the view only while something is unsaved or saving.
  it('pins its Save and Cancel row to the bottom of the view only while a change is unsaved', async () => {
    const { wrapper } = await mountSection(view('NOT_SET', 'Ryan'))
    expect(wrapper.find('[data-testid="application-configuration-actions"]').exists()).toBe(false)

    await wrapper.get('#application-configuration-maxLeads').setValue('20')
    expect(wrapper.get('[data-testid="application-configuration-actions"]').classes()).toEqual(expect.arrayContaining(['sticky', 'bottom-0', 'bg-white', 'border-t']))
    // in the Configure panel the row reaches the edge of the view, past the panel's own bottom padding
    await wrapper.setProps({ presentation: 'panel' })
    expect(wrapper.get('[data-testid="application-configuration-actions"]').classes()).toContain('-bottom-5')
    await wrapper.setProps({ presentation: 'page' })

    fetchMock.mockResolvedValueOnce(okJson(view('NOT_SET', 'Ryan')))
    await wrapper.get('[data-testid="application-configuration-save"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="application-configuration-actions"]').text()).toContain('Saved')
    expect(wrapper.get('[data-testid="application-configuration-actions"]').classes()).not.toContain('sticky')
  })

  // Founder (round 3): a secret is a password field saved with the other settings; its placeholder says Saved / Not set.
  it('saves a typed secret with Save, then removes it, without ever rendering a value', async () => {
    const { wrapper, configuration } = await mountSection(view('NOT_SET', 'Ryan'))
    const input = () => wrapper.get('[data-testid="application-configuration-secret-input-tavilyApiKey"]')
    expect(input().attributes('placeholder')).toBe('Secret not set')
    expect((input().element as HTMLInputElement).value).toBe('')
    expect(wrapper.find('[data-testid="application-configuration-secret-remove-tavilyApiKey"]').exists()).toBe(false)

    await input().setValue(SECRET)
    fetchMock.mockResolvedValueOnce(okJson(view('SET', 'Ryan')))
    await wrapper.get('[data-testid="application-configuration-save"]').trigger('click')
    await flushPromises()
    const putInit = fetchMock.mock.calls[1]?.[1] as RequestInit
    expect(JSON.parse(String(putInit.body))).toEqual({ changes: [{ key: 'tavilyApiKey', action: 'SET_SECRET', secret: SECRET }] })
    expect(input().attributes('placeholder')).toBe('Secret set')
    expect((input().element as HTMLInputElement).value).toBe('')
    expect(wrapper.html()).not.toContain(SECRET)
    expect(JSON.stringify(configuration.drafts)).not.toContain(SECRET)

    await wrapper.get('[data-testid="application-configuration-secret-remove-tavilyApiKey"]').trigger('click')
    expect(wrapper.text()).toContain('Secret will be removed')
    fetchMock.mockResolvedValueOnce(okJson(view('NOT_SET', 'Ryan')))
    await wrapper.get('[data-testid="application-configuration-save"]').trigger('click')
    await flushPromises()
    expect(JSON.parse(String((fetchMock.mock.calls[2]?.[1] as RequestInit).body))).toEqual({ changes: [{ key: 'tavilyApiKey', action: 'CLEAR' }] })
    expect(input().attributes('placeholder')).toBe('Secret not set')
  })

  it('shows the vault as unavailable and takes no secret', async () => {
    const { wrapper } = await mountSection(view('UNAVAILABLE', 'Ryan'))
    expect(wrapper.get('[data-testid="application-configuration-secret-input-tavilyApiKey"]').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Secret unavailable')
  })

  it('shows the server message when a save is refused and keeps the typed value only in its input', async () => {
    const { wrapper } = await mountSection(view('NOT_SET', 'Ryan'))
    await wrapper.get('[data-testid="application-configuration-secret-input-tavilyApiKey"]').setValue(SECRET)
    fetchMock.mockResolvedValueOnce({ ok: false, status: 409, json: async () => ({ detail: 'The secret vault is read-only; the secret was not saved.' }) })

    await wrapper.get('[data-testid="application-configuration-save"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="application-configuration-save-error"]').text()).toBe('The secret vault is read-only; the secret was not saved.')
    // The user's own typed value stays in the password input so the save can be retried; nowhere else.
    expect(wrapper.text()).not.toContain(SECRET)
    expect((wrapper.get('input[type="password"]').element as HTMLInputElement).value).toBe(SECRET)
  })
})
