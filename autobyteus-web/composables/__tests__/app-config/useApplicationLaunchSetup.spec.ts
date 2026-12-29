import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { parseApplicationConfigurationFields, type ApplicationConfigurationView } from '@autobyteus/application-sdk-contracts'
import { useApplicationLaunchSetup } from '../../useApplicationLaunchSetup'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({ t: (key: string, params?: Record<string, unknown>) => (params ? `${key}:${JSON.stringify(params)}` : key) }),
}))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))

const REST = 'http://127.0.0.1:43123/rest/applications/brief-app'
const agentRef = (localId: string) => ({ source: 'bundle', kind: 'AGENT', localId }) as const
const agentView = (slotKey: string, savedModel: string | null = null) => ({
  slot: { slotKey, defaultExecutionResourceRef: agentRef(slotKey) },
  resourceName: slotKey,
  packageBaseline: {
    slotKey, executionResourceRef: agentRef(slotKey), resourceDefinitionId: `bundle-${slotKey}`, resourceKind: 'AGENT',
    leaves: [{ memberAddress: null, displayName: slotKey, agentDefinitionId: `bundle-${slotKey}`, runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna', llmConfig: null, provenance: { runtimeKind: null, llmModelIdentifier: null, llmConfig: null } }],
    teamScopes: [],
  },
  savedOverride: savedModel ? { slotKey, launchOverride: { kind: 'AGENT', runtimeKind: 'codex_app_server', llmModelIdentifier: savedModel } } : null,
  savedOverrideState: savedModel ? 'VALID' : 'ABSENT',
  effectiveConfiguration: null,
  issues: [],
  canResetToPackageDefaults: Boolean(savedModel),
  updatedAt: null,
})
const launchView = (slots: unknown[]) => ({
  applicationId: 'brief-app', slots, readiness: { status: 'RUNNABLE', issues: [] }, defaultWorkspaceRootPath: '/data/applications/brief-app/workspace',
})
const fields = parseApplicationConfigurationFields([
  { key: 'disclosureName', label: 'Your name', kind: 'text', required: true },
  { key: 'apiKey', label: 'API key', kind: 'secret', required: true },
])
const configurationView = (name: string | null, secretState: 'SET' | 'NOT_SET' = 'SET'): ApplicationConfigurationView => ({
  fields: fields.map((field) => ({
    field,
    state: field.kind === 'secret'
      ? { kind: 'SECRET' as const, secretState }
      : name === null
        ? { kind: 'VALUE' as const, source: 'NONE' as const, value: null, issue: null }
        : { kind: 'VALUE' as const, source: 'SAVED' as const, value: name, issue: null },
  })),
  readiness: name === null
    ? { status: 'INCOMPLETE', issues: [{ fieldKey: 'disclosureName', code: 'REQUIRED_MISSING', message: 'Your name is required.' }] }
    : { status: 'READY', issues: [] },
})

const json = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body })
/** A PUT's answer: the view, and what happened to the conversations already there. */
const afterSave = (slots: unknown[], switched = 0) => json({ ...launchView(slots), conversationSwitches: { switched, notStarted: [], notSwitched: [] } })

const mountSetup = async () => {
  let setup!: ReturnType<typeof useApplicationLaunchSetup>
  mount(defineComponent({
    setup() {
      setup = useApplicationLaunchSetup({ applicationId: ref('brief-app'), appName: ref('Brief'), nodeName: ref('Office Mac') })
      return () => h('div')
    },
  }))
  await flushPromises()
  return setup
}

beforeEach(() => { fetchMock.mockReset() })

describe('useApplicationLaunchSetup', () => {
  it('reads the saved setup once and gates entry from the views it loaded', async () => {
    fetchMock.mockImplementation(async (url: string) => (url.endsWith('/configuration')
      ? json(configurationView(null))
      : json(launchView([agentView('writer')]))))
    const setup = await mountSetup()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(setup.gateState.phase).toBe('ready')
    expect(setup.gateState.isLaunchReady).toBe(false)
    expect(setup.gateState.blockingReason).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('saveAll saves each changed part in order; a refused part keeps its draft and reason, the others stay saved', async () => {
    const saved: string[] = []
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === `${REST}/configuration`) {
        if (init?.method === 'PUT') { saved.push('settings'); return json(configurationView('Ryan')) }
        return json(configurationView(null))
      }
      if (url === `${REST}/execution-resource-configurations`) return json(launchView([agentView('writer'), agentView('editor')]))
      if (url.endsWith('/writer') && init?.method === 'PUT') { saved.push('writer'); return afterSave([agentView('writer', 'gpt-5.6-sol'), agentView('editor')], 2) }
      if (url.endsWith('/editor') && init?.method === 'PUT') return json({ detail: 'That model is not offered here.' }, 400)
      throw new Error(`unexpected ${url}`)
    })
    const setup = await mountSetup()
    const writer = setup.drafts.writer!
    const editor = setup.drafts.editor!
    setup.updateDraft('writer', { ...writer, runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-sol' } as never)
    setup.updateDraft('editor', { ...editor, runtimeKind: 'codex_app_server', llmModelIdentifier: 'missing-model' } as never)
    setup.configuration.updateDraft('disclosureName', { kind: 'text', value: 'Ryan' })

    expect(await setup.saveAll()).toBe(false)
    expect(saved).toEqual(['writer', 'settings'])
    // The saved part says what happened to its conversations (autobyteus-98); the refused one says nothing of them.
    expect(setup.saveErrors.writer).toBeFalsy()
    expect(setup.saveMessages.writer).toMatchObject({ failed: false, aboutConversations: true })
    expect(setup.saveMessages.writer!.text).toContain('conversationsSwitchedMany:{"count":2}')
    expect(setup.saveMessages.editor).toBeFalsy()
    expect(setup.saveErrors.editor).toBe('That model is not offered here.')
    expect(setup.drafts.editor).toMatchObject({ llmModelIdentifier: 'missing-model' })
    expect(setup.isSlotDirty(setup.configurationViews.find((view) => view.slot.slotKey === 'editor')!)).toBe(true)
    expect(setup.isSlotDirty(setup.configurationViews.find((view) => view.slot.slotKey === 'writer')!)).toBe(false)
    expect(setup.configuration.dirty).toBe(false)
  })

  it('saveAll answers true only when every part saved, and false while the form itself refuses a setting', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === `${REST}/configuration`) return json(init?.method === 'PUT' ? configurationView('Ryan') : configurationView(null))
      return json(launchView([agentView('writer')]))
    })
    const setup = await mountSetup()
    setup.configuration.updateDraft('disclosureName', { kind: 'text', value: 'Ryan' })
    expect(await setup.saveAll()).toBe(true)

    const strict = parseApplicationConfigurationFields([{ key: 'disclosureName', label: 'Your name', kind: 'text', maxLength: 2 }])
    fetchMock.mockImplementation(async (url: string) => (url === `${REST}/configuration`
      ? json({ fields: strict.map((field) => ({ field, state: { kind: 'VALUE', source: 'NONE', value: null, issue: null } })), readiness: { status: 'READY', issues: [] } })
      : json(launchView([agentView('writer')]))))
    await setup.load()
    await flushPromises()
    setup.configuration.updateDraft('disclosureName', { kind: 'text', value: 'Too long' })
    expect(await setup.saveAll()).toBe(false)
    expect(setup.configuration.dirty).toBe(true)
  })
})
