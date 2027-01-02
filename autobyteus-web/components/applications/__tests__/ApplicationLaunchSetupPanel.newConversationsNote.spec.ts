import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, onMounted } from 'vue'
import { config, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ApplicationLaunchSetupPanel from '../ApplicationLaunchSetupPanel.vue'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import {
  APP_ID, createFakeNode, launchViewFixture, settingsViewFixture, slotViewFixture, tEn, tZh, useEnglishTemplateTexts,
  type FakeNode,
} from '~/test-support/applicationSetupFixtures'

/**
 * autobyteus-86 (REQ-001..REQ-004), autobyteus-98 (REQ-005): Configure says, once and above its agents and teams, which
 * conversations their settings reach. It never depends on the application running or on a change; the "new work" note stays only for the
 * application's own Settings. The real panel and composables run over a fake node, with the real English catalog.
 */

vi.mock('~/composables/useLocalization', async () => {
  const { tEn: translate } = await import('~/test-support/applicationSetupFixtures')
  return { useLocalization: () => ({ t: translate, resolvedLocale: { value: 'en' } }) }
})
// The required-extensions notice (autobyteus-72) has its own specs; here the application requires none.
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

const SENTENCE = 'New conversations start with the runtime, model and folder set here. When you save another runtime or model, the conversations you already have switch to it and continue; an agent that is working is stopped and goes on with the new one. A model you pick in a chat is saved here too. Existing conversations keep their folder.'
const SENTENCE_ZH = '新对话使用此处设置的运行时、模型和文件夹。保存其他运行时或模型后，已有的对话会切换过去并继续；正在工作的智能体会先停止，然后用新的设置继续工作。在聊天中选择的模型也会保存到这里。已有的对话保留各自的文件夹。'
const NEW_WORK_NOTE = "Changes apply to Lead Radar's new work. Agents working now keep their current settings."
const NOTE = '[data-testid="application-new-conversations-note"]'
const WORK_NOTE = '[data-testid="application-running-changes-note"]'
const SLOT = '[data-testid="application-launch-setup-slot"]'

/** A profile editor that reports ready and offers one edit of the model. */
const profileEditorStub = (name: string) => defineComponent({
  name,
  props: ['slotKey', 'name', 'draft', 'baseline', 'teamBaseline', 'leaves', 'savedDraft', 'defaultFolder', 'disabled'],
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

let node: FakeNode

const slots = () => [slotViewFixture('a', 'Slot a'), slotViewFixture('b', 'Slot b', { kind: 'AGENT_TEAM' })]

const mountPanel = async (options: { presentation?: 'page' | 'panel'; views?: ReturnType<typeof slots>; translate?: typeof tEn } = {}) => {
  node = createFakeNode(vi, { launch: launchViewFixture(options.views ?? slots()), settings: settingsViewFixture(true) })
  vi.stubGlobal('fetch', node.fetch)
  const wrapper = mount(ApplicationLaunchSetupPanel, {
    props: { applicationId: APP_ID, presentation: options.presentation ?? 'page' },
    global: {
      ...(options.translate ? { mocks: { $t: options.translate } } : {}),
      stubs: {
        ApplicationLinksSection: true,
        ApplicationAgentLaunchProfileEditor: profileEditorStub('ApplicationAgentLaunchProfileEditor'),
        ApplicationTeamLaunchProfileEditor: profileEditorStub('ApplicationTeamLaunchProfileEditor'),
      },
    },
  })
  await flushPromises()
  return wrapper
}

const setRunning = () => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: { applications: [{ applicationId: APP_ID, state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }], stoppedApplicationIds: [], installedApplicationsRevision: 0, nodeInstanceId: 'node-1' },
})

/** The sentence is there exactly once, in the agents section, right above the first agent or team. */
const expectSentenceAboveTheAgents = (wrapper: Awaited<ReturnType<typeof mountPanel>>) => {
  const notes = wrapper.findAll(NOTE)
  expect(notes).toHaveLength(1)
  expect(notes[0]!.text()).toBe(SENTENCE)
  const section = wrapper.get('[data-testid="application-agents-section"]')
  const children = Array.from(section.element.children)
  const at = children.indexOf(notes[0]!.element)
  expect(at).toBeGreaterThanOrEqual(0)
  expect(children[at + 1]).toBe(wrapper.findAll(SLOT)[0]!.element)
}

describe('ApplicationLaunchSetupPanel: the sentence about new and existing conversations', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.unstubAllGlobals()
  })

  it('shows it once above the first agent or team of an application that is not running and unchanged (AC-001)', async () => {
    for (const presentation of ['page', 'panel'] as const) {
      const wrapper = await mountPanel({ presentation })
      expectSentenceAboveTheAgents(wrapper)
      expect(wrapper.find(WORK_NOTE).exists()).toBe(false)
    }
  })

  it('stays through a change, its Save while it runs and a refused Save, and says nothing about new work (AC-002, AC-003)', async () => {
    setRunning()
    const wrapper = await mountPanel({ presentation: 'panel' })
    expectSentenceAboveTheAgents(wrapper)

    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    expectSentenceAboveTheAgents(wrapper)
    expect(wrapper.find(WORK_NOTE).exists()).toBe(false)
    expect(wrapper.text()).not.toContain('new work')

    node.failNext('PUT /execution-resource-configurations/', 'That model is not offered here.')
    await wrapper.get('[data-testid="application-launch-setup-save-a"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('That model is not offered here.')
    expectSentenceAboveTheAgents(wrapper)

    // While the Save is under way. (A refused Save reads the setup again, so the change is made again.)
    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    const answer = node.fetch.getMockImplementation()!
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    node.fetch.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') await held
      return answer(url, init)
    })
    await wrapper.get('[data-testid="application-launch-setup-save-a"]').trigger('click')
    expect(wrapper.get('[data-testid="application-launch-setup-save-a"]').text()).toBe('Saving…')
    expectSentenceAboveTheAgents(wrapper)
    expect(wrapper.find(WORK_NOTE).exists()).toBe(false)

    release()
    await flushPromises()
    expect(wrapper.text()).toContain('Saved.')
    expectSentenceAboveTheAgents(wrapper)
    expect(wrapper.find(WORK_NOTE).exists()).toBe(false)
  })

  it("keeps the new-work note by the Save of the application's own Settings while it runs, and only there (AC-003)", async () => {
    setRunning()
    const wrapper = await mountPanel({ presentation: 'panel' })

    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    await wrapper.get('#application-configuration-maxLeads').setValue('20')

    const notes = wrapper.findAll(WORK_NOTE)
    expect(notes).toHaveLength(1)
    expect(notes[0]!.text()).toBe(NEW_WORK_NOTE)
    expect(wrapper.get('[data-testid="application-configuration-actions"]').element.contains(notes[0]!.element)).toBe(true)
    expectSentenceAboveTheAgents(wrapper)
  })

  it('shows no sentence for an application with Settings only (AC-006)', async () => {
    const wrapper = await mountPanel({ views: [] })

    expect(wrapper.find('[data-testid="application-configuration-section"]').exists()).toBe(true)
    expect(wrapper.find(NOTE).exists()).toBe(false)
  })

  it('has the approved Simplified Chinese sentence (AC-005)', async () => {
    const wrapper = await mountPanel({ translate: tZh })

    expect(wrapper.get(NOTE).text()).toBe(SENTENCE_ZH)
  })
})
