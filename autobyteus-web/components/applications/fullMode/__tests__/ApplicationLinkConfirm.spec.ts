import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

const APP = 'bundle-app__pkg__lead-radar'
const REST = 'http://127.0.0.1:43123/rest'

const mocks = vi.hoisted(() => ({ fetchMock: vi.fn() }))

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({ t: (key: string, params?: Record<string, unknown>) => (params?.name ? `${key}:${params.name}` : key) }),
}))
vi.mock('~/stores/applicationsCapabilityStore', () => ({
  useApplicationsCapabilityStore: () => ({ isEnabled: true, status: 'resolved', ensureResolved: vi.fn(async () => undefined) }),
}))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    bindingRevision: 0,
    lastReadyError: null,
    waitForBoundBackendReady: vi.fn(async () => true),
    getBoundEndpoints: () => ({ rest: REST }),
  }),
}))
vi.mock('~/stores/applicationStore', () => ({
  useApplicationStore: () => ({ getCatalogEntryById: (id: string) => (id === APP ? { id, name: 'Lead Radar' } : null) }),
}))

import ApplicationLinkConfirm from '../ApplicationLinkConfirm.vue'
import ApplicationLinksSection from '../../setup/ApplicationLinksSection.vue'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useApplicationLinksStore } from '~/stores/applicationLinksStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useAppLayoutStore } from '~/stores/appLayoutStore'
import { APPLICATION_LINK_OPEN_GUARD_MS } from '~/utils/application/applicationExternalLinkOpener'

const LINK = 'https://www.reddit.com/r/startups/comments/abc/how_we_got?ref=lead-radar#top'
const json = (payload: unknown) => ({ ok: true, status: 200, json: async () => payload }) as unknown as Response

/** The shown app runs in this window, its page is ready, the user just clicked in it. */
const showRunningApp = () => {
  useRunningApplicationsStore().applyMessage({
    type: 'RUNNING_APPLICATIONS',
    payload: { applications: [{ applicationId: APP, state: 'RUNNING', workingAgentCount: 0, agentActivityRevision: 0 }], stoppedApplicationIds: [] },
  })
  const host = useApplicationHostStore()
  host.attach(APP)
  host.setShownApplication(APP)
}

const setActivation = (active: boolean) => Object.defineProperty(navigator, 'userActivation', {
  configurable: true,
  value: { isActive: active, hasBeenActive: active },
})

