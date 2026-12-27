import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, isReactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import ApplicationLaunchSetupPanel from '../ApplicationLaunchSetupPanel.vue'
import ApplicationExecutionResourceSlotEditor from '../setup/ApplicationExecutionResourceSlotEditor.vue'
import ApplicationRequiredExtensionsNotice from '../setup/ApplicationRequiredExtensionsNotice.vue'
import { useNodeStore } from '~/stores/nodeStore'

/**
 * autobyteus-774 (REQ-010, REQ-014, REQ-016): the Configure panel's agents and teams. Each is the application's own; the
 * panel reads one view, shows each entry by its own name, saves `{ launchOverride }` and resets with DELETE.
 */

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    resolvedLocale: { value: 'en' },
    t: (key: string) => ({
      'applications.components.applications.ApplicationLaunchSetupPanel.heading': 'Agents',
      'applications.components.applications.ApplicationLaunchSetupPanel.save': 'Save',
      'applications.components.applications.ApplicationLaunchSetupPanel.saved': 'Setup saved.',
      'applications.components.applications.ApplicationLaunchSetupPanel.packageDefaultsRestored': 'Package defaults restored.',
    } as Record<string, string>)[key] ?? key,
  }),
}))

// The application's own configuration (autobyteus-37) has its own specs; here the application declares none.
vi.mock('~/composables/useApplicationConfiguration', () => ({
  useApplicationConfiguration: () => ({
    hasFields: false,
    load: vi.fn(),
    gateInput: { loading: false, loadError: null, saving: false, saveError: null, dirty: false, blockingReason: null },
  }),
}))

// The required-extensions notice (autobyteus-72) has its own specs; here the application requires none.
vi.mock('~/composables/useApplicationRequiredExtensions', () => ({
  useApplicationRequiredExtensions: () => ({ extensions: [], checking: false, checkFailed: false, checkAgain: vi.fn() }),
}))

const windowNode = vi.hoisted(() => ({
  isEmbeddedWindow: true, entryId: 'embedded-local', getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }),
}))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))

const REST = 'http://127.0.0.1:43123/rest/applications/brief-app/execution-resource-configurations'
const teamRef = { source: 'bundle', kind: 'AGENT_TEAM', localId: 'brief-studio-team' } as const

const leaf = (name: string, model = 'gpt-5.6-luna') => ({
  memberAddress: `/${name}`, displayName: name, agentDefinitionId: `bundle-${name}`,
  runtimeKind: 'codex_app_server', llmModelIdentifier: model, llmConfig: null,
  provenance: { runtimeKind: null, llmModelIdentifier: null, llmConfig: null },
})

