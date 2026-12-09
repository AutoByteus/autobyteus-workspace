import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'

const APP = 'bundle-app__pkg__signal-desk'

vi.mock('~/composables/useLocalization', () => ({
  useLocalization: () => ({ t: (key: string, params?: Record<string, unknown>) => (params ? `${key}(${Object.values(params).join(',')})` : key) }),
}))
vi.mock('~/stores/applicationsCapabilityStore', () => ({
  useApplicationsCapabilityStore: () => ({ isEnabled: true, status: 'resolved', ensureResolved: vi.fn(async () => undefined) }),
}))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    bindingRevision: 0,
    lastReadyError: null,
    waitForBoundBackendReady: vi.fn(async () => true),
    getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }),
  }),
}))

import ApplicationControlsMenu from '../ApplicationControlsMenu.vue'
import ApplicationFullScreenEscNote from '../ApplicationFullScreenEscNote.vue'
import { useAppLayoutStore } from '~/stores/appLayoutStore'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { installFullScreenDouble, type FullScreenDouble } from '~/utils/application/__tests__/fullScreenDouble'

const application = { id: APP, name: 'Signal Desk', iconAssetPath: null } as never
const feed = (state: 'STARTING' | 'RUNNING' | 'STOPPING', workingAgentCount = 0) => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: { applications: [{ applicationId: APP, state, workingAgentCount, agentActivityRevision: 0 }], stoppedApplicationIds: [] },
})
const menuItems = () => Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
  .map((item) => item.getAttribute('data-testid')!.replace('application-controls-', ''))

