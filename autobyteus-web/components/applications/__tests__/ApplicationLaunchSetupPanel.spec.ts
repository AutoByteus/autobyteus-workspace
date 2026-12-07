import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, isReactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import ApplicationLaunchSetupPanel from '../ApplicationLaunchSetupPanel.vue'
import ApplicationExecutionResourceSlotEditor from '../setup/ApplicationExecutionResourceSlotEditor.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    resolvedLocale: { value: 'en' },
    t: (key: string, params?: Record<string, string | number>) => {
      const translations: Record<string, string> = {
        'applications.components.applications.ApplicationLaunchSetupPanel.title': 'Launch setup',
        'applications.components.applications.ApplicationLaunchSetupPanel.heading': 'Saved resource and launch defaults',
        'applications.components.applications.ApplicationLaunchSetupPanel.description': 'Setup description',
        'applications.components.applications.ApplicationLaunchSetupPanel.refresh': 'Refresh setup',
        'applications.components.applications.ApplicationLaunchSetupPanel.refreshing': 'Refreshing setup…',
        'applications.components.applications.ApplicationLaunchSetupPanel.loading': 'Loading saved application setup…',
        'applications.components.applications.ApplicationLaunchSetupPanel.unableToLoad': 'Unable to load application setup',
        'applications.components.applications.ApplicationLaunchSetupPanel.noSlotsTitle': 'No slots',
        'applications.components.applications.ApplicationLaunchSetupPanel.noSlotsDescription': 'No slot description',
        'applications.components.applications.ApplicationLaunchSetupPanel.requiredSlot': 'Required',
        'applications.components.applications.ApplicationLaunchSetupPanel.optionalSlot': 'Optional',
        'applications.components.applications.ApplicationLaunchSetupPanel.currentSelection': 'Current selection',
        'applications.components.applications.ApplicationLaunchSetupPanel.save': 'Save setup',
        'applications.components.applications.ApplicationLaunchSetupPanel.saving': 'Saving setup…',
        'applications.components.applications.ApplicationLaunchSetupPanel.cancelChanges': 'Cancel changes',
        'applications.components.applications.ApplicationLaunchSetupPanel.resetToPackageDefaults': 'Reset to package defaults',
        'applications.components.applications.ApplicationLaunchSetupPanel.saved': 'Setup saved.',
        'applications.components.applications.ApplicationLaunchSetupPanel.packageDefaultsRestored': 'Package defaults restored.',
        'applications.components.applications.ApplicationLaunchSetupPanel.waitingForLoadBeforeEntry': 'Loading setup before entry',
        'applications.components.applications.ApplicationLaunchSetupPanel.savingBeforeEntry': 'Saving setup before entry',
        'applications.components.applications.ApplicationLaunchSetupPanel.saveOrResetChangesBeforeEntry': 'Save or reset changes before entry',
        'applications.components.applications.ApplicationLaunchSetupPanel.bundleResource': 'Bundled',
        'applications.components.applications.ApplicationLaunchSetupPanel.sharedResource': 'Shared',
        'applications.components.applications.ApplicationLaunchSetupPanel.applicationIdMissing': 'Application id is required.',
        'applications.shared.agentTeam': 'Agent team',
        'applications.shared.singleAgent': 'Single agent',
      }
      if (key === 'applications.components.applications.ApplicationLaunchSetupPanel.useManifestDefault') {
        return `Use manifest default · ${params?.resource}`
      }
      return translations[key] ?? key
    },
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

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    getBoundEndpoints: () => ({
      rest: 'http://127.0.0.1:43123/rest',
    }),
  }),
}))

const ApplicationExecutionResourceSlotEditorStub = defineComponent({
  name: 'ApplicationExecutionResourceSlotEditor',
  emits: ['update:selection', 'update:launchProfile', 'readiness-change'],
  setup(_props, { emit }) {
    return () => h('div', { 'data-testid': 'application-resource-slot-editor' }, [
      h('button', {
        type: 'button',
        'data-testid': 'select-shared-team',
        onClick: () => emit('update:selection', 'shared:AGENT_TEAM:shared-writing-team'),
      }, 'select-shared-team'),
      h('button', {
        type: 'button',
        'data-testid': 'set-sparse-team-override',
        onClick: () => emit('update:launchProfile', {
          kind: 'AGENT_TEAM',
          defaults: {
            runtimeKind: '',
            llmModelIdentifier: '',
            workspaceRootPath: '',
          },
          memberProfiles: [
            {
              memberAddress: '/researcher',
              displayName: 'researcher',
              agentDefinitionId: 'shared-researcher',
              runtimeKind: '',
              llmModelIdentifier: '',
            },
            {
              memberAddress: '/writer',
              displayName: 'writer',
              agentDefinitionId: 'shared-writer',
              runtimeKind: '',
              llmModelIdentifier: 'host-writer-model',
              llmConfig: { effort: 'high' },
            },
          ],
        }),
      }, 'set-sparse-team-override'),
      h('button', {
        type: 'button',
        'data-testid': 'mark-ready',
        onClick: () => emit('readiness-change', {
          isReady: true,
          blockingReason: null,
          hasEffectiveResource: true,
        }),
      }, 'mark-ready'),
    ])
  },
})

