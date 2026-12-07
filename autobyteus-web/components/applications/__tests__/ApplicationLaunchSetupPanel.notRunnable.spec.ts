import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as vue from 'vue'
import { defineComponent, h, onMounted } from 'vue'
import { config, flushPromises, mount } from '@vue/test-utils'
import type { ApplicationLaunchSlotView } from '@autobyteus/application-sdk-contracts'
import ApplicationLaunchSetupPanel from '../ApplicationLaunchSetupPanel.vue'
import type { ApplicationLaunchSetupGateState } from '~/utils/application/applicationSetupGate'
import {
  APP_ID, REST, createFakeAgentRuntimes, createFakeNode, launchViewFixture, settingsViewFixture, signedOutIssue, slotViewFixture, tEn,
  useEnglishTemplateTexts, type FakeNode,
} from '~/test-support/applicationSetupFixtures'

vi.mock('~/composables/useLocalization', async () => {
  const { tEn: translate } = await import('~/test-support/applicationSetupFixtures')
  return { useLocalization: () => ({ t: translate, resolvedLocale: { value: 'en' } }) }
})
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))
vi.mock('~/stores/applicationStore', () => ({
  useApplicationStore: () => ({ getCatalogEntryById: () => ({ name: 'Lead Radar' }) }),
}))
const runtimes = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import('~/test-support/applicationSetupFixtures').createFakeAgentRuntimes> }))
vi.mock('~/composables/settings/useAgentRuntimes', () => ({ useAgentRuntimes: () => runtimes.fake!.state }))

useEnglishTemplateTexts({ beforeAll, afterAll }, config as never)

/**
 * The setup page's Agents section when the application cannot run (autobyteus-55 REQ-003..REQ-006, REQ-022; AC-004, AC-005,
 * AC-023, AC-028..AC-030): the real panel, notice, sign-in fix and slot editor over a fake node. The agent and team profile
 * editors have their own specs: these stubs report ready and offer one edit.
 */

const GONE_ID = 'deleted-agent-42'
const GHOST_ID = 'ghost-agent-7'
const SERVER_SENTENCE = `Agent definition '${GONE_ID}' was not found.`
const SIGNED_OUT_SENTENCE = 'Codex App Server authentication is unavailable: no logged-in account.'
const RAW_TEXTS = [GONE_ID, GHOST_ID, 'was not found', SIGNED_OUT_SENTENCE, 'SAVED_RESOURCE_UNAVAILABLE', 'RUNTIME_AUTHENTICATION_UNAVAILABLE', 'HOST_OVERRIDE', 'HOST_CAPABILITY', 'AGENT · shared', 'AGENT_TEAM · shared', 'codex_app_server']

let node: FakeNode
let gates: ApplicationLaunchSetupGateState[]

const profileEditorStub = (name: string) => defineComponent({
  name,
  props: ['slot', 'inheritedProfiles', 'inheritedProfile', 'draft', 'serverOriginDraft', 'defaultFolder', 'disabled', 'preserveInvalidSavedOverride', 'choiceUnavailable'],
  emits: ['update:draft', 'readiness-change'],
  setup(props, { emit }) {
    onMounted(() => emit('readiness-change', { isReady: true, blockingReason: null, hasEffectiveResource: true }))
    return () => h('button', {
      type: 'button',
      'data-testid': `edit-model-${(props.slot as { slotKey: string }).slotKey}`,
      onClick: () => emit('update:draft', { ...(props.draft as object), llmModelIdentifier: 'claude-sonnet' }),
    }, 'edit')
  },
})
const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }

