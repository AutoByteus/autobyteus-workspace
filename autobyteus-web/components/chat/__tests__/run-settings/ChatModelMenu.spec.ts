import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import ChatModelMenu from '../../ChatModelMenu.vue'

const { SIGN_IN_REASON } = vi.hoisted(() => ({
  SIGN_IN_REASON: "Not signed in on this node. Run `agy` to sign in.",
}))
const model = (llmModelIdentifier: string) => ({
  runtimeKind: 'autobyteus', llmModelIdentifier, label: llmModelIdentifier, secondary: null, recommended: false,
  providerName: 'Provider', displayName: null, canonicalName: null,
})
vi.mock('~/composables/chat/useChatModelCatalog', () => ({
  useChatModelCatalog: () => ({
    runtimes: ref([
      { runtimeKind: 'autobyteus', label: 'AutoByteus', enabled: true, reason: null },
      { runtimeKind: 'antigravity_cli', label: 'Antigravity CLI', enabled: false, reason: SIGN_IN_REASON },
      { runtimeKind: 'grok_build', label: 'Grok Build', enabled: false, reason: null },
    ]),
    enabledRuntimeKinds: ref(['autobyteus']),
    ensureAvailability: vi.fn(async () => undefined),
    ensureCatalog: vi.fn(),
    refreshCatalog: vi.fn(),
    refreshModelList: vi.fn(),
    catalogRefreshing: () => false,
    catalogRefreshFailed: () => false,
    catalogState: () => 'ready',
    modelGroups: () => [{ providerName: 'Provider', models: [model('m-1'), model('m-2')] }],
    modelCount: () => 2,
    isSearching: () => false,
    search: () => [],
  }),
}))

const rect = (top: number, height: number, right = 900) => ({ top, bottom: top + height, left: right - 300, right, width: 300, height, x: right - 300, y: top, toJSON: () => ({}) }) as DOMRect

