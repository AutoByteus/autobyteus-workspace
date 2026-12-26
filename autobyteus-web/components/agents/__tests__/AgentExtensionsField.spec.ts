import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AgentExtensionsField from '../AgentExtensionsField.vue'
import { useExtensionsStore } from '~/stores/extensionsStore'
import type { ExtensionItem } from '~/types/extensions'

/** The agent editor's "Extensions": what can be ticked, what a ticked one gives, and what stays when one is gone. */
const item = (id: string, overrides: Partial<ExtensionItem> = {}): ExtensionItem => ({
  id, name: id === 'desktop-control' ? 'Desktop Control' : id, description: `About ${id}.`, translations: null,
  platforms: ['linux-x64'], agentTools: ['desktop_see', 'desktop_click'], agentSkills: ['desktop-control'], requiredDesktops: [], provides: null,
  networkKind: null, state: 'installed', catalogVersion: '2.0.0', notAvailableReason: null, progress: null,
  installedVersion: '2.0.0', enabled: true, ready: true, message: 'Ready.', messageTranslations: null, turnOffWarning: null,
  ownerRun: false, needsSetup: false, removeWarning: null, starting: false, update: 'none', failureMessage: null,
  updateFailure: null, ...overrides,
})
const ITEMS = [
  item('desktop-control'),
  item('switched-off', { name: 'Switched Off', enabled: false, agentSkills: [] }),
  item('voice-input', { name: 'Voice Input', agentTools: [], agentSkills: [] }),
  item('not-here-yet', { name: 'Not Installed', state: 'notInstalled', installedVersion: null, enabled: null }),
]

const render = (modelValue: string[] = [], items: ExtensionItem[] = ITEMS, props: Record<string, unknown> = {}) => {
  const store = useExtensionsStore()
  vi.spyOn(store, 'readList').mockResolvedValue()
  store.list = { catalog: 'verified', platform: 'linux-x64', userDesktop: null, extensions: items }
  return mount(AgentExtensionsField, { props: { modelValue, ...props } })
}
type Wrapper = ReturnType<typeof render>
const rowIds = (wrapper: Wrapper) => wrapper.findAll('[data-test^="agent-extension-row-"]')
  .map((row) => row.attributes('data-test')!.replace('agent-extension-row-', ''))
const check = (wrapper: Wrapper, id: string) => wrapper.get(`[data-test="agent-extension-check-${id}"]`)
const text = (wrapper: Wrapper, id: string) => wrapper.get(`[data-test="agent-extension-text-${id}"]`).text()
const picked = (wrapper: Wrapper) => wrapper.emitted('update:modelValue')?.at(-1)?.[0]

describe('AgentExtensionsField', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('lists the installed extensions that give agents something, with what each gives, and reads the list', () => {
    const wrapper = render()
    expect(rowIds(wrapper)).toEqual(['desktop-control', 'switched-off'])
    expect(useExtensionsStore().readList).toHaveBeenCalledOnce()
    expect(text(wrapper, 'desktop-control')).toBe('About desktop-control.')
    const expand = wrapper.get('[data-test="agent-extension-expand-desktop-control"]')
    expect(expand.text()).toBe('2 tools, 1 skill')
    expect(expand.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-test="extension-kit-tools"]').exists()).toBe(false)
  })

  it('ticks by appending, so the agent keeps the order ticked, and unticks', async () => {
    const wrapper = render(['earlier'])
    await check(wrapper, 'desktop-control').setValue(true)
    expect(picked(wrapper)).toEqual(['earlier', 'desktop-control'])

    await wrapper.setProps({ modelValue: ['earlier', 'desktop-control'] })
    await check(wrapper, 'desktop-control').setValue(false)
    expect(picked(wrapper)).toEqual(['earlier'])
  })

  it('shows the names of a ticked extension\'s tools and skills, and the chevron closes and opens them', async () => {
    const wrapper = render(['desktop-control'])
    const expand = wrapper.get('[data-test="agent-extension-expand-desktop-control"]')
    expect(expand.attributes('aria-expanded')).toBe('true')
    expect(expand.attributes('aria-controls')).toBe('agent-extension-details-desktop-control')
    const details = wrapper.get('#agent-extension-details-desktop-control')
    expect(details.get('[data-test="extension-kit-tools"]').text()).toContain('desktop_see')
    expect(details.get('[data-test="extension-kit-tools"]').text()).toContain('desktop_click')
    expect(details.get('[data-test="extension-kit-skills"]').text()).toContain('desktop-control')

    await expand.trigger('click')
    expect(expand.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('#agent-extension-details-desktop-control').exists()).toBe(false)
    await expand.trigger('click')
    expect(wrapper.find('#agent-extension-details-desktop-control').exists()).toBe(true)
  })

  it('greys an extension that is off and lets it be unticked, not newly ticked', async () => {
    const unticked = render()
    expect(check(unticked, 'switched-off').attributes('disabled')).toBeDefined()
    expect(text(unticked, 'switched-off')).toBe('Turned off. Turn it on in Settings → Extensions.')
    expect(unticked.find('[data-test="agent-extension-expand-switched-off"]').exists()).toBe(false)

    const ticked = render(['switched-off'])
    expect(check(ticked, 'switched-off').attributes('disabled')).toBeUndefined()
    await check(ticked, 'switched-off').setValue(false)
    expect(picked(ticked)).toEqual([])
  })

  it('keeps a ticked extension that is not installed, by its id when the node\'s list does not name it', () => {
    const wrapper = render(['not-here-yet', 'gone'])
    expect(rowIds(wrapper)).toEqual(['desktop-control', 'switched-off', 'not-here-yet', 'gone'])
    expect(text(wrapper, 'not-here-yet')).toBe(text(wrapper, 'gone'))
    expect(text(wrapper, 'gone')).toContain('Not installed')
    expect(wrapper.get('label[for="agent-extension-gone"]').text()).toBe('gone')
    expect(check(wrapper, 'gone').attributes('disabled')).toBeUndefined()
  })

  it('says "Not installed" only of a list that was read: before that, a ticked one is its id and can be unticked', async () => {
    const store = useExtensionsStore()
    vi.spyOn(store, 'readList').mockResolvedValue()
    // `list` stays null while the node has not answered, and for good when the read failed or was refused.
    const wrapper = mount(AgentExtensionsField, { props: { modelValue: ['desktop-control', 'gone'] } })

    expect(rowIds(wrapper)).toEqual(['desktop-control', 'gone'])
    expect([text(wrapper, 'desktop-control'), text(wrapper, 'gone')]).toEqual(['', ''])
    expect(check(wrapper, 'desktop-control').attributes('disabled')).toBeUndefined()

    store.list = { catalog: 'verified', platform: 'linux-x64', userDesktop: null, extensions: ITEMS }
    await wrapper.vm.$nextTick()
    expect(text(wrapper, 'desktop-control')).toBe('About desktop-control.')
    expect(text(wrapper, 'gone')).toContain('Not installed')
  })

  it('is absent when nothing can be ticked and nothing is ticked, and stays for a personal choice to reset', async () => {
    expect(render([], [ITEMS[2]!]).find('[data-test="agent-extensions"]').exists()).toBe(false)

    const personal = render([], [], { personalBase: 'PACKAGE', personal: true })
    expect(personal.find('[data-test="agent-extensions"]').exists()).toBe(true)
    await personal.get('[data-testid="personal-setting-reset"]').trigger('click')
    expect(personal.emitted('reset')).toHaveLength(1)
  })
})
