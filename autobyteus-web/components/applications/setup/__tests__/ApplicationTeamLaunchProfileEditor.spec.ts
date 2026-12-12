import { defineComponent } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ApplicationResolvedLaunchBaselineLeaf,
  ApplicationResolvedTeamLaunchBaselineScope,
  ApplicationTeamLaunchOverride,
} from '@autobyteus/application-sdk-contracts'
import ApplicationTeamLaunchProfileEditor from '../ApplicationTeamLaunchProfileEditor.vue'
import ApplicationExecutionResourceSlotEditor from '../ApplicationExecutionResourceSlotEditor.vue'
import { slotViewFixture } from '~/test-support/applicationSetupFixtures'
import {
  buildDraftFromView,
  buildLaunchProfile,
  type ApplicationTeamLaunchProfileDraft,
} from '~/utils/application/applicationLaunchProfile'
import type { RunMemberNode } from '~/utils/runSettings/runMemberTree'

/**
 * autobyteus-774 (UC-014, REQ-010, design W1–W6 and Design Walk (a)–(c)): the application's team on the run settings
 * card, with its members as run settings member rows. The card and the members list are stubbed; these cases check the
 * parents the editor gives them and what it makes of their edits, through to the saved `launchOverride`.
 */

const { loadRuntimeProviderGroupsForSelectionMock, loadRuntimeCurrentModelDescriptorsMock } = vi.hoisted(() => ({
  loadRuntimeProviderGroupsForSelectionMock: vi.fn(async (runtimeKind: string) => ([
    { provider: { name: runtimeKind }, models: runtimeKind === 'claude_agent_sdk'
      ? [{ modelIdentifier: 'claude-sonnet' }]
      : [{ modelIdentifier: 'gpt-5.6-luna' }, { modelIdentifier: 'gpt-5.6-sol' }, { modelIdentifier: 'gpt-5.6-terra' }] },
  ])),
  loadRuntimeCurrentModelDescriptorsMock: vi.fn(async () => ({})),
}))
vi.mock('~/composables/useRuntimeCurrentModelDescriptor', () => ({ loadRuntimeCurrentModelDescriptors: loadRuntimeCurrentModelDescriptorsMock }))
vi.mock('~/composables/useRuntimeScopedModelSelection', () => ({ loadRuntimeProviderGroupsForSelection: loadRuntimeProviderGroupsForSelectionMock }))
vi.mock('~/composables/useLocalization', () => ({ useLocalization: () => ({ t: (key: string) => key }) }))
vi.mock('~/components/run-settings/useRunSettingsPresentation', () => ({ useRunSettingsPresentation: () => ({ schemaOf: () => null }) }))

const RunSettingsCardStub = defineComponent({
  name: 'RunSettingsCard',
  props: ['values', 'fields', 'member', 'locked', 'testSuffix'],
  emits: ['change', 'reset'],
  template: '<div />',
})
const RunMembersSectionStub = defineComponent({
  name: 'RunMembersSection',
  props: { nodes: Array, title: String, readOnly: Boolean, narrowFullWidth: Boolean },
  emits: ['change', 'reset', 'reset-all'],
  template: '<div />',
})
const FolderRowStub = defineComponent({
  name: 'ApplicationFolderRow',
  props: ['modelValue', 'defaultPath', 'disabled'],
  emits: ['update:modelValue'],
  template: '<div />',
})
const stubs = { RunSettingsCard: RunSettingsCardStub, RunMembersSection: RunMembersSectionStub, ApplicationFolderRow: FolderRowStub }

const RUNTIME = 'codex_app_server'
const LUNA = 'gpt-5.6-luna'
const SOL = 'gpt-5.6-sol'
const TERRA = 'gpt-5.6-terra'
const HIGH = { reasoning_effort: 'high' }

const leaf = (memberAddress: string, model = LUNA, runtimeKind = RUNTIME): ApplicationResolvedLaunchBaselineLeaf => ({
  memberAddress,
  displayName: memberAddress.slice(1),
  agentDefinitionId: `bundle-agent__${memberAddress.slice(1)}`,
  runtimeKind,
  llmModelIdentifier: model,
  llmConfig: null,
  provenance: { runtimeKind: null, llmModelIdentifier: null, llmConfig: null },
})
const teamScope = (model = LUNA, runtimeKind = RUNTIME): ApplicationResolvedTeamLaunchBaselineScope => ({
  teamAddress: '/', displayName: 'Brief Studio team', teamDefinitionId: 'brief-studio-team',
  runtimeKind, llmModelIdentifier: model, llmConfig: null,
  provenance: { runtimeKind: null, llmModelIdentifier: null, llmConfig: null },
})

