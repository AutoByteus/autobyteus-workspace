import { computed, defineComponent, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { ApplicationResolvedLaunchBaselineLeaf } from '@autobyteus/application-sdk-contracts'
import ApplicationAgentLaunchProfileEditor from '../ApplicationAgentLaunchProfileEditor.vue'
import type { ApplicationAgentLaunchProfileDraft } from '~/utils/application/applicationLaunchProfile'

/**
 * autobyteus-774 (UC-014, REQ-010): the application's agent on the run settings card. The card itself is stubbed; these
 * cases check what the editor gives it (values, the application's values as the parent, the fields) and what it makes of
 * the card's edits, plus the Folder row and readiness.
 */

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({
    t: (key: string, values?: Record<string, string>) => {
      if (key.endsWith('unavailableModelBeforeEntry')) return `Saved model ${values?.model} is unavailable.`
      if (key.endsWith('requiredModelBeforeEntry')) return `A model is required for ${values?.slot}.`
      return key
    },
  }),
}))

vi.mock('~/components/run-settings/useRunSettingsPresentation', () => ({
  useRunSettingsPresentation: () => ({ schemaOf: () => null }),
}))

vi.mock('~/composables/useRuntimeCurrentModelDescriptor', () => ({
  useRuntimeCurrentModelDescriptor: (_runtime: unknown, identifier: { value: string | null }) => ({
    descriptor: computed(() => identifier.value === 'default' ? { modelIdentifier: 'default' } : null),
    loading: ref(false),
  }),
}))

vi.mock('~/composables/useRuntimeScopedModelSelection', () => ({
  useRuntimeScopedModelSelection: ({ runtimeKind, inheritedRuntimeKind }: {
    runtimeKind: { value: string | null | undefined }
    inheritedRuntimeKind: { value: string | null | undefined }
  }) => ({
    availableProviderGroups: computed(() => [{ provider: { name: 'OpenAI' }, models: [] }]),
    effectiveRuntimeKind: computed(() => runtimeKind.value || inheritedRuntimeKind.value || ''),
    hasModelIdentifier: (value: string) => value === 'gpt-5.6-luna' || value === 'gpt-5.6-sol',
  }),
}))

const RunSettingsCardStub = defineComponent({
  name: 'RunSettingsCard',
  props: ['values', 'fields', 'member', 'locked', 'modelUnavailable', 'testSuffix'],
  emits: ['change', 'reset'],
  template: '<div data-test="card">{{ values.llmModelIdentifier }}</div>',
})
const FolderRowStub = defineComponent({
  name: 'ApplicationFolderRow',
  props: ['modelValue', 'defaultPath', 'disabled'],
  emits: ['update:modelValue'],
  template: '<div />',
})

const baseline = (llmModelIdentifier: string, llmConfig: Record<string, unknown> | null = null): ApplicationResolvedLaunchBaselineLeaf => ({
  memberAddress: null,
  displayName: 'Documentation Writer',
  agentDefinitionId: 'documentation-writer',
  runtimeKind: 'codex_app_server',
  llmModelIdentifier,
  llmConfig,
  provenance: { runtimeKind: null, llmModelIdentifier: null, llmConfig: null },
})

const draft = (fields: Partial<ApplicationAgentLaunchProfileDraft> = {}): ApplicationAgentLaunchProfileDraft => ({
  kind: 'AGENT', runtimeKind: '', llmModelIdentifier: '', workspaceRootPath: '', ...fields,
})

const mountEditor = (props: { draft?: ApplicationAgentLaunchProfileDraft; baseline?: ApplicationResolvedLaunchBaselineLeaf; savedDraft?: ApplicationAgentLaunchProfileDraft | null; disabled?: boolean } = {}) =>
  mount(ApplicationAgentLaunchProfileEditor, {
    props: {
      slotKey: 'writer',
      name: 'Documentation Writer',
      draft: props.draft ?? draft(),
      baseline: props.baseline ?? baseline('gpt-5.6-luna', { reasoning_effort: 'low' }),
      savedDraft: props.savedDraft ?? null,
      defaultFolder: '/data/applications/atlas/workspace',
      disabled: props.disabled ?? false,
    },
    global: { stubs: { RunSettingsCard: RunSettingsCardStub, ApplicationFolderRow: FolderRowStub } },
  })

const lastDraft = (wrapper: ReturnType<typeof mountEditor>) => wrapper.emitted('update:draft')?.at(-1)?.[0]
const lastReadiness = (wrapper: ReturnType<typeof mountEditor>) => wrapper.emitted('readiness-change')?.at(-1)?.[0]

