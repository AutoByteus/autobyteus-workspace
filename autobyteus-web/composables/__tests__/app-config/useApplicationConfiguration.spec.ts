import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { parseApplicationConfigurationFields, type ApplicationConfigurationView } from '@autobyteus/application-sdk-contracts'
import {
  buildConfigurationChanges,
  buildConfigurationDraft,
  findConfigurationDraftIssues,
  useApplicationConfiguration,
} from '../../useApplicationConfiguration'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({ t: (key: string) => key }),
}))

const fields = parseApplicationConfigurationFields([
  { key: 'disclosureName', label: 'Your name', kind: 'text', required: true, maxLength: 80 },
  { key: 'draftTone', label: 'Draft tone', kind: 'choice', default: 'friendly', options: [{ value: 'friendly', label: 'Friendly' }, { value: 'direct', label: 'Direct' }] },
  { key: 'platforms', label: 'Platforms', kind: 'multiChoice', default: ['reddit'], options: [{ value: 'reddit', label: 'Reddit' }, { value: 'x', label: 'X' }] },
  { key: 'maxLeads', label: 'Maximum leads', kind: 'number', integer: true, min: 1, max: 50, default: 10 },
  { key: 'verbose', label: 'Verbose', kind: 'boolean' },
  { key: 'tavilyApiKey', label: 'Tavily API key', kind: 'secret' },
])

const viewOf = (overrides: Partial<Record<string, unknown>> = {}, secretState = 'NOT_SET'): ApplicationConfigurationView => ({
  fields: fields.map((field) => ({
    field,
    state: field.kind === 'secret'
      ? { kind: 'SECRET' as const, secretState: secretState as 'SET' }
      : field.key in overrides
        ? { kind: 'VALUE' as const, source: 'SAVED' as const, value: overrides[field.key] as never, issue: null }
        : field.default !== undefined
          ? { kind: 'VALUE' as const, source: 'DEFAULT' as const, value: field.default, issue: null }
          : { kind: 'VALUE' as const, source: 'NONE' as const, value: null, issue: null },
  })),
  readiness: { status: 'INCOMPLETE', issues: [{ fieldKey: 'disclosureName', code: 'REQUIRED_MISSING', message: 'Your name is required.' }] },
})

const okJson = (body: unknown) => ({ ok: true, status: 200, json: async () => body })

const draftsOf = (view: ApplicationConfigurationView) =>
  Object.fromEntries(view.fields.map(({ field, state }) => [field.key, buildConfigurationDraft(field, state)]))

describe('application configuration drafts', () => {
  it('builds drafts from the effective values and sends nothing for untouched fields', () => {
    const view = viewOf()
    const drafts = draftsOf(view)
    expect(drafts.draftTone).toEqual({ kind: 'choice', value: 'friendly' })
    expect(drafts.maxLeads).toEqual({ kind: 'number', value: '10' })
    expect(drafts.verbose).toEqual({ kind: 'boolean', value: null })
    expect(drafts.tavilyApiKey).toEqual({ kind: 'secret', mode: 'keep', value: '' })
    expect(buildConfigurationChanges(view, drafts)).toEqual([])
  })

  it('turns edits into SET_VALUE, SET_SECRET and CLEAR changes', () => {
    const view = viewOf({ disclosureName: 'Ryan' }, 'SET')
    const drafts = {
      ...draftsOf(view),
      disclosureName: { kind: 'text' as const, value: '' },
      draftTone: { kind: 'choice' as const, value: 'direct' },
      platforms: { kind: 'multiChoice' as const, value: ['x', 'reddit'] },
      maxLeads: { kind: 'number' as const, value: '12' },
      verbose: { kind: 'boolean' as const, value: false },
      tavilyApiKey: { kind: 'secret' as const, mode: 'replace' as const, value: 'dummy-new-secret' },
    }
    expect(buildConfigurationChanges(view, drafts)).toEqual([
      { key: 'disclosureName', action: 'CLEAR' },
      { key: 'draftTone', action: 'SET_VALUE', value: 'direct' },
      { key: 'platforms', action: 'SET_VALUE', value: ['x', 'reddit'] },
      { key: 'maxLeads', action: 'SET_VALUE', value: 12 },
      { key: 'verbose', action: 'SET_VALUE', value: false },
      { key: 'tavilyApiKey', action: 'SET_SECRET', secret: 'dummy-new-secret' },
    ])
  })

  it('treats a multi-choice in a different order as unchanged, a removed secret as CLEAR, an empty replacement as no change', () => {
    const view = viewOf({ platforms: ['reddit', 'x'] }, 'SET')
    expect(buildConfigurationChanges(view, { ...draftsOf(view), platforms: { kind: 'multiChoice', value: ['x', 'reddit'] } })).toEqual([])
    expect(buildConfigurationChanges(view, { ...draftsOf(view), tavilyApiKey: { kind: 'secret', mode: 'remove', value: '' } }))
      .toEqual([{ key: 'tavilyApiKey', action: 'CLEAR' }])
    expect(buildConfigurationChanges(view, { ...draftsOf(view), tavilyApiKey: { kind: 'secret', mode: 'replace', value: '' } })).toEqual([])
  })

  it('states a refused draft before saving, with the field named by its label', () => {
    const view = viewOf()
    const issues = findConfigurationDraftIssues(view, {
      ...draftsOf(view),
      maxLeads: { kind: 'number', value: '500' },
      disclosureName: { kind: 'text', value: 'x'.repeat(81) },
    })
    expect(issues.maxLeads).toContain('Maximum leads')
    expect(issues.disclosureName).toContain('Your name')
    expect(issues.draftTone).toBeUndefined()
  })
})