let wrapper: VueWrapper | null = null
const mountMenu = () => {
  wrapper = mount(ChatModelMenu, {
    props: { runtimeKind: 'autobyteus', llmModelIdentifier: 'm-1', modelLabel: 'm-1' },
    attachTo: document.body,
  })
  return wrapper
}
const open = async (menu: VueWrapper, rootTop: number) => {
  vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({ position: 'relative' }) as CSSStyleDeclaration)
  vi.spyOn(menu.element, 'getBoundingClientRect').mockReturnValue(rect(rootTop, 28))
  await menu.get('[data-test="chat-model-trigger"]').trigger('click')
  await flushPromises()
}
const openFlyout = async (menu: VueWrapper, rowBottom: number) => {
  const row = menu.get('[data-test="chat-runtime-autobyteus"]')
  vi.spyOn(row.element, 'getBoundingClientRect').mockReturnValue(rect(rowBottom - 32, 32))
  await row.trigger('click')
  await flushPromises()
  return menu.get('[data-test="chat-model-submenu"]')
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('ChatModelMenu placement', () => {
  it('opens above its trigger with a height limit and without clipping the side submenu (AC-002)', async () => {
    vi.stubGlobal('innerWidth', 1512)
    vi.stubGlobal('innerHeight', 952)
    const menu = mountMenu()
    await open(menu, 604)

    const box = menu.get('[data-test="chat-model-menu"]')
    expect(box.classes()).toEqual(expect.arrayContaining(['absolute', 'right-0', 'bottom-full', 'mb-1.5']))
    expect(box.classes()).not.toContain('top-full')
    expect((box.element as HTMLElement).style.maxHeight).toBe('360px')
    expect(box.classes().some((name) => name.startsWith('overflow'))).toBe(false)
  })

  it('shrinks instead of flipping down in a short window (AC-004)', async () => {
    vi.stubGlobal('innerWidth', 1024)
    vi.stubGlobal('innerHeight', 440)
    const menu = mountMenu()
    await open(menu, 300)

    const box = menu.get('[data-test="chat-model-menu"]')
    expect(box.classes()).toContain('bottom-full')
    expect((box.element as HTMLElement).style.maxHeight).toBe('278px')
  })

  it('bottom-aligns the runtime submenu so it grows upward, with a 320px list limit (AC-002)', async () => {
    vi.stubGlobal('innerWidth', 1512)
    vi.stubGlobal('innerHeight', 952)
    const menu = mountMenu()
    await open(menu, 604)
    // The menu ends at 600, its runtime's row at 540: not the last row.
    vi.spyOn(menu.get('[data-test="chat-model-menu"]').element, 'getBoundingClientRect').mockReturnValue(rect(240, 360))
    const submenu = await openFlyout(menu, 540)

    const style = (submenu.element as HTMLElement).style
    expect(style.bottom).toBe('55px')
    expect(style.top).toBe('')
    const list = submenu.element.firstElementChild as HTMLElement
    expect(list.classList.contains('overflow-y-auto')).toBe(true)
    expect(list.style.maxHeight).toBe('320px')
    expect(submenu.findAll('[role="menuitemradio"]')).toHaveLength(2)
  })

  it('limits the submenu list to the space above its runtime row (AC-004)', async () => {
    vi.stubGlobal('innerWidth', 1024)
    vi.stubGlobal('innerHeight', 440)
    const menu = mountMenu()
    await open(menu, 300)
    const submenu = await openFlyout(menu, 289.6)

    // floor(289.6 + 5 − 12 − 10)
    expect((submenu.element.firstElementChild as HTMLElement).style.maxHeight).toBe('272px')
  })

  it('keeps the bottom sheet and drill-in below 640px wide (AC-005)', async () => {
    vi.stubGlobal('innerWidth', 390)
    vi.stubGlobal('innerHeight', 844)
    const menu = mountMenu()
    await open(menu, 700)

    const box = menu.get('[data-test="chat-model-menu"]')
    expect(box.classes()).toEqual(expect.arrayContaining(['fixed', 'inset-x-2', 'bottom-2', 'max-h-[80vh]']))
    expect(box.classes()).not.toContain('bottom-full')
    expect((box.element as HTMLElement).style.maxHeight).toBe('')

    await menu.get('[data-test="chat-runtime-autobyteus"]').trigger('click')
    await flushPromises()
    expect(menu.find('[data-test="chat-model-submenu"]').exists()).toBe(false)
    expect(menu.find('[data-test="chat-model-drill-back"]').exists()).toBe(true)
  })
})

describe('ChatModelMenu unavailable runtimes (AC-003)', () => {
  it('labels an unavailable runtime "Unavailable" and shows its reason under the name', async () => {
    vi.stubGlobal('innerWidth', 1512)
    vi.stubGlobal('innerHeight', 952)
    const menu = mountMenu()
    await open(menu, 604)

    const agy = menu.get('[data-test="chat-runtime-antigravity_cli"]')
    expect(agy.attributes('aria-disabled')).toBe('true')
    expect(agy.attributes('title')).toBe(SIGN_IN_REASON)
    expect(agy.get('[data-test="chat-runtime-unavailable"]').text()).toBe('Unavailable')
    const reason = agy.get('[data-test="chat-runtime-reason"]')
    expect(reason.text()).toBe(SIGN_IN_REASON)
    expect(reason.classes()).toEqual(expect.arrayContaining(['line-clamp-2', 'whitespace-normal', 'text-xs']))
    expect(menu.text()).not.toMatch(/not installed/i)

    await agy.trigger('click')
    await flushPromises()
    expect(menu.find('[data-test="chat-model-submenu"]').exists()).toBe(false)
  })

  it('shows only the label for an unavailable runtime without a reason', async () => {
    vi.stubGlobal('innerWidth', 1512)
    vi.stubGlobal('innerHeight', 952)
    const menu = mountMenu()
    await open(menu, 604)

    const grok = menu.get('[data-test="chat-runtime-grok_build"]')
    expect(grok.get('[data-test="chat-runtime-unavailable"]').text()).toBe('Unavailable')
    expect(grok.find('[data-test="chat-runtime-reason"]').exists()).toBe(false)
    expect(grok.attributes('title')).toBeUndefined()
  })

  it('skips unavailable runtimes with the arrow keys', async () => {
    vi.stubGlobal('innerWidth', 1512)
    vi.stubGlobal('innerHeight', 952)
    const menu = mountMenu()
    await open(menu, 604)

    const autobyteus = menu.get('[data-test="chat-runtime-autobyteus"]')
    ;(autobyteus.element as HTMLElement).focus()
    await autobyteus.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement?.getAttribute('data-runtime')).not.toBe('antigravity_cli')
    expect(document.activeElement?.getAttribute('data-runtime')).not.toBe('grok_build')
  })
})

