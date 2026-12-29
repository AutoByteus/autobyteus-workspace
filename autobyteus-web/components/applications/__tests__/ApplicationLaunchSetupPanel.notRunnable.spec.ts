import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, onMounted } from 'vue'
import { config, flushPromises, mount } from '@vue/test-utils'
import type { ApplicationLaunchSlotView } from '@autobyteus/application-sdk-contracts'
import ApplicationLaunchSetupPanel from '../ApplicationLaunchSetupPanel.vue'
import type { ApplicationLaunchSetupGateState } from '~/utils/application/applicationSetupGate'
import {
  APP_ID, createFakeNode, launchViewFixture, settingsViewFixture, slotViewFixture, useEnglishTemplateTexts, type FakeNode,
} from '~/test-support/applicationSetupFixtures'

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

/**
 * The setup page's Agents section when the application cannot run (autobyteus-55 REQ-003, REQ-004, REQ-022; AC-004, AC-023,
 * AC-028, AC-030; autobyteus-68 AC-004, AC-010): the real panel, notice and slot editor over a fake node. Only what is on
 * disk can stop an application here; no runtime is asked, so there is nothing to check again. The agent and team profile
 * editors have their own specs: these stubs report ready and offer one edit.
 */

const GONE_ID = 'deleted-agent-42'
const SERVER_SENTENCE = `Agent definition '${GONE_ID}' was not found.`
const RAW_TEXTS = [GONE_ID, 'was not found', 'SAVED_OVERRIDE_MALFORMED', 'PACKAGE_RESOURCE_UNAVAILABLE', 'HOST_OVERRIDE', 'AGENT · shared', 'AGENT_TEAM · shared', 'codex_app_server']

let node: FakeNode
let gates: ApplicationLaunchSetupGateState[]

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
const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }

const mountPanel = async (launch: ReturnType<typeof launchViewFixture>, options: { presentation?: 'page' | 'panel'; keySet?: boolean } = {}) => {
  node = createFakeNode(vi, { launch, settings: settingsViewFixture(options.keySet ?? true) })
  vi.stubGlobal('fetch', node.fetch)
  gates = []
  const wrapper = mount(ApplicationLaunchSetupPanel, {
    props: { applicationId: APP_ID, presentation: options.presentation ?? 'page', onSetupStateChange: (state: ApplicationLaunchSetupGateState) => gates.push(state) },
    global: { stubs: { NuxtLink, ApplicationAgentLaunchProfileEditor: profileEditorStub('ApplicationAgentLaunchProfileEditor'), ApplicationTeamLaunchProfileEditor: profileEditorStub('ApplicationTeamLaunchProfileEditor') } },
    attachTo: document.body,
  })
  await flushPromises()
  return wrapper
}

const lastGate = () => gates.at(-1)!
const NOTICE = '[data-testid="application-launch-readiness-notice"]'
const PROBLEM = '[data-testid="application-launch-readiness-problem"]'
const expectNoRawText = (text: string) => {
  for (const raw of RAW_TEXTS) expect(text, `the page shows "${raw}"`).not.toContain(raw)
}
/** An agent whose saved choice the node can no longer read, as the launch view returns it. */
const unreadableSave = (slotKey = 'a', name = 'Lead finder') => ({
  ...slotViewFixture(slotKey, name, {
    issues: [{ severity: 'blocking', scope: 'HOST_OVERRIDE', code: 'SAVED_OVERRIDE_MALFORMED', slotKey, memberAddress: null, message: SERVER_SENTENCE }],
  }),
  savedOverride: { slotKey, launchOverride: { kind: 'AGENT', llmModelIdentifier: 'gpt-5' } },
  savedOverrideState: 'INVALID',
  effectiveConfiguration: null,
  canResetToPackageDefaults: true,
}) as unknown as ApplicationLaunchSlotView
const runnable = (...slotKeys: string[]) => launchViewFixture(slotKeys.map((slotKey) => slotViewFixture(slotKey, `Slot ${slotKey}`)))