const mountPanel = async (launch: ReturnType<typeof launchViewFixture>, options: { presentation?: 'page' | 'panel'; keySet?: boolean; resources?: unknown[] } = {}) => {
  node = createFakeNode(vi, { launch, settings: settingsViewFixture(options.keySet ?? true) })
  node.setResources(options.resources ?? [])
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
const CHECK_AGAIN = '[data-testid="application-launch-readiness-check-again"]'
const expectNoRawText = (text: string) => {
  for (const raw of RAW_TEXTS) expect(text, `the page shows "${raw}"`).not.toContain(raw)
}
const signedOut = (...slotKeys: string[]) => launchViewFixture(slotKeys.map((slotKey) => slotViewFixture(slotKey, `Slot ${slotKey}`, { issues: [signedOutIssue(slotKey)] })))
const runnable = (...slotKeys: string[]) => launchViewFixture(slotKeys.map((slotKey) => slotViewFixture(slotKey, `Slot ${slotKey}`)))

describe('the Agents section of an application that cannot run', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    runtimes.fake = createFakeAgentRuntimes(vue, vi)
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('shows one plain notice under the Agents heading and above the first agent, with no raw issue box (AC-005)', async () => {
    const wrapper = await mountPanel(signedOut('a'))

    const section = wrapper.get('[data-testid="application-agents-section"]')
    expect(section.element.children[0]!.tagName).toBe('H2')
    expect(section.element.children[1]!.getAttribute('data-testid')).toBe('application-launch-readiness-notice')
    expect(section.element.children[2]!.getAttribute('data-testid')).toBe('application-launch-setup-slot')
    expect(wrapper.get('[data-testid="application-launch-readiness-title"]').text()).toBe("Lead Radar can't run yet")
    expect(wrapper.findAll('[data-testid="application-launch-readiness-problem"]').map((row) => row.text()))
      .toEqual(["Lead Radar is set to use Codex App Server, which isn't signed in on this computer."])
    expect(wrapper.find('[data-testid="application-launch-slot-issues"]').exists()).toBe(false)
    expectNoRawText(wrapper.text())
  })

  it('says it once when several agents share the problem, and names the slots in the fix', async () => {
    const wrapper = await mountPanel(signedOut('a', 'b'))

    expect(wrapper.findAll('[data-testid="application-launch-readiness-problem"]')).toHaveLength(1)
    expect(wrapper.get('[data-fix="CHOOSE"]').text()).toContain('for Slot a, Slot b below')
  })

  it("gives the plain reason under Enter and no server sentence: the gate carries TXT-ENTRY-NOT-RUNNABLE (AC-004, AC-023)", async () => {
    await mountPanel(signedOut('a'))

    expect(lastGate()).toEqual({ phase: 'ready', isLaunchReady: false, blockingReason: "Can't run yet: Codex App Server isn't signed in." })
  })

  it('shows no notice and opens the gate when the application can run', async () => {
    const wrapper = await mountPanel(runnable('a'))

    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(lastGate()).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })

  it('shows the same notice in the Configure panel of an entered application (AC-030)', async () => {
    const wrapper = await mountPanel(signedOut('a'), { presentation: 'panel' })

    expect(wrapper.get('[data-testid="application-launch-setup-panel"]').attributes('data-presentation')).toBe('panel')
    expect(wrapper.get('[data-testid="application-launch-readiness-title"]').text()).toBe("Lead Radar can't run yet")
    expect(wrapper.find('[data-testid="application-launch-readiness-check-again"]').exists()).toBe(true)
  })

  it('follows a Save: a choice that runs removes the notice and opens the gate; one that does not shows its own problem (AC-003)', async () => {
    const wrapper = await mountPanel(signedOut('a'))
    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    expect(lastGate().blockingReason).toBe('Save or cancel your changes first.')

    node.setLaunchView(launchViewFixture([slotViewFixture('a', 'Slot a', { issues: [{ ...signedOutIssue('a', 'claude_agent_sdk') }] })]))
    await wrapper.get('[data-testid="application-launch-setup-save-a"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="application-launch-readiness-problem"]').text()).toContain('Claude Agent SDK')
    expect(lastGate().blockingReason).toBe("Can't run yet: Claude Agent SDK isn't signed in.")

    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    node.setLaunchView(runnable('a'))
    await wrapper.get('[data-testid="application-launch-setup-save-a"]').trigger('click')
    await flushPromises()
    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(lastGate()).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })
})