describe('ChatModelMenu with no runtime chosen yet (autobyteus-313: the Model Router before it is set)', () => {
  it('the trigger asks for a model and names no runtime', () => {
    wrapper = mount(ChatModelMenu, { props: { runtimeKind: '', llmModelIdentifier: '', modelLabel: '' }, attachTo: document.body })
    const trigger = wrapper.get('[data-test="chat-model-trigger"]')
    const text = trigger.text().replace(/\s+/g, ' ').trim()
    expect(text).toMatch(/^Choose/)
    expect(text).not.toMatch(/AutoByteus|Codex|Claude|Antigravity|Grok/)
    expect(trigger.attributes('title')).toBeUndefined()
    expect(trigger.attributes('aria-label')).toBe(text)
  })
})

describe('ChatModelMenu runtime name (autobyteus-320, AC-003)', () => {
  it.each([
    ['claude_agent_sdk', 'Claude Agent SDK'],
    ['codex_app_server', 'Codex App Server'],
    ['antigravity_cli', 'Antigravity CLI'],
  ])('the chat footer names %s by its full name', (runtimeKind, name) => {
    wrapper = mount(ChatModelMenu, { props: { runtimeKind, llmModelIdentifier: 'm-1', modelLabel: 'Model One' }, attachTo: document.body })
    const trigger = wrapper.get('[data-test="chat-model-trigger"]')
    expect(trigger.text()).toContain(name)
    expect(trigger.attributes('title')).toBe(`Model One · ${name}`)
  })
})