describe('the Agents section of an application that cannot run', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('shows one plain notice above the sentence and the first agent, with no raw issue box', async () => {
    const wrapper = await mountPanel(launchViewFixture([unreadableSave()]))

    const section = wrapper.get('[data-testid="application-agents-section"]')
    // autobyteus-774: the section has no title.
    expect(section.element.children[0]!.getAttribute('data-testid')).toBe('application-launch-readiness-notice')
    // autobyteus-86 (REQ-001): the sentence about conversations sits between the notice and the first agent.
    expect(section.element.children[1]!.getAttribute('data-testid')).toBe('application-new-conversations-note')
    expect(section.element.children[2]!.getAttribute('data-testid')).toBe('application-launch-setup-slot')
    expect(wrapper.get('[data-testid="application-launch-readiness-title"]').text()).toBe("Lead Radar can't run yet")
    expect(wrapper.find('[data-testid="application-launch-slot-issues"]').exists()).toBe(false)
    expectNoRawText(wrapper.text())
  })

  it('has a line for each agent whose saved choice no longer works, and one fix', async () => {
    const wrapper = await mountPanel(launchViewFixture([unreadableSave(), unreadableSave('b', 'Brief writer')]))

    expect(wrapper.findAll(PROBLEM).map((row) => row.text())).toEqual([
      'Your saved choice for Lead finder no longer works with this version of Lead Radar.',
      'Your saved choice for Brief writer no longer works with this version of Lead Radar.',
    ])
    expect(wrapper.findAll('[data-fix="SAVED"]')).toHaveLength(1)
  })

  it('shows no notice and opens the gate when the application can run', async () => {
    const wrapper = await mountPanel(runnable('a'))

    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(lastGate()).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
    expect(node.requests().filter((request) => request === 'GET /execution-resource-configurations')).toHaveLength(1)
  })

  it('shows the same notice in the Configure panel of an entered application, with nothing to check again (AC-030)', async () => {
    const wrapper = await mountPanel(launchViewFixture([unreadableSave()]), { presentation: 'panel' })

    expect(wrapper.get('[data-testid="application-launch-setup-panel"]').attributes('data-presentation')).toBe('panel')
    expect(wrapper.get('[data-testid="application-launch-readiness-title"]').text()).toBe("Lead Radar can't run yet")
    expect(wrapper.get(NOTICE).find('button').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Check again')
  })

  it('follows a Save: a choice that is read removes the notice and opens the gate', async () => {
    const wrapper = await mountPanel(launchViewFixture([unreadableSave()]))
    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    expect(lastGate().blockingReason).toBe('Save or cancel your changes first.')

    node.setLaunchView(runnable('a'))
    await wrapper.get('[data-testid="application-launch-setup-save-a"]').trigger('click')
    await flushPromises()

    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(lastGate()).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })
})

describe('an agent the node cannot read, or a saved setup it cannot read (autobyteus-55 REQ-022, AC-028; autobyteus-774)', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('says a saved setup that no longer works once, in plain words, with Reset to defaults and the reason under Enter', async () => {
    const wrapper = await mountPanel(launchViewFixture([unreadableSave()]))

    expect(wrapper.get('[data-testid="application-slot-resource"]').text()).toContain('Lead finder')
    expect(wrapper.get('[data-testid="application-launch-readiness-problem"]').text())
      .toBe('Your saved choice for Lead finder no longer works with this version of Lead Radar.')
    expect(wrapper.get('[data-fix="SAVED"]').text()).toBe('Press Reset to defaults, or choose again and press Save.')
    expect(wrapper.get('[data-testid="application-launch-setup-package-reset-a"]').text()).toBe('Reset to defaults')
    expect(lastGate().blockingReason).toBe("Can't run yet: the saved choice no longer works.")
    expectNoRawText(wrapper.text())
  })

  it('keeps the page plain when the user edits that agent', async () => {
    const wrapper = await mountPanel(launchViewFixture([unreadableSave()]))
    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')

    expectNoRawText(wrapper.text())
    expect(lastGate().blockingReason).toBe('Save or cancel your changes first.')
  })

  it('names an agent the node cannot read by its id, with no settings to change and no server sentence', async () => {
    const view = {
      ...slotViewFixture('a', 'a-agent', {
        issues: [{ severity: 'blocking', scope: 'PACKAGE', code: 'PACKAGE_RESOURCE_UNAVAILABLE', slotKey: 'a', memberAddress: null, message: SERVER_SENTENCE }] as never,
      }),
      packageBaseline: null,
      effectiveConfiguration: null,
    } as unknown as ApplicationLaunchSlotView
    const wrapper = await mountPanel(launchViewFixture([view]))

    expect(wrapper.get('[data-testid="application-slot-resource"]').text()).toContain('a-agent')
    expect(wrapper.find('[data-testid="edit-model-a"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="application-launch-setup-save-a"]').exists()).toBe(false)
    expect(lastGate().isLaunchReady).toBe(false)
    expectNoRawText(wrapper.text())
  })
})
