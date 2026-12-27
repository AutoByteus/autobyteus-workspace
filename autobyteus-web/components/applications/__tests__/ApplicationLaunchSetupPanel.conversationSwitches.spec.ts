import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, onMounted } from 'vue'
import { config, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import type { ApplicationConversationSwitches } from '@autobyteus/agent-presentation-contracts'
import ApplicationLaunchSetupPanel from '../ApplicationLaunchSetupPanel.vue'
import {
  APP_ID, createFakeNode, launchViewFixture, settingsViewFixture, slotViewFixture, tEn, tZh, useEnglishTemplateTexts,
  type FakeNode,
} from '~/test-support/applicationSetupFixtures'

/**
 * autobyteus-98 (REQ-006, AC-010): after Save and Reset, Configure says at the agent or team what happened to the
 * conversations already there, in English and Simplified Chinese. A failed switch is not shown as a success.
 */

const locale = vi.hoisted(() => ({ zh: false }))
vi.mock('~/composables/useLocalization', async () => {
  const fixtures = await import('~/test-support/applicationSetupFixtures')
  return {
    useLocalization: () => ({
      t: (key: string, params?: Record<string, string | number>) => (locale.zh ? fixtures.tZh : fixtures.tEn)(key, params),
      resolvedLocale: { value: 'en' },
    }),
  }
})
vi.mock('~/composables/useApplicationRequiredExtensions', () => ({
  useApplicationRequiredExtensions: () => ({ extensions: [], checking: false, checkFailed: false, checkAgain: vi.fn() }),
}))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ isEmbeddedWindow: true, getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))
vi.mock('~/stores/applicationStore', () => ({
  useApplicationStore: () => ({ getCatalogEntryById: () => ({ name: 'Lead Radar' }) }),
}))

useEnglishTemplateTexts({ beforeAll, afterAll }, config as never)

const ProfileEditorStub = defineComponent({
  props: ['slotKey', 'draft'],
  emits: ['update:draft', 'readiness-change'],
  setup(props, { emit }) {
    onMounted(() => emit('readiness-change', { isReady: true, blockingReason: null }))
    return () => h('button', {
      type: 'button',
      'data-testid': `edit-model-${props.slotKey as string}`,
      onClick: () => emit('update:draft', { ...(props.draft as object), llmModelIdentifier: 'claude-sonnet' }),
    }, 'edit')
  },
})

const MESSAGE = '[data-testid="application-launch-setup-message-a"]'
let node: FakeNode

const mountPanel = async () => {
  node = createFakeNode(vi, {
    launch: launchViewFixture([{ ...slotViewFixture('a', 'Slot a'), canResetToPackageDefaults: true }]),
    settings: settingsViewFixture(true),
  })
  vi.stubGlobal('fetch', node.fetch)
  const wrapper = mount(ApplicationLaunchSetupPanel, {
    props: { applicationId: APP_ID, presentation: 'panel' },
    global: {
      mocks: { $t: (key: string, params?: Record<string, string | number>) => (locale.zh ? tZh : tEn)(key, params) },
      stubs: { ApplicationLinksSection: true, ApplicationAgentLaunchProfileEditor: ProfileEditorStub },
    },
  })
  await flushPromises()
  return wrapper
}

const save = async (wrapper: Awaited<ReturnType<typeof mountPanel>>, switches: ApplicationConversationSwitches) => {
  node.setConversationSwitches(switches)
  await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
  await wrapper.get('[data-testid="application-launch-setup-save-a"]').trigger('click')
  await flushPromises()
  return wrapper.get(MESSAGE)
}

const SOME: ApplicationConversationSwitches = {
  switched: 2, notStarted: [], notSwitched: [{ count: 1, reason: 'its run could not be stopped.' }],
}

describe('ApplicationLaunchSetupPanel: what a Save or Reset did to the conversations', () => {
  beforeEach(() => {
    locale.zh = false
    setActivePinia(createPinia())
    vi.unstubAllGlobals()
  })

  it('says "Saved." alone with no conversations, then counts them, one and several', async () => {
    const wrapper = await mountPanel()
    let message = await save(wrapper, { switched: 0, notStarted: [], notSwitched: [] })
    expect(message.text()).toBe('Saved.')
    expect(message.classes()).toContain('text-emerald-700')

    message = await save(wrapper, { switched: 1, notStarted: [], notSwitched: [] })
    expect(message.text()).toBe('Saved. 1 conversation switched.')
    expect(message.classes()).toContain('text-emerald-700')
  })

  it('names a failed switch with its reason, and not in the success colour', async () => {
    const wrapper = await mountPanel()
    const message = await save(wrapper, SOME)
    expect(message.text()).toBe('Saved. 2 conversations switched. '
      + '1 conversation could not switch: its run could not be stopped. Choose the model in its chat to try again.')
    expect(message.classes()).toContain('text-amber-700')
    expect(message.classes()).not.toContain('text-emerald-700')
    // The Save itself succeeded: entry is not blocked by it.
    expect(wrapper.emitted('setup-state-change')!.at(-1)![0]).not.toMatchObject({ phase: 'error' })
  })

  // The launch is saved for these; only their new runtime is down (DEC-011).
  it('names a new runtime that did not start, apart from the switches that did', async () => {
    const wrapper = await mountPanel()
    let message = await save(wrapper, { switched: 1, notStarted: [{ count: 1, reason: 'Claude is not signed in.' }], notSwitched: [] })
    expect(message.text()).toBe('Saved. 1 conversation switched. 1 conversation switched, but the new runtime could not start: '
      + 'Claude is not signed in. It tries again with its next message.')
    expect(message.classes()).toContain('text-amber-700')
    expect(message.classes()).not.toContain('text-emerald-700')

    message = await save(wrapper, { switched: 0, notStarted: [{ count: 2, reason: 'no runtime' }], notSwitched: [] })
    expect(message.text()).toBe('Saved. 2 conversations switched, but the new runtime could not start: no runtime. '
      + 'They try again with their next message.')
  })

  it('says it after Reset to defaults', async () => {
    const wrapper = await mountPanel()
    node.setConversationSwitches({ switched: 3, notStarted: [], notSwitched: [{ count: 2, reason: 'no runtime' }] })
    await wrapper.get('[data-testid="application-launch-setup-package-reset-a"]').trigger('click')
    await flushPromises()
    expect(wrapper.get(MESSAGE).text()).toBe('Defaults restored. 3 conversations switched. '
      + '2 conversations could not switch: no runtime. Choose the model in their chat to try again.')
  })

  it('has the Simplified Chinese texts, without a space after a full stop', async () => {
    locale.zh = true
    const wrapper = await mountPanel()
    const message = await save(wrapper, SOME)
    expect(message.text()).toBe('已保存。2 个对话已切换。'
      + '1 个对话无法切换：its run could not be stopped。可在对话中重新选择模型再试。')
  })
})