const okJson = (payload: unknown) => ({
  ok: true,
  json: vi.fn(async () => payload),
}) as unknown as Response

const packageRef = {
  source: 'bundle',
  kind: 'AGENT_TEAM',
  localId: 'brief-studio-team',
} as const
const alternateRef = {
  source: 'shared',
  kind: 'AGENT_TEAM',
  definitionId: 'shared-writing-team',
} as const

const slot = {
  slotKey: 'draftingTeam',
  name: 'Drafting team',
  description: 'Used for brief drafting runs.',
  allowedExecutionResourceKinds: ['AGENT_TEAM'],
  allowedExecutionResourceSources: ['bundle', 'shared'],
  required: true,
  supportedLaunchConfig: {
    AGENT_TEAM: {
      runtimeKind: true,
      llmModelIdentifier: true,
      workspaceRootPath: true,
      memberOverrides: {
        runtimeKind: true,
        llmModelIdentifier: true,
      },
    },
  },
  defaultExecutionResourceRef: packageRef,
}

const baseline = (
  executionResourceRef: typeof packageRef | typeof alternateRef,
  source: 'PACKAGE' | 'SELECTED_RESOURCE',
) => ({
  slotKey: slot.slotKey,
  executionResourceRef,
  resourceDefinitionId: executionResourceRef.source === 'bundle'
    ? 'bundle-team'
    : executionResourceRef.definitionId,
  resourceKind: 'AGENT_TEAM',
  leaves: [
    {
      memberAddress: '/researcher',
      displayName: 'researcher',
      agentDefinitionId: executionResourceRef.source === 'bundle' ? 'bundle-researcher' : 'shared-researcher',
      runtimeKind: 'codex_app_server',
      llmModelIdentifier: 'gpt-5.6-luna',
      llmConfig: null,
      provenance: {
        runtimeKind: {
          kind: source === 'PACKAGE' ? 'PACKAGE_AGENT_DEFAULT' : 'SELECTED_RESOURCE_AGENT_DEFAULT',
          agentDefinitionId: executionResourceRef.source === 'bundle' ? 'bundle-researcher' : 'shared-researcher',
        },
        llmModelIdentifier: {
          kind: source === 'PACKAGE' ? 'PACKAGE_AGENT_DEFAULT' : 'SELECTED_RESOURCE_AGENT_DEFAULT',
          agentDefinitionId: executionResourceRef.source === 'bundle' ? 'bundle-researcher' : 'shared-researcher',
        },
        llmConfig: null,
      },
    },
    {
      memberAddress: '/writer',
      displayName: 'writer',
      agentDefinitionId: executionResourceRef.source === 'bundle' ? 'bundle-writer' : 'shared-writer',
      runtimeKind: executionResourceRef.source === 'bundle' ? 'codex_app_server' : 'claude_agent_sdk',
      llmModelIdentifier: executionResourceRef.source === 'bundle' ? 'gpt-5.6-luna' : 'claude-sonnet',
      llmConfig: null,
      provenance: {
        runtimeKind: {
          kind: source === 'PACKAGE' ? 'PACKAGE_AGENT_DEFAULT' : 'SELECTED_RESOURCE_AGENT_DEFAULT',
          agentDefinitionId: executionResourceRef.source === 'bundle' ? 'bundle-writer' : 'shared-writer',
        },
        llmModelIdentifier: {
          kind: source === 'PACKAGE' ? 'PACKAGE_AGENT_DEFAULT' : 'SELECTED_RESOURCE_AGENT_DEFAULT',
          agentDefinitionId: executionResourceRef.source === 'bundle' ? 'bundle-writer' : 'shared-writer',
        },
        llmConfig: null,
      },
    },
  ],
})