describe('ApplicationControlsMenu (autobyteus-749, DS-001)', () => {
  let fullScreenDouble: FullScreenDouble
  const mounted: Array<{ unmount: () => void }> = []

  beforeEach(() => {
    fullScreenDouble = installFullScreenDouble()
    setActivePinia(createPinia())
  })
  afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount())
    fullScreenDouble.restore()
    document.body.innerHTML = ''
  })

  const showRunning = (workingAgentCount = 0) => {
    feed('RUNNING', workingAgentCount)
    const host = useApplicationHostStore()
    host.attach(APP)
    host.setShownApplication(APP)
    return host
  }
  const mountMenu = (variant: 'row' | 'strip' = 'row') => {
    const wrapper = mount(ApplicationControlsMenu, {
      props: { application, variant },
      attachTo: document.body,
      global: { stubs: { ApplicationIconTile: true } },
    })
    mounted.push(wrapper)
    return wrapper
  }
  const openMenu = async (wrapper: ReturnType<typeof mountMenu>, variant: 'row' | 'strip' = 'row') => {
    await wrapper.get(`[data-testid="application-controls-menu-button-${variant}"]`).trigger('click')
    await flushPromises()
  }

  it('VIS-002: running offers Full screen │ Agent activity (with "N working") · Configure · Reload page │ Stop; focus starts on the first', async () => {
    showRunning(2)
    const wrapper = mountMenu()
    const trigger = wrapper.get('[data-testid="application-controls-menu-button-row"]')
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(trigger.attributes('data-full-screen-return')).toBeDefined()

    await openMenu(wrapper)
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(menuItems()).toEqual(['fullScreen', 'activity', 'configure', 'reload', 'stop'])
    const menu = document.querySelector('[data-testid="application-controls-menu-row"]')!
    expect(menu.querySelectorAll('[role="separator"]')).toHaveLength(2)
    expect(menu.className).toContain('w-56')
    expect(document.querySelector('[data-testid="application-controls-working"]')?.textContent).toBe('applications.fullMode.workingShort(2)')
    expect(document.querySelector('[data-testid="application-controls-stop"]')?.className).toContain('text-red-600')
    expect(document.activeElement?.getAttribute('data-testid')).toBe('application-controls-fullScreen')
    expect(useApplicationHostStore().controlsMenuOpen).toBe(true)
  })

  it('no working count while no agent works', async () => {
    showRunning(0)
    const wrapper = mountMenu()
    await openMenu(wrapper)
    expect(document.querySelector('[data-testid="application-controls-working"]')).toBeNull()
  })

  it('Menu Items By State: starting offers Agent activity, Configure │ Stop; couldn\'t start Agent activity, Configure', async () => {
    const host = useApplicationHostStore()
    host.setShownApplication(APP)
    const wrapper = mountMenu()
    await openMenu(wrapper)
    expect(menuItems()).toEqual(['activity', 'configure', 'stop'])

    host.launches = { [APP]: { ...host.getLaunchState(APP), status: 'failed', lastError: 'exit code 1' } }
    await flushPromises()
    expect(menuItems()).toEqual(['activity', 'configure'])
  })

  it('stopping: the open menu closes (nothing can be done)', async () => {
    showRunning()
    const wrapper = mountMenu()
    await openMenu(wrapper)
    feed('STOPPING')
    await flushPromises()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(useApplicationHostStore().controlsMenuOpen).toBe(false)
  })

  it('keyboard: arrows move and wrap, Esc closes and returns focus to ⋯, Tab closes', async () => {
    showRunning()
    const wrapper = mountMenu()
    await openMenu(wrapper)
    const menu = document.querySelector<HTMLElement>('[role="menu"]')!
    const press = (key: string) => menu.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    press('ArrowUp')
    expect(document.activeElement?.getAttribute('data-testid')).toBe('application-controls-stop')
    press('ArrowDown')
    expect(document.activeElement?.getAttribute('data-testid')).toBe('application-controls-fullScreen')
    press('ArrowDown')
    expect(document.activeElement?.getAttribute('data-testid')).toBe('application-controls-activity')

    press('Escape')
    await nextTick()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(document.activeElement).toBe(wrapper.get('[data-testid="application-controls-menu-button-row"]').element)

    await openMenu(wrapper)
    document.querySelector<HTMLElement>('[role="menu"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    await nextTick()
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })

  it('a click outside closes the menu; so does leaving the window', async () => {
    showRunning()
    const wrapper = mountMenu()
    await openMenu(wrapper)
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(document.querySelector('[role="menu"]')).toBeNull()
    expect(useApplicationHostStore().controlsMenuOpen).toBe(false)

    await openMenu(wrapper)
    window.dispatchEvent(new Event('blur'))
    await nextTick()
    expect(document.querySelector('[role="menu"]')).toBeNull()
  })

  it('the items act: side panels, Reload page (a new page), Stop (the question); each closes the menu and the drawer', async () => {
    const host = showRunning()
    const layout = useAppLayoutStore()
    const wrapper = mountMenu()
    const choose = async (action: string) => {
      layout.openMobileMenu()
      await openMenu(wrapper)
      document.querySelector<HTMLElement>(`[data-testid="application-controls-${action}"]`)!.click()
      await flushPromises()
      expect(document.querySelector('[role="menu"]')).toBeNull()
      expect(layout.isMobileMenuOpen).toBe(false)
    }

    await choose('activity')
    expect(host.sidePanel).toBe('activity')
    await choose('configure')
    expect(host.sidePanel).toBe('configure')
    host.closeSidePanel()
    const page = host.getLaunchState(APP).iframeLaunchId
    await choose('reload')
    expect(host.getLaunchState(APP).iframeLaunchId).not.toBe(page)
    await choose('stop')
    expect(host.stopRequestApplicationId).toBe(APP)
  })

  it('Full screen: the screen\'s own full screen, and the application\'s page gets the keyboard', async () => {
    const host = showRunning()
    const page = document.createElement('div')
    page.setAttribute('data-testid', `application-kept-page-${APP}`)
    const iframe = document.createElement('iframe')
    page.append(iframe)
    document.body.append(page)
    const wrapper = mountMenu()
    await openMenu(wrapper)
    document.querySelector<HTMLElement>('[data-testid="application-controls-fullScreen"]')!.click()
    await flushPromises()
    expect(host.fullScreen).toBe(true)
    expect(fullScreenDouble.element()).toBe(document.documentElement)
    expect(document.activeElement).toBe(iframe)
  })

  it('VIS-012, VIS-015: the strip menu is headed by the application\'s name, beside the tile', async () => {
    showRunning()
    const wrapper = mountMenu('strip')
    await openMenu(wrapper, 'strip')
    const menu = document.querySelector('[data-testid="application-controls-menu-strip"]')!
    expect(menu.className).toContain('w-60')
    expect(menu.textContent).toContain('Signal Desk')
    expect(menu.querySelectorAll('[role="separator"]')).toHaveLength(3)
    expect(menuItems()).toEqual(['fullScreen', 'activity', 'configure', 'reload', 'stop'])
  })
})

describe('ApplicationFullScreenEscNote (autobyteus-749, VIS-020)', () => {
  afterEach(() => {
    vi.useRealTimers()
    delete (window as unknown as { electronAPI?: unknown }).electronAPI
  })

  it('in the desktop app, says how to leave for 3 s each time Full screen starts; it takes no clicks and is announced', async () => {
    vi.useFakeTimers()
    ;(window as unknown as { electronAPI?: unknown }).electronAPI = {}
    const wrapper = mount(ApplicationFullScreenEscNote, { props: { active: false } })
    expect(wrapper.find('[data-testid="application-full-screen-esc-note"]').exists()).toBe(false)
    await wrapper.setProps({ active: true })
    const note = wrapper.get('[data-testid="application-full-screen-esc-note"]')
    expect(note.attributes('role')).toBe('status')
    expect(note.classes()).toContain('pointer-events-none')
    expect(note.text()).toContain('Esc')
    vi.advanceTimersByTime(2_999)
    await nextTick()
    expect(wrapper.find('[data-testid="application-full-screen-esc-note"]').exists()).toBe(true)
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(wrapper.find('[data-testid="application-full-screen-esc-note"]').exists()).toBe(false)
  })

  it('a browser shows its own note: AutoByteus adds nothing', async () => {
    const wrapper = mount(ApplicationFullScreenEscNote, { props: { active: true } })
    expect(wrapper.find('[data-testid="application-full-screen-esc-note"]').exists()).toBe(false)
  })
})