describe('Check again (autobyteus-55 REQ-005, AC-029)', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    runtimes.fake = createFakeAgentRuntimes(vue, vi)
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('reads only the agents\' setup, takes the new readiness, and the notice goes away and Enter opens', async () => {
    const wrapper = await mountPanel(signedOut('a'))
    const before = node.requests().length
    node.setLaunchView(runnable('a'))

    await wrapper.get(CHECK_AGAIN).trigger('click')
    await flushPromises()

    expect(node.requests().slice(before)).toEqual(['GET /execution-resource-configurations'])
    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(lastGate()).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })

  it('keeps an agent with unsaved changes and the unsaved settings, and an agent the user left alone takes the new state', async () => {
    const wrapper = await mountPanel(signedOut('a', 'b'))
    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    await wrapper.get('#application-configuration-maxLeads').setValue('20')
    node.setLaunchView(runnable('a', 'b'))
    const before = node.requests().length

    await wrapper.get(CHECK_AGAIN).trigger('click')
    await flushPromises()

    expect(node.requests().slice(before)).toEqual(['GET /execution-resource-configurations'])
    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(wrapper.find('[data-testid="application-launch-setup-save-a"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="application-launch-setup-save-b"]').exists()).toBe(false)
    expect((wrapper.get('#application-configuration-maxLeads').element as HTMLInputElement).value).toBe('20')
    expect(wrapper.find('[data-testid="application-configuration-save"]').exists()).toBe(true)
    expect(lastGate().blockingReason).toBe('Save or cancel your changes first.')

    await wrapper.get('[data-testid="application-launch-setup-reset-a"]').trigger('click')
    expect(wrapper.find('[data-testid="application-launch-setup-save-a"]').exists()).toBe(false)
  })

  it('is busy while it reads, and a finished sign-in during that read does not start a second one', async () => {
    const wrapper = await mountPanel(signedOut('a'))
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    const answer = node.fetch.getMockImplementation()!
    node.fetch.mockImplementation(async (url: string, init?: RequestInit) => { await held; return answer(url, init) })
    node.setLaunchView(runnable('a'))

    await wrapper.get(CHECK_AGAIN).trigger('click')
    await flushPromises()
    const button = wrapper.get(CHECK_AGAIN)
    expect(button.text()).toBe('Checking…')
    expect(button.attributes('disabled')).toBeDefined()
    runtimes.fake!.announceSignedIn('codex_app_server')
    await flushPromises()
    const launchReads = () => node.fetch.mock.calls.filter(([url]) => String(url).endsWith('/execution-resource-configurations')).length
    expect(launchReads()).toBe(2)

    release()
    await flushPromises()
    expect(wrapper.find(NOTICE).exists()).toBe(false)
  })

  it('adopts nothing when the read fails: the notice, the edits and the gate stay, and a plain line says so; a second try works', async () => {
    const wrapper = await mountPanel(signedOut('a', 'b'))
    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    const gateBefore = lastGate()
    node.setLaunchView(runnable('a', 'b'))
    node.failNext('GET /execution-resource-configurations', 'The node is busy.')

    await wrapper.get(CHECK_AGAIN).trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="application-launch-readiness-check-failed"]').text()).toBe("Couldn't check again. Try once more in a moment.")
    expect(wrapper.find(NOTICE).exists()).toBe(true)
    expect(wrapper.find('[data-testid="application-launch-setup-save-a"]').exists()).toBe(true)
    expect(lastGate()).toEqual(gateBefore)
    expect(wrapper.text()).not.toContain('The node is busy.')

    await wrapper.get(CHECK_AGAIN).trigger('click')
    await flushPromises()
    expect(wrapper.find(NOTICE).exists()).toBe(false)
  })

  it('drops the failed-check line once a later reading arrives (a Save that still cannot run)', async () => {
    const wrapper = await mountPanel(signedOut('a'))
    node.failNext('GET /execution-resource-configurations', 'The node is busy.')
    await wrapper.get(CHECK_AGAIN).trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="application-launch-readiness-check-failed"]').exists()).toBe(true)

    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    await wrapper.get('[data-testid="application-launch-setup-save-a"]').trigger('click')
    await flushPromises()

    expect(wrapper.find(NOTICE).exists()).toBe(true)
    expect(wrapper.find('[data-testid="application-launch-readiness-check-failed"]').exists()).toBe(false)
  })

  it('does not undo a Save with the older reading of a check that was still running', async () => {
    const wrapper = await mountPanel(signedOut('a'))
    let release!: () => void
    const held = new Promise<void>((resolve) => { release = resolve })
    const answer = node.fetch.getMockImplementation()!
    node.fetch.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method && init.method !== 'GET') return answer(url, init)
      await held
      return { ok: true, status: 200, json: async () => signedOut('a') }
    })

    await wrapper.get(CHECK_AGAIN).trigger('click')
    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')
    node.setLaunchView(runnable('a'))
    await wrapper.get('[data-testid="application-launch-setup-save-a"]').trigger('click')
    await flushPromises()
    expect(wrapper.find(NOTICE).exists()).toBe(false)

    release()
    await flushPromises()

    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(lastGate()).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })

  it('checks again by itself when a sign-in started in the notice finishes, and not for another runtime', async () => {
    const wrapper = await mountPanel(signedOut('a'))
    await flushPromises()
    const before = node.requests().length
    node.setLaunchView(runnable('a'))

    runtimes.fake!.announceSignedIn('claude_agent_sdk')
    await flushPromises()
    expect(node.requests().length).toBe(before)

    runtimes.fake!.announceSignedIn('codex_app_server')
    await flushPromises()
    expect(node.requests().slice(before)).toEqual(['GET /execution-resource-configurations'])
    expect(wrapper.find(NOTICE).exists()).toBe(false)
    expect(lastGate().isLaunchReady).toBe(true)
  })
})