describe('application links (autobyteus-749, REQ-006, REQ-007)', () => {
  let now = 1_000_000
  let openInDesktop: ReturnType<typeof vi.fn>
  let windowOpen: MockInstance<typeof window.open>

  beforeEach(() => {
    now = 1_000_000
    vi.spyOn(Date, 'now').mockImplementation(() => now)
    openInDesktop = vi.fn(async () => ({ opened: true }))
    ;(window as unknown as { electronAPI?: unknown }).electronAPI = { openApplicationLink: openInDesktop }
    windowOpen = vi.spyOn(window, 'open').mockImplementation(() => null)
    setActivation(true)
    mocks.fetchMock.mockReset().mockImplementation(async (url: string, init?: RequestInit) => (
      init?.method === 'PUT' ? json(JSON.parse(String(init.body))) : json({ askBeforeOpening: true })
    ))
    vi.stubGlobal('fetch', mocks.fetchMock)
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
    delete (window as unknown as { electronAPI?: unknown }).electronAPI
    document.body.innerHTML = ''
  })

  const mountBox = () => mount(ApplicationLinkConfirm, { attachTo: document.body })
  const box = () => document.querySelector<HTMLElement>('[data-testid="application-link-confirm"]')
  const get = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!
  const key = (target: HTMLElement, init: KeyboardEventInit) => target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }))

  it('VIS-022: asks with the app\'s name and the full address, the site in bold; focus starts on Open', async () => {
    showRunningApp()
    mountBox()
    await expect(useApplicationLinksStore().request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'asking' })
    await flushPromises()

    expect(get('application-link-confirm').querySelector('[role="dialog"]')?.getAttribute('aria-modal')).toBe('true')
    expect(get('application-link-confirm').textContent).toContain('applications.links.title')
    expect(get('application-link-confirm').textContent).toContain('applications.links.body:Lead Radar')
    expect(get('application-link-address').textContent).toBe(LINK)
    expect(get('application-link-host').textContent).toBe('www.reddit.com')
    expect(get('application-link-host').className).toContain('font-semibold')
    expect((get('application-link-dont-ask') as HTMLInputElement).checked).toBe(false)
    expect(document.activeElement).toBe(get('application-link-open'))
    expect(mocks.fetchMock).toHaveBeenCalledWith(`${REST}/applications/${APP}/link-settings`, expect.anything())
  })

  it('Open does nothing in the box\'s first 500 ms; then opens once through AutoByteus, consuming the click first', async () => {
    showRunningApp()
    mountBox()
    await useApplicationLinksStore().request({ applicationId: APP, url: LINK })
    await flushPromises()

    get('application-link-open').click()
    expect(box()).not.toBeNull()
    expect(openInDesktop).not.toHaveBeenCalled()

    now += APPLICATION_LINK_OPEN_GUARD_MS
    get('application-link-open').click()
    await flushPromises()
    expect(box()).toBeNull()
    expect(windowOpen).toHaveBeenCalledWith('about:blank')
    expect(openInDesktop).toHaveBeenCalledWith(APP, LINK)
    expect(windowOpen.mock.invocationCallOrder[0]).toBeLessThan(openInDesktop.mock.invocationCallOrder[0]!)
  })

  it('in a browser, Open uses window.open with noopener and noreferrer', async () => {
    delete (window as unknown as { electronAPI?: unknown }).electronAPI
    setActivePinia(createPinia())
    showRunningApp()
    mountBox()
    await useApplicationLinksStore().request({ applicationId: APP, url: LINK })
    await flushPromises()
    now += APPLICATION_LINK_OPEN_GUARD_MS
    get('application-link-open').click()
    expect(windowOpen).toHaveBeenCalledTimes(1)
    expect(windowOpen).toHaveBeenCalledWith(LINK, '_blank', 'noopener,noreferrer')
  })

  it('Enter opens; a held key (repeat) does not; Enter on Cancel cancels; Esc cancels', async () => {
    showRunningApp()
    mountBox()
    const links = useApplicationLinksStore()
    await links.request({ applicationId: APP, url: LINK })
    await flushPromises()
    now += APPLICATION_LINK_OPEN_GUARD_MS

    key(get('application-link-open'), { key: 'Enter', repeat: true })
    expect(box()).not.toBeNull()
    key(get('application-link-open'), { key: 'Enter' })
    await flushPromises()
    expect(box()).toBeNull()
    expect(openInDesktop).toHaveBeenCalledTimes(1)

    // Esc cancels (and starts the 3 s quiet: the next request is refused).
    setActivation(true)
    now += 10_000
    await links.request({ applicationId: APP, url: LINK })
    await flushPromises()
    key(get('application-link-open'), { key: 'Escape' })
    await flushPromises()
    expect(box()).toBeNull()
    await expect(links.request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'refused', reason: 'quiet' })

    // Enter with focus on Cancel is Cancel's own press, not Open.
    now += 10_000
    await links.request({ applicationId: APP, url: LINK })
    await flushPromises()
    now += APPLICATION_LINK_OPEN_GUARD_MS
    const cancelButton = get('application-link-cancel')
    cancelButton.focus()
    const notPrevented = key(cancelButton, { key: 'Enter' })
    expect(notPrevented).toBe(true)
    expect(openInDesktop).toHaveBeenCalledTimes(1)
  })

  it('CR-002: a Space held from before the box never presses Open; a Space pressed in the box keeps its own press', async () => {
    showRunningApp()
    mountBox()
    await useApplicationLinksStore().request({ applicationId: APP, url: LINK })
    await flushPromises()
    now += APPLICATION_LINK_OPEN_GUARD_MS + 300
    const open = get('application-link-open')
    const keyup = (init: KeyboardEventInit) => open.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, cancelable: true, ...init }))

    // Held from before: only repeat keydowns and a keyup reach the box. Their default (the button's active state and its
    // click on keyup) is prevented, past the 500 ms guard too.
    for (let i = 0; i < 20; i += 1) expect(key(open, { key: ' ', code: 'Space', repeat: true })).toBe(false)
    expect(keyup({ key: ' ', code: 'Space' })).toBe(false)
    await flushPromises()
    expect(box()).not.toBeNull()
    expect(openInDesktop).not.toHaveBeenCalled()

    // Pressed in the box: its keydown, repeats and keyup keep their default (the button's own Space press).
    expect(key(open, { key: ' ', code: 'Space' })).toBe(true)
    expect(key(open, { key: ' ', code: 'Space', repeat: true })).toBe(true)
    expect(keyup({ key: ' ', code: 'Space' })).toBe(true)
  })

  it('CR-001: after two Cancels, entering the shown app again starts a new visit and the box can ask again', async () => {
    showRunningApp()
    mountBox()
    const links = useApplicationLinksStore()
    for (let i = 0; i < 2; i += 1) {
      now += 10_000
      await links.request({ applicationId: APP, url: LINK })
      await flushPromises()
      get('application-link-cancel').click()
      await flushPromises()
    }
    now += 10_000
    await expect(links.request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'refused', reason: 'quiet' })

    useApplicationHostStore().enter(APP, '/applications')
    await flushPromises()
    await expect(links.request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'asking' })
    await flushPromises()
    expect(box()).not.toBeNull()
  })

  it('Tab stays inside the box', async () => {
    showRunningApp()
    mountBox()
    await useApplicationLinksStore().request({ applicationId: APP, url: LINK })
    await flushPromises()
    const open = get('application-link-open')
    open.focus()
    expect(key(open, { key: 'Tab' })).toBe(false)
    expect(document.activeElement).toBe(get('application-link-dont-ask'))
    expect(key(get('application-link-dont-ask'), { key: 'Tab', shiftKey: true })).toBe(false)
    expect(document.activeElement).toBe(open)
  })

  it('"Don\'t ask again" with Open trusts the app on the node; the next link opens at once; with Cancel it is ignored', async () => {
    showRunningApp()
    mountBox()
    const links = useApplicationLinksStore()
    await links.request({ applicationId: APP, url: LINK })
    await flushPromises()
    get('application-link-dont-ask').click()
    get('application-link-cancel').click()
    await flushPromises()
    expect(mocks.fetchMock.mock.calls.some(([, init]) => (init as RequestInit | undefined)?.method === 'PUT')).toBe(false)

    now += 10_000
    setActivation(true)
    await links.request({ applicationId: APP, url: LINK })
    await flushPromises()
    expect((get('application-link-dont-ask') as HTMLInputElement).checked).toBe(false)
    get('application-link-dont-ask').click()
    now += APPLICATION_LINK_OPEN_GUARD_MS
    get('application-link-open').click()
    await flushPromises()
    const put = mocks.fetchMock.mock.calls.find(([, init]) => (init as RequestInit | undefined)?.method === 'PUT')
    expect(put?.[0]).toBe(`${REST}/applications/${APP}/link-settings`)
    expect(JSON.parse(String((put?.[1] as RequestInit).body))).toEqual({ askBeforeOpening: false })

    mocks.fetchMock.mockImplementation(async () => json({ askBeforeOpening: false }))
    setActivation(true)
    await expect(links.request({ applicationId: APP, url: 'https://example.com/' })).resolves.toEqual({ kind: 'opened' })
    expect(box()).toBeNull()
  })

  it('refuses while a menu, a side panel, the Stop question or the drawer is open, and for an app not shown', async () => {
    showRunningApp()
    const links = useApplicationLinksStore()
    const host = useApplicationHostStore()
    host.setControlsMenuOpen(true)
    await expect(links.request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'refused', reason: 'something_open' })
    host.setControlsMenuOpen(false)
    host.openSidePanel('configure')
    await expect(links.request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'refused', reason: 'something_open' })
    host.closeSidePanel()
    host.requestStop(APP)
    await expect(links.request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'refused', reason: 'something_open' })
    host.cancelStop()
    useAppLayoutStore().toggleMobileMenu()
    await expect(links.request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'refused', reason: 'something_open' })
    useAppLayoutStore().closeMobileMenu()
    await expect(links.request({ applicationId: APP, url: `${REST}/applications` })).resolves.toEqual({ kind: 'refused', reason: 'autobyteus_address' })
    await expect(links.request({ applicationId: APP, url: `${window.location.origin}/settings` })).resolves.toEqual({ kind: 'refused', reason: 'autobyteus_address' })
    host.setShownApplication(null)
    await expect(links.request({ applicationId: APP, url: LINK })).resolves.toEqual({ kind: 'refused', reason: 'not_shown' })
    expect(mocks.fetchMock).not.toHaveBeenCalled()
  })

  it('leaving the app closes the box without counting a Cancel', async () => {
    showRunningApp()
    mountBox()
    const links = useApplicationLinksStore()
    await links.request({ applicationId: APP, url: LINK })
    await flushPromises()
    useApplicationHostStore().setShownApplication(null)
    await flushPromises()
    expect(box()).toBeNull()
  })

  describe('ApplicationLinksSection (VIS-025…027)', () => {
    it('shows "Ask before opening" on by default and as the node says; the switch applies at once', async () => {
      mocks.fetchMock.mockImplementation(async (url: string, init?: RequestInit) => (
        init?.method === 'PUT' ? json(JSON.parse(String(init.body))) : json({ askBeforeOpening: false })
      ))
      const wrapper = mount(ApplicationLinksSection, { props: { applicationId: APP, presentation: 'panel' } })
      const toggle = wrapper.get('[data-testid="application-links-ask-switch"]')
      expect(toggle.attributes('role')).toBe('switch')
      expect(toggle.attributes('aria-checked')).toBe('true')
      expect(toggle.attributes('aria-label')).toBe('applications.links.askBeforeOpening')
      await flushPromises()
      expect(toggle.attributes('aria-checked')).toBe('false')

      await toggle.trigger('click')
      await flushPromises()
      const put = mocks.fetchMock.mock.calls.find(([, init]) => (init as RequestInit | undefined)?.method === 'PUT')
      expect(JSON.parse(String((put?.[1] as RequestInit).body))).toEqual({ askBeforeOpening: true })
      expect(toggle.attributes('aria-checked')).toBe('true')
      expect(wrapper.get('[data-testid="application-links-section"]').classes()).toContain('border-t')
    })

    it('CR-003: the switch keeps focus through a save (never disabled), ignores presses meanwhile, and Esc still reaches the panel', async () => {
      let answerPut: (() => void) | undefined
      mocks.fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
        if (init?.method !== 'PUT') return json({ askBeforeOpening: false })
        await new Promise<void>((resolve) => { answerPut = resolve })
        return json(JSON.parse(String(init.body)))
      })
      const panelEsc = vi.fn()
      // The Configure panel as ApplicationFullModeHost draws it: an aside that closes on Esc.
      const wrapper = mount(defineComponent({
        render: () => h('aside', { onKeydown: (event: KeyboardEvent) => { if (event.key === 'Escape') panelEsc() } }, [
          h(ApplicationLinksSection, { applicationId: APP, presentation: 'panel' }),
        ]),
      }), { attachTo: document.body })
      await flushPromises()
      const toggle = wrapper.get<HTMLButtonElement>('[data-testid="application-links-ask-switch"]')
      toggle.element.focus()

      await toggle.trigger('click')
      await flushPromises()
      expect(toggle.attributes('aria-disabled')).toBe('true')
      expect(toggle.attributes('disabled')).toBeUndefined()
      expect(document.activeElement).toBe(toggle.element)
      await toggle.trigger('click')
      expect(mocks.fetchMock.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'PUT')).toHaveLength(1)

      answerPut?.()
      await flushPromises()
      expect(toggle.attributes('aria-checked')).toBe('true')
      expect(toggle.attributes('aria-disabled')).toBeUndefined()
      expect(document.activeElement).toBe(toggle.element)
      key(toggle.element, { key: 'Escape' })
      expect(panelEsc).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    })

    it('stays where the node last said when saving fails', async () => {
      mocks.fetchMock.mockImplementation(async (url: string, init?: RequestInit) => (
        init?.method === 'PUT' ? ({ ok: false, status: 500, json: async () => ({ detail: 'down' }) }) : json({ askBeforeOpening: true })
      ))
      const wrapper = mount(ApplicationLinksSection, { props: { applicationId: APP } })
      await flushPromises()
      await wrapper.get('[data-testid="application-links-ask-switch"]').trigger('click')
      await flushPromises()
      expect(wrapper.get('[data-testid="application-links-ask-switch"]').attributes('aria-checked')).toBe('true')
      expect(wrapper.get('[data-testid="application-links-ask-switch"]').attributes('aria-disabled')).toBeUndefined()
    })
  })
})