const effective = (selectedBaseline: ReturnType<typeof baseline>) => ({
  ...selectedBaseline,
  leaves: selectedBaseline.leaves.map((leaf) => ({
    ...leaf,
    runtimeKind: leaf.runtimeKind!,
    llmModelIdentifier: leaf.llmModelIdentifier!,
    workspaceRootPath: '/runtime/brief-app',
    provenance: {
      ...leaf.provenance,
      workspaceRootPath: 'APPLICATION_RUNTIME',
    },
  })),
  // A team's effective configuration always carries its scopes (the contract's AGENT_TEAM shape).
  teamScopes: [],
})

const packageView = {
  applicationId: 'brief-app',
  slots: [{
    slot,
    packageBaseline: baseline(packageRef, 'PACKAGE'),
    selectedResourceBaseline: baseline(packageRef, 'PACKAGE'),
    savedOverride: null,
    savedOverrideState: 'ABSENT',
    effectiveConfiguration: effective(baseline(packageRef, 'PACKAGE')),
    issues: [],
    canResetToPackageDefaults: false,
    updatedAt: null,
  }],
  readiness: { status: 'RUNNABLE', issues: [] },
  defaultWorkspaceRootPath: '/data/applications/brief-app/workspace',
}

const savedLaunchOverride = {
  kind: 'AGENT_TEAM',
  defaults: null,
  memberProfiles: [
    {
      memberAddress: '/researcher',
      displayName: 'researcher',
      agentDefinitionId: 'shared-researcher',
    },
    {
      memberAddress: '/writer',
      displayName: 'writer',
      agentDefinitionId: 'shared-writer',
      llmModelIdentifier: 'host-writer-model',
      llmConfig: { effort: 'high' },
    },
  ],
}

const savedView = {
  applicationId: 'brief-app',
  slots: [{
    slot,
    packageBaseline: baseline(packageRef, 'PACKAGE'),
    selectedResourceBaseline: baseline(alternateRef, 'SELECTED_RESOURCE'),
    savedOverride: {
      slotKey: slot.slotKey,
      executionResourceRef: alternateRef,
      launchOverride: savedLaunchOverride,
    },
    savedOverrideState: 'VALID',
    effectiveConfiguration: effective(baseline(alternateRef, 'SELECTED_RESOURCE')),
    issues: [],
    canResetToPackageDefaults: true,
    updatedAt: '2026-07-29T12:00:00.000Z',
  }],
  readiness: { status: 'RUNNABLE', issues: [] },
  defaultWorkspaceRootPath: '/data/applications/brief-app/workspace',
}

const resources = [
  {
    source: 'bundle',
    kind: 'AGENT_TEAM',
    localId: packageRef.localId,
    definitionId: 'bundle-team',
    name: 'Bundled Brief Team',
    applicationId: 'brief-app',
  },
  {
    source: 'shared',
    kind: 'AGENT_TEAM',
    localId: null,
    definitionId: alternateRef.definitionId,
    name: 'Shared Writing Team',
    applicationId: null,
  },
]