const teamSlotView = (savedOverride: unknown = null) => ({
  slot: { slotKey: 'draftingTeam', defaultExecutionResourceRef: teamRef },
  resourceName: 'Brief Studio Team',
  packageBaseline: {
    slotKey: 'draftingTeam', executionResourceRef: teamRef, resourceDefinitionId: 'bundle-team', resourceKind: 'AGENT_TEAM',
    leaves: [leaf('researcher'), leaf('writer')],
    teamScopes: [{ teamAddress: '/', displayName: 'Brief Studio Team', teamDefinitionId: 'bundle-team', runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna', llmConfig: null, provenance: { runtimeKind: null, llmModelIdentifier: null, llmConfig: null } }],
  },
  savedOverride,
  savedOverrideState: savedOverride ? 'VALID' : 'ABSENT',
  effectiveConfiguration: null,
  issues: [],
  canResetToPackageDefaults: Boolean(savedOverride),
  updatedAt: savedOverride ? '2026-12-01T12:00:00.000Z' : null,
})

const launchView = (slots: unknown[]) => ({
  applicationId: 'brief-app',
  slots,
  readiness: { status: 'RUNNABLE', issues: [] },
  defaultWorkspaceRootPath: '/data/applications/brief-app/workspace',
})

const writerOwnModel = {
  kind: 'AGENT_TEAM',
  defaults: null,
  memberProfiles: [{ memberAddress: '/writer', displayName: 'writer', agentDefinitionId: 'bundle-writer', runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-sol' }],
}
const packageView = launchView([teamSlotView()])
const savedView = launchView([teamSlotView({ slotKey: 'draftingTeam', launchOverride: writerOwnModel })])

/** A slot editor that emits one edit: the writer on its own model, every other member following. */
const SlotEditorStub = defineComponent({
  name: 'ApplicationExecutionResourceSlotEditor',
  props: ['view', 'draft', 'defaultFolder', 'disabled'],
  emits: ['update:draft', 'readiness-change'],
  setup(props, { emit }) {
    return () => h('div', [
      h('button', {
        type: 'button',
        'data-testid': 'edit-writer',
        onClick: () => emit('update:draft', {
          ...props.draft,
          memberProfiles: props.draft.memberProfiles.map((member: { memberAddress: string }) => (
            member.memberAddress === '/writer' ? { ...member, runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-sol' } : member
          )),
        }),
      }),
      h('button', { type: 'button', 'data-testid': 'mark-ready', onClick: () => emit('readiness-change', { isReady: true, blockingReason: null }) }),
    ])
  },
})

const okJson = (payload: unknown) => ({ ok: true, json: vi.fn(async () => JSON.parse(JSON.stringify(payload))) }) as unknown as Response
/** A PUT's or DELETE's answer: the view, and no conversation to tell of. */
const afterSave = <T extends object>(view: T) => ({ ...view, conversationSwitches: { switched: 0, notStarted: [], notSwitched: [] } })

describe('ApplicationLaunchSetupPanel', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('reads one view, has no "Agents" title, and saves only the members the owner sets as { launchOverride }', async () => {
    fetchMock.mockResolvedValueOnce(okJson(packageView)).mockResolvedValueOnce(okJson(afterSave(savedView)))
    const wrapper = mount(ApplicationLaunchSetupPanel, {
      props: { applicationId: 'brief-app', presentation: 'panel' },
      global: { stubs: { ApplicationExecutionResourceSlotEditor: SlotEditorStub, ApplicationLinksSection: true } },
    })
    await flushPromises()

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([REST])
    const section = wrapper.get('[data-testid="application-agents-section"]')
    // The template's `$t` (tests/setup/localization.ts) turns the heading key into a word: the label is there, the title is not.
    expect(section.attributes('aria-label')).toBe('Heading')
    expect(section.find('h2').exists()).toBe(false)
    expect(wrapper.getComponent(SlotEditorStub).props('defaultFolder')).toBe('/data/applications/brief-app/workspace')
    expect(wrapper.find('[data-testid="application-launch-setup-slot-actions"]').exists()).toBe(false)
    expect(wrapper.emitted('setup-state-change')?.at(-1)?.[0]).toMatchObject({ phase: 'ready', isLaunchReady: true })
    // autobyteus-749 (VIS-026): Configure ends with the app's Links section once its setup is loaded.
    expect(wrapper.findComponent({ name: 'ApplicationLinksSection' }).props('applicationId')).toBe('brief-app')

    await wrapper.get('[data-testid="edit-writer"]').trigger('click')
    expect(wrapper.emitted('setup-state-change')?.at(-1)?.[0]).toMatchObject({ isLaunchReady: false })
    // autobyteus-55 REQ-023: while the entry has unsaved changes its Save/Cancel row is pinned to the bottom of the view.
    expect(wrapper.get('[data-testid="application-launch-setup-slot-actions"]').classes()).toEqual(expect.arrayContaining(['sticky', '-bottom-5', 'bg-white']))

    await wrapper.get('[data-testid="mark-ready"]').trigger('click')
    await wrapper.get('[data-testid="application-launch-setup-save-draftingTeam"]').trigger('click')
    await flushPromises()

    const [saveUrl, saveInit] = fetchMock.mock.calls[1] as [string, RequestInit]
    expect(saveUrl).toBe(`${REST}/draftingTeam`)
    expect(saveInit.method).toBe('PUT')
    expect(JSON.parse(String(saveInit.body))).toEqual({ launchOverride: writerOwnModel })
    expect(wrapper.text()).toContain('Setup saved.')
    expect(wrapper.get('[data-testid="application-launch-setup-slot-actions"]').classes()).not.toContain('sticky')
    expect(wrapper.emitted('setup-state-change')?.at(-1)?.[0]).toMatchObject({ phase: 'ready', isLaunchReady: true })
  })

  it('opens a saved team unchanged: its draft is the saved row on the team\'s members, with nothing to save', async () => {
    fetchMock.mockResolvedValueOnce(okJson(savedView))
    const wrapper = mount(ApplicationLaunchSetupPanel, {
      props: { applicationId: 'brief-app', presentation: 'panel' },
      global: { stubs: { ApplicationTeamLaunchProfileEditor: true, ApplicationLinksSection: true } },
    })
    await flushPromises()

    const editor = wrapper.getComponent(ApplicationExecutionResourceSlotEditor)
    expect(isReactive(editor.props('view'))).toBe(true)
    expect(editor.get('[data-testid="application-slot-resource"]').text()).toContain('Brief Studio Team')
    expect(editor.find('select').exists()).toBe(false)
    const team = wrapper.getComponent({ name: 'ApplicationTeamLaunchProfileEditor' })
    expect(team.props('draft').memberProfiles.map((member: { memberAddress: string; llmModelIdentifier: string }) => [member.memberAddress, member.llmModelIdentifier]))
      .toEqual([['/researcher', ''], ['/writer', 'gpt-5.6-sol']])
    expect(team.props('savedDraft')).toEqual(team.props('draft'))
    expect(team.props('defaultFolder')).toBe('/data/applications/brief-app/workspace')
    expect(wrapper.find('[data-testid="application-launch-setup-save-draftingTeam"]').exists()).toBe(false)
    // autobyteus-732 (DEC-012): the saved choice's status code is not shown.
    expect(wrapper.text()).not.toContain('VALID')
  })

  it('names each of several entries once, by its own name, separated by a rule', async () => {
    const agentRef = { source: 'bundle', kind: 'AGENT', localId: 'documentation-writer' } as const
    const agentView = {
      ...teamSlotView(),
      slot: { slotKey: 'writer', defaultExecutionResourceRef: agentRef },
      resourceName: 'Documentation Writer',
      packageBaseline: { slotKey: 'writer', executionResourceRef: agentRef, resourceDefinitionId: 'bundle-writer', resourceKind: 'AGENT', leaves: [{ ...leaf('writer'), memberAddress: null }] },
    }
    fetchMock.mockResolvedValueOnce(okJson(launchView([agentView, teamSlotView()])))
    const wrapper = mount(ApplicationLaunchSetupPanel, {
      props: { applicationId: 'brief-app', presentation: 'panel' },
      global: { stubs: { ApplicationAgentLaunchProfileEditor: true, ApplicationTeamLaunchProfileEditor: true, ApplicationLinksSection: true } },
    })
    await flushPromises()

    const entries = wrapper.findAll('[data-testid="application-launch-setup-slot"]')
    expect(entries.map((entry) => entry.get('[data-testid="application-slot-resource"]').text())).toEqual([
      expect.stringContaining('Documentation Writer'),
      expect.stringContaining('Brief Studio Team'),
    ])
    expect(entries[1]!.classes()).toEqual(expect.arrayContaining(['border-t', 'border-slate-100', 'pt-5']))
    expect(wrapper.getComponent({ name: 'ApplicationAgentLaunchProfileEditor' }).props('name')).toBe('Documentation Writer')
  })

  it('uses DELETE for Reset to defaults and shows the application\'s values again', async () => {
    fetchMock.mockResolvedValueOnce(okJson(savedView)).mockResolvedValueOnce(okJson(afterSave(packageView)))
    const wrapper = mount(ApplicationLaunchSetupPanel, {
      props: { applicationId: 'brief-app' },
      global: { stubs: { ApplicationExecutionResourceSlotEditor: SlotEditorStub, ApplicationLinksSection: true } },
    })
    await flushPromises()

    await wrapper.get('[data-testid="application-launch-setup-package-reset-draftingTeam"]').trigger('click')
    await flushPromises()

    const [resetUrl, resetInit] = fetchMock.mock.calls[1] as [string, RequestInit]
    expect(resetUrl).toBe(`${REST}/draftingTeam`)
    expect(resetInit.method).toBe('DELETE')
    expect(wrapper.text()).toContain('Package defaults restored.')
    expect(wrapper.find('[data-testid="application-launch-setup-package-reset-draftingTeam"]').exists()).toBe(false)
  })

  describe('the required-extensions notice (autobyteus-72)', () => {
    const noticeProps = async () => {
      fetchMock.mockReturnValue(new Promise(() => undefined))
      const wrapper = mount(ApplicationLaunchSetupPanel, {
        props: { applicationId: 'brief-app' }, global: { stubs: { ApplicationLinksSection: true } },
      })
      await flushPromises()
      // Above the setup's own loading, which it does not wait for.
      expect(wrapper.get('[data-testid="application-launch-setup-panel"]').text()).toContain('Loading')
      return wrapper.getComponent(ApplicationRequiredExtensionsNotice).props()
    }

    it('is told this computer in this computer\'s window, and links to Settings', async () => {
      Object.assign(windowNode, { isEmbeddedWindow: true, entryId: 'embedded-local' })
      await expect(noticeProps()).resolves.toMatchObject({ applicationId: 'brief-app', nodeName: null, linksToSettings: true })
    })

    it('is told the node\'s name in another node\'s window, and still a name when that node is unknown', async () => {
      useNodeStore().nodes = [{ id: 'docker-1', name: 'Office Server', baseUrl: 'http://office:8001' }] as never
      Object.assign(windowNode, { isEmbeddedWindow: false, entryId: 'docker-1' })
      await expect(noticeProps()).resolves.toMatchObject({ nodeName: 'Office Server', linksToSettings: true })
      Object.assign(windowNode, { entryId: 'gone' })
      await expect(noticeProps()).resolves.toMatchObject({ nodeName: expect.stringMatching(/.+/) })
    })
  })
})