describe('a saved or chosen agent that cannot be used (autobyteus-55 REQ-022, AC-028)', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    runtimes.fake = createFakeAgentRuntimes(vue, vi)
    Element.prototype.scrollIntoView = vi.fn()
  })

  const staleSlotView = () => ({
    ...slotViewFixture('a', 'Lead finder', {
      issues: [{ severity: 'blocking', scope: 'HOST_OVERRIDE', code: 'SAVED_RESOURCE_UNAVAILABLE', slotKey: 'a', memberAddress: null, message: SERVER_SENTENCE }] as never,
    }),
    savedOverride: { executionResourceRef: { source: 'shared', kind: 'AGENT', definitionId: GONE_ID }, launchOverride: null },
    savedOverrideState: 'INVALID',
    selectedResourceBaseline: null,
    effectiveConfiguration: null,
    canResetToPackageDefaults: true,
  }) as unknown as ApplicationLaunchSlotView

  it('says so once in plain words on the agent line, and in the notice and under Enter, with no identifier and no server sentence', async () => {
    const wrapper = await mountPanel(launchViewFixture([staleSlotView()]))

    expect(wrapper.find('[data-testid="application-selection-preview-error"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="application-slot-resource"]').text()).toContain("Your earlier choice")
    expect(wrapper.get('[data-testid="application-slot-resource-tag"]').text()).toBe("isn't available any more")
    expect(wrapper.get('[data-testid="application-slot-use-app-resource"]').text()).toBe("Use the app's agent")
    expect(wrapper.get('[data-testid="application-launch-readiness-problem"]').text())
      .toBe('Your saved choice for Lead finder no longer works with this version of Lead Radar.')
    expect(wrapper.get('[data-fix="SAVED"]').text()).toBe('Press Reset to defaults, or choose again and press Save.')
    expect(wrapper.get('[data-testid="application-launch-setup-package-reset-a"]').text()).toBe('Reset to defaults')
    expect(lastGate().blockingReason).toBe("Can't run yet: the saved choice no longer works.")
    expectNoRawText(wrapper.text())
  })

  it('says the same for a saved team that is gone: plain line, no loading line, and the reason is the saved choice, not unsaved changes', async () => {
    const view = {
      ...slotViewFixture('a', 'Lead finder', { kind: 'AGENT_TEAM', issues: [{ severity: 'blocking', scope: 'HOST_OVERRIDE', code: 'SAVED_RESOURCE_UNAVAILABLE', slotKey: 'a', memberAddress: null, message: SERVER_SENTENCE }] as never }),
      savedOverride: { executionResourceRef: { source: 'shared', kind: 'AGENT_TEAM', definitionId: GONE_ID }, launchOverride: null },
      savedOverrideState: 'INVALID', selectedResourceBaseline: null, effectiveConfiguration: null, canResetToPackageDefaults: true,
    } as never
    const wrapper = await mountPanel(launchViewFixture([view]))

    expect(wrapper.get('[data-testid="application-slot-resource"]').text()).toContain('Your earlier choice')
    expect(wrapper.find('[data-testid="application-selection-preview-error"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="application-team-members-loading"]').exists()).toBe(false)
    expect(lastGate().blockingReason).toBe("Can't run yet: the saved choice no longer works.")
    expectNoRawText(wrapper.text())
  })

  it('says a saved choice that still exists but cannot be used is not available right now, under its own name', async () => {
    const view = { ...staleSlotView(), savedOverride: { executionResourceRef: { source: 'shared', kind: 'AGENT', definitionId: 'other-agent' }, launchOverride: null } } as never
    const wrapper = await mountPanel(launchViewFixture([view]), {
      resources: [{ source: 'shared', kind: 'AGENT', definitionId: 'other-agent', localId: null, name: 'Other agent', description: '' }],
    })

    expect(wrapper.get('[data-testid="application-selection-preview-error"]').text()).toBe("This choice isn't available right now.")
    expect(wrapper.get('[data-testid="application-slot-resource"]').text()).toContain('Other agent')
    expect(wrapper.get('[data-testid="application-slot-resource"]').text()).not.toContain('Your earlier choice')
    expect(lastGate().blockingReason).toBe("Can't run yet: the saved choice no longer works.")
    expectNoRawText(wrapper.text())
  })

  it('keeps the page plain when the user edits another part of that agent', async () => {
    const wrapper = await mountPanel(launchViewFixture([staleSlotView()]))
    await wrapper.get('[data-testid="edit-model-a"]').trigger('click')

    expectNoRawText(wrapper.text())
    expect(lastGate().blockingReason).toBe('Save or cancel your changes first.')
  })

  it('says a new choice the server refused can\'t be used, and never shows the server sentence', async () => {
    const view = slotViewFixture('a', 'Lead finder')
    const open = { ...view, slot: { ...view.slot, defaultExecutionResourceRef: null }, selectedResourceBaseline: null, effectiveConfiguration: null } as never
    const wrapper = await mountPanel(launchViewFixture([open]), {
      resources: [{ source: 'shared', kind: 'AGENT', definitionId: 'other-agent', localId: null, name: 'Other agent', description: '' }],
    })
    node.setInvalidPreview(`Agent definition '${GHOST_ID}' was not found.`)

    await wrapper.get('[data-testid="application-slot-chooser"]').setValue('shared:AGENT:other-agent')
    await flushPromises()

    expect(wrapper.get('[data-testid="application-selection-preview-error"]').text()).toBe("This choice can't be used here. Choose another one.")
    expectNoRawText(wrapper.text())
  })
})