describe('ApplicationLaunchSetupPanel', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('previews an alternate selection and saves only the sparse current launch override', async () => {
    fetchMock
      .mockResolvedValueOnce(okJson(packageView))
      .mockResolvedValueOnce(okJson(resources))
      .mockResolvedValueOnce(okJson({
        status: 'RESOLVED',
        applicationId: 'brief-app',
        slotKey: slot.slotKey,
        executionResourceRef: alternateRef,
        selectedResourceBaseline: baseline(alternateRef, 'SELECTED_RESOURCE'),
        issues: [],
      }))
      .mockResolvedValueOnce(okJson(savedView))

    const wrapper = mount(ApplicationLaunchSetupPanel, {
      props: { applicationId: 'brief-app', presentation: 'panel' },
      global: {
        stubs: {
          ApplicationExecutionResourceSlotEditor: ApplicationExecutionResourceSlotEditorStub,
          ApplicationLinksSection: true,
        },
      },
    })
    await flushPromises()

    expect(wrapper.emitted('setup-state-change')?.at(-1)?.[0]).toMatchObject({
      phase: 'ready',
      isLaunchReady: true,
    })
    // autobyteus-749 (VIS-026): Configure ends with the app's Links section once its setup is loaded.
    expect(wrapper.findComponent({ name: 'ApplicationLinksSection' }).props('applicationId')).toBe('brief-app')
    await wrapper.get('[data-testid="select-shared-team"]').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('setup-state-change')?.at(-1)?.[0]).toMatchObject({
      phase: 'ready',
      isLaunchReady: false,
    })
    expect(fetchMock.mock.calls[2]?.[0]).toBe(
      'http://127.0.0.1:43123/rest/applications/brief-app/execution-resource-configurations/draftingTeam/selection-preview',
    )
    expect(JSON.parse(String((fetchMock.mock.calls[2]?.[1] as RequestInit).body))).toEqual({
      executionResourceRef: alternateRef,
    })

    // autobyteus-55 REQ-023: while the agent has unsaved changes its Save/Cancel row is pinned to the bottom of the view.
    expect(wrapper.get('[data-testid="application-launch-setup-slot-actions"]').classes()).toEqual(expect.arrayContaining(['sticky', '-bottom-5', 'bg-white']))

    await wrapper.get('[data-testid="set-sparse-team-override"]').trigger('click')
    await wrapper.get('[data-testid="mark-ready"]').trigger('click')
    await wrapper.get('[data-testid="application-launch-setup-save-draftingTeam"]').trigger('click')
    await flushPromises()

    const [saveUrl, saveInit] = fetchMock.mock.calls[3] as [string, RequestInit]
    expect(saveUrl).toBe(
      'http://127.0.0.1:43123/rest/applications/brief-app/execution-resource-configurations/draftingTeam',
    )
    expect(saveInit.method).toBe('PUT')
    expect(JSON.parse(String(saveInit.body))).toEqual({
      executionResourceRef: alternateRef,
      launchOverride: savedLaunchOverride,
    })
    expect(wrapper.text()).toContain('Setup saved.')
    // saved: the row only says so, it is not pinned any more
    expect(wrapper.get('[data-testid="application-launch-setup-slot-actions"]').classes()).not.toContain('sticky')
    expect(wrapper.emitted('setup-state-change')?.at(-1)?.[0]).toMatchObject({
      phase: 'ready',
      isLaunchReady: true,
    })

    wrapper.unmount()
    fetchMock.mockResolvedValueOnce(okJson(savedView)).mockResolvedValueOnce(okJson(resources))
    const reopened = mount(ApplicationLaunchSetupPanel, {
      props: { applicationId: 'brief-app', presentation: 'panel' },
      global: { stubs: { ApplicationAgentLaunchProfileEditor: true, ApplicationTeamLaunchProfileEditor: true, ApplicationLinksSection: true } },
    })
    await flushPromises()
    const editor = reopened.getComponent(ApplicationExecutionResourceSlotEditor)
    expect(isReactive(editor.props('view'))).toBe(true)
    expect(isReactive(editor.props('view').savedOverride?.executionResourceRef)).toBe(true)
    // Addition 2: the app names its team, so the saved other team is a line ("your earlier choice"), not a dropdown.
    expect(editor.find('select').exists()).toBe(false)
    expect(editor.find('[data-testid="application-slot-use-app-resource"]').exists()).toBe(true)
    expect(reopened.getComponent({ name: 'ApplicationTeamLaunchProfileEditor' }).props('serverOriginDraft'))
      .toMatchObject({ kind: 'AGENT_TEAM', memberProfiles: [
        { memberAddress: '/researcher' },
        { memberAddress: '/writer', llmConfig: { effort: 'high' } },
      ] })
    // autobyteus-732 (DEC-012): the saved choice's status code is not shown.
    expect(reopened.text()).not.toContain('VALID')
  })

  it('reopens a saved Claude exact-default Agent resource through the real slot editor', async () => {
    const agentRef = { source: 'shared' as const, kind: 'AGENT' as const, definitionId: 'saved-claude-agent' }
    const agentSlot = { ...slot, slotKey: 'primaryAgent', name: 'Primary Agent',
      allowedExecutionResourceKinds: ['AGENT'], defaultExecutionResourceRef: null,
      supportedLaunchConfig: { AGENT: { runtimeKind: true, llmModelIdentifier: true, workspaceRootPath: true } } }
    const leaf = { memberAddress: null, displayName: 'Primary Agent', agentDefinitionId: agentRef.definitionId,
      runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'default', llmConfig: null,
      provenance: { runtimeKind: { kind: 'SELECTED_RESOURCE_AGENT_DEFAULT', agentDefinitionId: agentRef.definitionId },
        llmModelIdentifier: { kind: 'SELECTED_RESOURCE_AGENT_DEFAULT', agentDefinitionId: agentRef.definitionId }, llmConfig: null } }
    const selectedResourceBaseline = { slotKey: agentSlot.slotKey, executionResourceRef: agentRef,
      resourceDefinitionId: agentRef.definitionId, resourceKind: 'AGENT', leaves: [leaf] }
    // A custom folder is saved: the default folder still comes from the view (record L, SR-009).
    const effectiveConfiguration = { ...selectedResourceBaseline, leaves: [{ ...leaf,
      workspaceRootPath: '/home/me/briefs',
      provenance: { ...leaf.provenance, workspaceRootPath: 'HOST_OVERRIDE' } }] }
    const agentView = { applicationId: 'brief-app', slots: [{ slot: agentSlot,
      packageBaseline: null, selectedResourceBaseline,
      savedOverride: { slotKey: agentSlot.slotKey, executionResourceRef: agentRef,
        launchOverride: { kind: 'AGENT', runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'default',
          llmConfig: { effort: 'high' } } },
      savedOverrideState: 'VALID', effectiveConfiguration,
      issues: [], canResetToPackageDefaults: true, updatedAt: '2026-09-25T00:00:00.000Z' }],
      readiness: { status: 'RUNNABLE', issues: [] }, defaultWorkspaceRootPath: '/data/applications/brief-app/workspace' }
    const agentResources = [{ source: 'shared', kind: 'AGENT', localId: null,
      definitionId: agentRef.definitionId, name: 'Saved Claude Agent', applicationId: null }]
    fetchMock.mockResolvedValueOnce(okJson(agentView)).mockResolvedValueOnce(okJson(agentResources))

    const wrapper = mount(ApplicationLaunchSetupPanel, {
      props: { applicationId: 'brief-app', presentation: 'panel' },
      global: { stubs: { ApplicationAgentLaunchProfileEditor: true, ApplicationTeamLaunchProfileEditor: true, ApplicationLinksSection: true } },
    })
    await flushPromises()
    const editor = wrapper.getComponent(ApplicationExecutionResourceSlotEditor)
    expect(isReactive(editor.props('view'))).toBe(true)
    expect(isReactive(editor.props('view').savedOverride?.executionResourceRef)).toBe(true)
    expect((editor.get('select').element as HTMLSelectElement).value)
      .toBe('shared:AGENT:saved-claude-agent')
    expect(wrapper.getComponent({ name: 'ApplicationAgentLaunchProfileEditor' }).props('serverOriginDraft'))
      .toMatchObject({ llmModelIdentifier: 'default', llmConfig: { effort: 'high' } })
    expect(wrapper.getComponent({ name: 'ApplicationAgentLaunchProfileEditor' }).props('defaultFolder'))
      .toBe('/data/applications/brief-app/workspace')
    // autobyteus-732 (DEC-012): no status code and no launch-authority grid; a runtime is never shown by its kind.
    expect(wrapper.text()).not.toContain('VALID')
    expect(wrapper.find('[data-testid="application-launch-authority-summary"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('claude_agent_sdk')
  })

  it('uses DELETE for explicit Reset and restores the package-selected view', async () => {
    fetchMock
      .mockResolvedValueOnce(okJson(savedView))
      .mockResolvedValueOnce(okJson(resources))
      .mockResolvedValueOnce(okJson(packageView))

    const wrapper = mount(ApplicationLaunchSetupPanel, {
      props: { applicationId: 'brief-app' },
      global: {
        stubs: {
          ApplicationExecutionResourceSlotEditor: ApplicationExecutionResourceSlotEditorStub,
          ApplicationLinksSection: true,
        },
      },
    })
    await flushPromises()

    await wrapper.get('[data-testid="application-launch-setup-package-reset-draftingTeam"]').trigger('click')
    await flushPromises()

    const [resetUrl, resetInit] = fetchMock.mock.calls[2] as [string, RequestInit]
    expect(resetUrl).toBe(
      'http://127.0.0.1:43123/rest/applications/brief-app/execution-resource-configurations/draftingTeam',
    )
    expect(resetInit.method).toBe('DELETE')
    expect(wrapper.text()).toContain('Package defaults restored.')
    expect(wrapper.find('[data-testid="application-launch-setup-package-reset-draftingTeam"]').exists()).toBe(false)
  })
})