/** The draft as the panel builds it: from the saved row (or none) and the team's members as they are now. */
const draftFor = (leaves: ApplicationResolvedLaunchBaselineLeaf[], saved: ApplicationTeamLaunchOverride | null = null): ApplicationTeamLaunchProfileDraft => {
  const view = slotViewFixture('team', 'Brief Studio team', { kind: 'AGENT_TEAM' })
  return buildDraftFromView({
    ...view,
    packageBaseline: { ...view.packageBaseline!, leaves },
    savedOverride: saved ? { slotKey: 'team', launchOverride: saved } : null,
  }) as ApplicationTeamLaunchProfileDraft
}

const mountEditor = (input: { leaves: ApplicationResolvedLaunchBaselineLeaf[]; team?: ApplicationResolvedTeamLaunchBaselineScope; draft?: ApplicationTeamLaunchProfileDraft; savedDraft?: ApplicationTeamLaunchProfileDraft | null; disabled?: boolean }) =>
  mount(ApplicationTeamLaunchProfileEditor, {
    props: {
      slotKey: 'team',
      name: 'Brief Studio team',
      draft: input.draft ?? draftFor(input.leaves),
      teamBaseline: input.team ?? teamScope(),
      leaves: input.leaves,
      savedDraft: input.savedDraft ?? null,
      defaultFolder: '/data/applications/brief-studio/workspace',
      disabled: input.disabled ?? false,
    },
    global: { stubs },
  })
type Editor = ReturnType<typeof mountEditor>

/** Feeds each emitted draft back, as the panel does. */
const followDrafts = (wrapper: Editor) => {
  const sync = async () => {
    const next = wrapper.emitted('update:draft')?.at(-1)?.[0] as ApplicationTeamLaunchProfileDraft | undefined
    if (next) await wrapper.setProps({ draft: next })
  }
  return {
    team: () => wrapper.getComponent(RunSettingsCardStub),
    members: () => wrapper.getComponent(RunMembersSectionStub),
    node: (key: string) => (wrapper.getComponent(RunMembersSectionStub).props('nodes') as RunMemberNode[]).find((node) => node.key === key)!,
    draft: () => wrapper.props('draft') as ApplicationTeamLaunchProfileDraft,
    teamChange: async (change: unknown) => { wrapper.getComponent(RunSettingsCardStub).vm.$emit('change', change); await sync() },
    teamReset: async (reset: unknown) => { wrapper.getComponent(RunSettingsCardStub).vm.$emit('reset', reset); await sync() },
    memberChange: async (key: string, change: unknown) => { wrapper.getComponent(RunMembersSectionStub).vm.$emit('change', key, change); await sync() },
    memberReset: async (key: string, reset: unknown) => { wrapper.getComponent(RunMembersSectionStub).vm.$emit('reset', key, reset); await sync() },
    resetAll: async () => { wrapper.getComponent(RunMembersSectionStub).vm.$emit('reset-all'); await sync() },
  }
}

const lastReadiness = (wrapper: Editor) => wrapper.emitted('readiness-change')?.at(-1)?.[0]

describe('ApplicationTeamLaunchProfileEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the team on the card and each member following the application, under "Members"', async () => {
    const wrapper = mountEditor({ leaves: [leaf('/researcher'), leaf('/writer')] })
    await flushPromises()
    const ui = followDrafts(wrapper)
    expect(ui.team().props()).toMatchObject({ fields: ['model', 'thinking'], testSuffix: 'team' })
    expect(ui.team().props('values')).toMatchObject({ runtimeKind: RUNTIME, llmModelIdentifier: LUNA })
    // The template's `$t` (tests/setup/localization.ts) turns `runSettings.members.title` into a word.
    expect(ui.members().props('title')).toBe('Title')
    expect((ui.members().props('nodes') as RunMemberNode[]).map((node) => [node.key, node.name, node.values.llmModelIdentifier, node.customized.model]))
      .toEqual([['/researcher', 'researcher', LUNA, false], ['/writer', 'writer', LUNA, false]])
    expect(wrapper.getComponent(FolderRowStub).props('defaultPath')).toBe('/data/applications/brief-studio/workspace')
    expect(lastReadiness(wrapper)).toEqual({ isReady: true, blockingReason: null })
    expect(buildLaunchProfile(ui.draft())).toBeNull()
  })

  it('walk (a): Thinking on a member, then a new team model: the member follows and only the team is saved (W2, W5, W6)', async () => {
    const ui = followDrafts(mountEditor({ leaves: [leaf('/researcher'), leaf('/writer')] }))
    await ui.memberChange('/writer', { field: 'thinking', llmConfig: HIGH })
    expect(ui.draft().memberProfiles.find((member) => member.memberAddress === '/writer')).toMatchObject({ runtimeKind: RUNTIME, llmModelIdentifier: LUNA, llmConfig: HIGH })
    expect(ui.node('/writer').customized).toMatchObject({ model: false, thinking: true })

    await ui.teamChange({ field: 'model', choice: { runtimeKind: RUNTIME, llmModelIdentifier: SOL } })
    expect(ui.node('/writer').values).toMatchObject({ llmModelIdentifier: SOL, llmConfig: null })
    expect(buildLaunchProfile(ui.draft())).toEqual({
      kind: 'AGENT_TEAM', defaults: { llmModelIdentifier: SOL, runtimeKind: RUNTIME }, memberProfiles: [],
    })
  })

  it('walk (b): the same after reopening a saved member Thinking: shown as following the model, then it follows the new team model', async () => {
    const leaves = [leaf('/researcher'), leaf('/writer')]
    const saved: ApplicationTeamLaunchOverride = {
      kind: 'AGENT_TEAM', defaults: null,
      memberProfiles: [{ memberAddress: '/writer', displayName: 'writer', agentDefinitionId: 'bundle-agent__writer', runtimeKind: RUNTIME, llmModelIdentifier: LUNA, llmConfig: HIGH }],
    }
    const ui = followDrafts(mountEditor({ leaves, draft: draftFor(leaves, saved), savedDraft: draftFor(leaves, saved) }))
    expect(ui.node('/writer').customized).toMatchObject({ model: false, thinking: true })
    await ui.teamChange({ field: 'model', choice: { runtimeKind: RUNTIME, llmModelIdentifier: SOL } })
    expect(buildLaunchProfile(ui.draft())).toEqual({
      kind: 'AGENT_TEAM', defaults: { llmModelIdentifier: SOL, runtimeKind: RUNTIME }, memberProfiles: [],
    })
  })

  it('walk (c): after an update moves the application to another model, a saved member model shows as its own, and Reset follows the new one', async () => {
    const leaves = [leaf('/researcher', TERRA), leaf('/writer', TERRA)]
    const saved: ApplicationTeamLaunchOverride = {
      kind: 'AGENT_TEAM', defaults: null,
      memberProfiles: [{ memberAddress: '/writer', displayName: 'writer', agentDefinitionId: 'bundle-agent__writer', runtimeKind: RUNTIME, llmModelIdentifier: LUNA, llmConfig: HIGH }],
    }
    const wrapper = mountEditor({ leaves, team: teamScope(TERRA), draft: draftFor(leaves, saved), savedDraft: draftFor(leaves, saved) })
    await flushPromises()
    const ui = followDrafts(wrapper)
    expect(ui.node('/writer').values).toMatchObject({ llmModelIdentifier: LUNA, llmConfig: HIGH })
    expect(ui.node('/writer').customized.model).toBe(true)
    expect(ui.node('/researcher').values.llmModelIdentifier).toBe(TERRA)
    expect(wrapper.emitted('update:draft')).toBeUndefined()
    expect(lastReadiness(wrapper)).toEqual({ isReady: true, blockingReason: null })

    await ui.memberReset('/writer', { field: 'model' })
    expect(ui.node('/writer').values).toMatchObject({ llmModelIdentifier: TERRA, llmConfig: null })
    expect(buildLaunchProfile(ui.draft())).toBeNull()
  })

  it('keeps a member on a model of its own when the team model changes, and keeps member Thinking on a team Thinking change', async () => {
    const ui = followDrafts(mountEditor({ leaves: [leaf('/researcher'), leaf('/writer')] }))
    await ui.memberChange('/researcher', { field: 'model', choice: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-sonnet' } })
    await ui.memberChange('/writer', { field: 'thinking', llmConfig: HIGH })
    await ui.teamChange({ field: 'thinking', llmConfig: { reasoning_effort: 'low' } })
    expect(ui.node('/writer').values.llmConfig).toEqual(HIGH)

    await ui.teamChange({ field: 'model', choice: { runtimeKind: RUNTIME, llmModelIdentifier: SOL } })
    expect(ui.node('/researcher').values).toMatchObject({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-sonnet' })
    expect(buildLaunchProfile(ui.draft())).toEqual({
      kind: 'AGENT_TEAM',
      defaults: { llmModelIdentifier: SOL, runtimeKind: RUNTIME },
      memberProfiles: [{ memberAddress: '/researcher', displayName: 'researcher', agentDefinitionId: 'bundle-agent__researcher', llmModelIdentifier: 'claude-sonnet', runtimeKind: 'claude_agent_sdk' }],
    })
  })

  it('Reset all puts every member back on the team, and the team Reset follows the application again', async () => {
    const ui = followDrafts(mountEditor({ leaves: [leaf('/researcher'), leaf('/writer')] }))
    await ui.teamChange({ field: 'model', choice: { runtimeKind: RUNTIME, llmModelIdentifier: SOL } })
    await ui.memberChange('/writer', { field: 'model', choice: { runtimeKind: RUNTIME, llmModelIdentifier: TERRA } })
    await ui.resetAll()
    expect(ui.node('/writer').values.llmModelIdentifier).toBe(SOL)
    await ui.teamReset({ field: 'all' })
    expect(buildLaunchProfile(ui.draft())).toBeNull()
  })

  it('locks the card and the members while saving', () => {
    const wrapper = mountEditor({ leaves: [leaf('/writer')], disabled: true })
    expect(wrapper.getComponent(RunSettingsCardStub).props('locked')).toEqual({ model: true, thinking: true })
    expect(wrapper.getComponent(RunMembersSectionStub).props('readOnly')).toBe(true)
  })

  it('asks the members list for full-width member rows below 640 px (CR-003; other run settings keep the indent)', () => {
    const wrapper = mountEditor({ leaves: [leaf('/writer')] })
    expect(wrapper.getComponent(RunMembersSectionStub).props('narrowFullWidth')).toBe(true)
  })

  it('says in the window\'s language that the models could not be checked when a runtime\'s model list cannot be read (CR-002)', async () => {
    loadRuntimeProviderGroupsForSelectionMock.mockRejectedValueOnce(new Error('network down'))
    const wrapper = mountEditor({ leaves: [leaf('/writer')] })
    await flushPromises()
    expect(lastReadiness(wrapper)).toEqual({
      isReady: false,
      blockingReason: 'applications.components.applications.ApplicationLaunchSetupPanel.modelsNotVerified',
    })
  })

  it('is ready with members on different runtimes, reading each runtime\'s models', async () => {
    const wrapper = mountEditor({ leaves: [leaf('/researcher'), leaf('/writer', 'claude-sonnet', 'claude_agent_sdk')] })
    await flushPromises()
    expect(loadRuntimeProviderGroupsForSelectionMock).toHaveBeenCalledWith(RUNTIME)
    expect(loadRuntimeProviderGroupsForSelectionMock).toHaveBeenCalledWith('claude_agent_sdk')
    expect(lastReadiness(wrapper)).toEqual({ isReady: true, blockingReason: null })
  })

  it('accepts the application\'s exact current model that the runtime does not list, but not a member model it does not offer', async () => {
    loadRuntimeCurrentModelDescriptorsMock.mockResolvedValue({ default: { modelIdentifier: 'default', name: 'Opus current' } } as never)
    const leaves = [leaf('/writer', 'default', 'claude_agent_sdk')]
    const wrapper = mountEditor({ leaves, team: teamScope('default', 'claude_agent_sdk') })
    await flushPromises()
    expect(loadRuntimeCurrentModelDescriptorsMock).toHaveBeenCalledWith('claude_agent_sdk', ['default'])
    expect(lastReadiness(wrapper)).toEqual({ isReady: true, blockingReason: null })

    loadRuntimeCurrentModelDescriptorsMock.mockResolvedValue({})
    const ui = followDrafts(wrapper)
    await ui.memberChange('/writer', { field: 'model', choice: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'retired-model' } })
    await flushPromises()
    expect(lastReadiness(wrapper)).toMatchObject({ isReady: false })
  })
})

describe('ApplicationExecutionResourceSlotEditor', () => {
  const mountSlot = (view: ReturnType<typeof slotViewFixture>) => mount(ApplicationExecutionResourceSlotEditor, {
    props: { view, draft: buildDraftFromView(view), defaultFolder: null },
    global: { stubs },
  })

  it('names the team once, by its own name with its initials, and sets it up with the root team scope', async () => {
    const view = slotViewFixture('team', 'Product Review Team', { kind: 'AGENT_TEAM' })
    const wrapper = mountSlot(view)
    await flushPromises()
    const heading = wrapper.get('[data-testid="application-slot-resource"]')
    expect(heading.text()).toContain('PR')
    expect(heading.text()).toContain('Product Review Team')
    expect(heading.get('.sr-only').text()).toContain('teamLabel')
    const editor = wrapper.getComponent(ApplicationTeamLaunchProfileEditor)
    expect(editor.props('name')).toBe('Product Review Team')
    expect(editor.props('teamBaseline')).toMatchObject({ teamAddress: '/' })
    expect(wrapper.text()).not.toMatch(/chooser|comesWithApp|useAppTeam/)
  })

  it('shows only the name when the node cannot read the agent or team, and is not ready', () => {
    const view = { ...slotViewFixture('writer', 'writer-agent'), packageBaseline: null }
    const wrapper = mountSlot(view)
    expect(wrapper.get('[data-testid="application-slot-resource"]').text()).toContain('writer-agent')
    expect(wrapper.findComponent({ name: 'ApplicationAgentLaunchProfileEditor' }).exists()).toBe(false)
    expect(wrapper.emitted('readiness-change')?.at(-1)?.[0]).toEqual({ isReady: false, blockingReason: null })
  })
})