describe('ChatModelMenu with another source and a suggestion (autobyteus-83: the failed-turn picker)', () => {
  const only = (llmModelIdentifier: string) => ({ ...model(llmModelIdentifier), runtimeKind: 'codex_app_server', providerName: 'Codex' })
  const catalog = {
    runtimes: ref([{ runtimeKind: 'codex_app_server', label: 'Codex App Server', enabled: true, reason: null }]),
    enabledRuntimeKinds: ref(['codex_app_server']),
    ensureAvailability: vi.fn(async () => undefined),
    ensureCatalog: vi.fn(),
    refreshCatalog: vi.fn(),
    refreshModelList: vi.fn(),
    catalogRefreshing: () => false,
    catalogRefreshFailed: () => false,
    catalogState: () => 'ready',
    modelGroups: () => [{ providerName: 'Codex', models: [only('gpt-a'), only('gpt-b')] }],
    modelCount: () => 2,
    isSearching: () => false,
    search: () => [],
  }
  const mountPicker = (suggested: ReturnType<typeof only> | null) => {
    wrapper = mount(ChatModelMenu, {
      props: { runtimeKind: '', llmModelIdentifier: '', modelLabel: '', catalog: catalog as never, suggested, drillIn: true },
      attachTo: document.body,
    })
    return wrapper
  }

  it('lists the given source\'s runtimes in place of the chat\'s own, and picks a model it lists', async () => {
    const menu = mountPicker(null)
    await open(menu, 604)
    expect(menu.findAll('[data-test^="chat-runtime-"]').map((row) => row.attributes('data-test'))).toEqual(['chat-runtime-codex_app_server'])
    await menu.get('[data-test="chat-runtime-codex_app_server"]').trigger('click')
    await flushPromises()
    expect(menu.findAll('[role="menuitemradio"]')).toHaveLength(2)
    await menu.findAll('[role="menuitemradio"]')[1]!.trigger('click')
    expect(menu.emitted('select')).toEqual([[{ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-b' }]])
  })

  it('a suggestion is listed first under "Suggested", before the runtimes, and picking it selects it', async () => {
    const menu = mountPicker(only('gpt-b'))
    await open(menu, 604)
    const suggested = menu.get('[data-test="chat-model-suggested"]')
    expect(suggested.attributes('aria-label')).toBe('Suggested: gpt-b')
    const items = menu.get('[data-test="chat-model-menu"]').text()
    expect(items.indexOf('Suggested')).toBeLessThan(items.indexOf('Runtimes'))
    await suggested.trigger('click')
    expect(menu.emitted('select')).toEqual([[{ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-b' }]])
  })

  it('with no suggestion there is no Suggested section', async () => {
    const menu = mountPicker(null)
    await open(menu, 604)
    expect(menu.find('[data-test="chat-model-suggested"]').exists()).toBe(false)
  })
})

describe('ChatModelMenu side submenu beside the scrolling list (autobyteus-784)', () => {
  const twoRuntimes = {
    runtimes: ref([
      { runtimeKind: 'autobyteus', label: 'AutoByteus', enabled: true, reason: null },
      { runtimeKind: 'codex_app_server', label: 'Codex App Server', enabled: true, reason: null },
    ]),
    enabledRuntimeKinds: ref(['autobyteus', 'codex_app_server']),
    ensureAvailability: vi.fn(async () => undefined),
    ensureCatalog: vi.fn(),
    refreshCatalog: vi.fn(),
    refreshModelList: vi.fn(),
    catalogRefreshing: () => false,
    catalogRefreshFailed: () => false,
    catalogState: () => 'ready',
    modelGroups: () => [{ providerName: 'Provider', models: [model('m-1'), model('m-2')] }],
    modelCount: () => 2,
    isSearching: () => false,
    search: () => [],
  }
  const openTwo = async (drillIn = false) => {
    vi.stubGlobal('innerWidth', 1512)
    vi.stubGlobal('innerHeight', 952)
    wrapper = mount(ChatModelMenu, {
      props: { runtimeKind: 'autobyteus', llmModelIdentifier: 'm-1', modelLabel: 'm-1', catalog: twoRuntimes as never, drillIn },
      attachTo: document.body,
    })
    await open(wrapper, 604)
    return wrapper
  }
  const row = (menu: VueWrapper, runtimeKind: string) => menu.get(`[data-test="chat-runtime-${runtimeKind}"]`).element.parentElement!
  const send = async (element: Element, type: 'mouseenter' | 'scroll') => {
    element.dispatchEvent(new Event(type))
    await nextTick()
  }
  const shown = (menu: VueWrapper) => menu.find('[data-test="chat-model-submenu"]')

  afterEach(() => vi.useRealTimers())

  it('keeps the runtime it opened when the pointer crosses another row on its way into the submenu', async () => {
    const menu = await openTwo()
    vi.useFakeTimers()
    await send(row(menu, 'autobyteus'), 'mouseenter')
    expect(shown(menu).attributes('data-submenu-runtime')).toBe('autobyteus')

    await send(row(menu, 'codex_app_server'), 'mouseenter')
    await send(shown(menu).element, 'mouseenter')
    await vi.advanceTimersByTimeAsync(200)
    expect(shown(menu).attributes('data-submenu-runtime')).toBe('autobyteus')

    // Resting on the other row still switches.
    await send(row(menu, 'codex_app_server'), 'mouseenter')
    await vi.advanceTimersByTimeAsync(200)
    expect(shown(menu).attributes('data-submenu-runtime')).toBe('codex_app_server')
  })

  it('closes the submenu when the runtime list is scrolled, as its row has moved', async () => {
    const menu = await openTwo()
    await menu.get('[data-test="chat-runtime-autobyteus"]').trigger('click')
    await flushPromises()
    expect(shown(menu).exists()).toBe(true)

    await send(row(menu, 'autobyteus').parentElement!, 'scroll')

    expect(shown(menu).exists()).toBe(false)
  })

  it('keeps a drilled-in runtime open when its models are scrolled', async () => {
    const menu = await openTwo(true)
    await menu.get('[data-test="chat-runtime-autobyteus"]').trigger('click')
    await flushPromises()
    const list = menu.get('[role="menuitemradio"]').element.closest('.overflow-y-auto')!

    await send(list, 'scroll')

    expect(menu.find('[data-test="chat-model-drill-back"]').exists()).toBe(true)
    expect(menu.findAll('[role="menuitemradio"]')).toHaveLength(2)
  })
})