describe('ApplicationAgentLaunchProfileEditor', () => {
  it('shows the application\'s values as following: Model and Thinking only, nothing customized', () => {
    const card = mountEditor().getComponent(RunSettingsCardStub)
    expect(card.props('fields')).toEqual(['model', 'thinking'])
    expect(card.props('values')).toMatchObject({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna', llmConfig: { reasoning_effort: 'low' } })
    expect(card.props('member').customized).toMatchObject({ model: false, thinking: false })
    expect(card.props('locked')).toBeUndefined()
    expect(card.props('testSuffix')).toBe('writer')
  })

  it('reads a saved model equal to the application\'s as following (W4), and a different one as customized', async () => {
    const wrapper = mountEditor({ draft: draft({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna', llmConfig: { reasoning_effort: 'high' } }) })
    const card = wrapper.getComponent(RunSettingsCardStub)
    expect(card.props('member').customized).toMatchObject({ model: false, thinking: true })
    await wrapper.setProps({ draft: draft({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-sol' }) })
    expect(wrapper.getComponent(RunSettingsCardStub).props('member').customized).toMatchObject({ model: true })
    // An own model without its own settings runs with the model's defaults.
    expect(wrapper.getComponent(RunSettingsCardStub).props('values').llmConfig).toBeNull()
  })

  it('stores a Model choice with no model settings (W1), and a Thinking change together with the model (W2)', async () => {
    const wrapper = mountEditor()
    const card = wrapper.getComponent(RunSettingsCardStub)
    card.vm.$emit('change', { field: 'model', choice: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'opus' } })
    expect(lastDraft(wrapper)).toEqual(draft({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'opus' }))

    card.vm.$emit('change', { field: 'thinking', llmConfig: { reasoning_effort: 'high' } })
    expect(lastDraft(wrapper)).toEqual(draft({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna', llmConfig: { reasoning_effort: 'high' } }))
  })

  it('follows the application again when Reset is pressed (W3), keeping the folder', () => {
    const wrapper = mountEditor({ draft: draft({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'opus', llmConfig: null, workspaceRootPath: '/tmp/work' }) })
    wrapper.getComponent(RunSettingsCardStub).vm.$emit('reset', { field: 'model' })
    expect(lastDraft(wrapper)).toEqual(draft({ workspaceRootPath: '/tmp/work' }))
  })

  it('sets the folder through the Folder row, with the application\'s folder as the default', () => {
    const wrapper = mountEditor()
    const row = wrapper.getComponent(FolderRowStub)
    expect(row.props('defaultPath')).toBe('/data/applications/atlas/workspace')
    row.vm.$emit('update:modelValue', '/tmp/custom')
    expect(lastDraft(wrapper)).toEqual(draft({ workspaceRootPath: '/tmp/custom' }))
  })

  it('locks the rows while saving', () => {
    expect(mountEditor({ disabled: true }).getComponent(RunSettingsCardStub).props('locked')).toEqual({ model: true, thinking: true })
  })

  it('is ready with the application\'s model, and with an available own model over an unavailable application model', async () => {
    expect(lastReadiness(mountEditor())).toEqual({ isReady: true, blockingReason: null })
    const own = mountEditor({ draft: draft({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna' }), baseline: baseline('codex:removed-model') })
    expect(lastReadiness(own)).toEqual({ isReady: true, blockingReason: null })
  })

  it('blocks entry on a model the runtime no longer offers, without the card\'s run wording, and never rewrites the draft', () => {
    const stale = 'openai-compatible:provider_alibaba_cloud:deepseek-v4'
    const wrapper = mountEditor({ draft: draft({ runtimeKind: 'codex_app_server', llmModelIdentifier: stale }) })
    expect(wrapper.getComponent(RunSettingsCardStub).props('modelUnavailable')).toBeFalsy()
    expect(wrapper.emitted('update:draft')).toBeUndefined()
    expect(lastReadiness(wrapper)).toEqual({ isReady: false, blockingReason: `Saved model ${stale} is unavailable.` })
  })

  it('blocks entry when neither the application nor the owner sets a model', () => {
    expect(lastReadiness(mountEditor({ baseline: baseline('') }))).toEqual({ isReady: false, blockingReason: 'A model is required for Documentation Writer.' })
  })

  it('accepts the exact saved model as the runtime\'s current model, but not a new arbitrary value', async () => {
    const saved = draft({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'default' })
    const wrapper = mountEditor({ draft: saved, savedDraft: saved })
    expect(lastReadiness(wrapper)).toMatchObject({ isReady: true })
    await wrapper.setProps({ draft: { ...saved, llmModelIdentifier: 'new-hidden-id' } })
    expect(lastReadiness(wrapper)).toMatchObject({ isReady: false })
  })
})