describe('useApplicationConfiguration', () => {
  beforeEach(() => { fetchMock.mockReset() })

  const create = () => useApplicationConfiguration({
    applicationId: ref('pkg::lead-radar'),
    restBaseUrl: ref('http://127.0.0.1:43123/rest'),
  })

  it('loads the view, exposes the gate input, and is dirty only after an edit', async () => {
    fetchMock.mockResolvedValueOnce(okJson(viewOf()))
    const configuration = create()

    const loading = configuration.load()
    expect(configuration.gateInput.loading).toBe(true)
    await loading

    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://127.0.0.1:43123/rest/applications/pkg%3A%3Alead-radar/configuration')
    expect(configuration.hasFields).toBe(true)
    expect(configuration.gateInput).toEqual({
      loading: false, loadError: null, saving: false, saveError: null, dirty: false, blockingReason: 'Your name is required.',
    })

    configuration.updateDraft('disclosureName', { kind: 'text', value: 'Ryan' })
    expect(configuration.gateInput.dirty).toBe(true)
    expect(configuration.canSave).toBe(true)
    configuration.reset()
    expect(configuration.gateInput.dirty).toBe(false)
  })

  it('saves only the changes with PUT, adopts the returned view and drops the typed secret', async () => {
    fetchMock.mockResolvedValueOnce(okJson(viewOf()))
    const configuration = create()
    await configuration.load()
    configuration.updateDraft('disclosureName', { kind: 'text', value: 'Ryan' })
    configuration.updateDraft('tavilyApiKey', { kind: 'secret', mode: 'replace', value: 'dummy-new-secret' })
    const saved: ApplicationConfigurationView = { ...viewOf({ disclosureName: 'Ryan' }, 'SET'), readiness: { status: 'READY', issues: [] } }
    fetchMock.mockResolvedValueOnce(okJson(saved))

    await configuration.save()

    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit]
    expect(init.method).toBe('PUT')
    expect(JSON.parse(String(init.body))).toEqual({ changes: [
      { key: 'disclosureName', action: 'SET_VALUE', value: 'Ryan' },
      { key: 'tavilyApiKey', action: 'SET_SECRET', secret: 'dummy-new-secret' },
    ] })
    expect(url).toContain('/configuration')
    expect(configuration.dirty).toBe(false)
    expect(configuration.drafts.tavilyApiKey).toEqual({ kind: 'secret', mode: 'keep', value: '' })
    expect(JSON.stringify(configuration.view)).not.toContain('dummy-new-secret')
    expect(configuration.gateInput.blockingReason).toBeNull()
    expect(configuration.saveMessage).toContain('saved')
  })

  it('keeps the drafts and reports the server message when a save is refused; refuses a draft the form already knows is invalid', async () => {
    fetchMock.mockResolvedValueOnce(okJson(viewOf()))
    const configuration = create()
    await configuration.load()

    configuration.updateDraft('maxLeads', { kind: 'number', value: '500' })
    expect(configuration.canSave).toBe(false)
    await configuration.save()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    configuration.updateDraft('maxLeads', { kind: 'number', value: '20' })
    fetchMock.mockResolvedValueOnce({ ok: false, status: 409, json: async () => ({ detail: 'The secret vault is read-only; the secret was not saved.' }) })
    await configuration.save()
    expect(configuration.saveError).toBe('The secret vault is read-only; the secret was not saved.')
    expect(configuration.drafts.maxLeads).toEqual({ kind: 'number', value: '20' })
    expect(configuration.gateInput.saveError).not.toBeNull()
  })

  it('reports a load failure to the gate', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({ detail: "Application 'x' was not found." }) })
    const configuration = create()
    await configuration.load()
    expect(configuration.view).toBeNull()
    expect(configuration.gateInput.loadError).toBe("Application 'x' was not found.")
  })
})
