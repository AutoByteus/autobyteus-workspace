import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'

type Subject = { kind: 'agent' | 'team'; id: string; name: string; description?: string }

const mocks = vi.hoisted(() => ({ store: null as any }))
vi.mock('~/stores/agentBuilderStore', async () => {
  const { reactive } = await import('vue')
  mocks.store = reactive({})
  return { useAgentBuilderStore: () => mocks.store }
})
vi.mock('~/composables/builder/agentBuilderComposerTarget', () => ({ createAgentBuilderComposerTarget: () => ({ send: vi.fn() }) }))

import BuilderList from '../BuilderList.vue'
import BuilderMain from '../BuilderMain.vue'
import BuilderTitle from '../BuilderTitle.vue'
import { START_SURFACE_SIDE } from '~/composables/layout/useStartSurfaceTools'

const writer: Subject = { kind: 'agent', id: 'writer', name: 'Documentation Writer', description: 'Writes the docs' }
const tester: Subject = { kind: 'agent', id: 'tester', name: 'Tester' }
const writers: Subject = { kind: 'team', id: 'writers', name: 'Writers', description: 'A team' }
const builder: Subject = { kind: 'team', id: 'creator', name: 'Agent Package Creator' }

const focusEnd = vi.fn()
/** Stands for New chat's composer: its chips and the classes of its field. */
const Composer = defineComponent({
  props: { placeholder: String, sendable: Boolean, fieldClass: String, mentionSource: Object },
  setup(props, { slots, expose }) {
    expose({ focusEnd })
    return () => h('div', {
      'data-test': 'composer', 'data-placeholder': props.placeholder, 'data-sendable': String(props.sendable),
      'data-mentions': String(props.mentionSource), class: props.fieldClass,
    }, slots.chips?.())
  },
})

const side = { width: { value: 0 }, closeDrawer: vi.fn() }
const wrappers: VueWrapper[] = []
const keep = <T extends VueWrapper>(wrapper: T): T => { wrappers.push(wrapper); return wrapper }
const global = {
  provide: { [START_SURFACE_SIDE as symbol]: side },
  stubs: { RunDraftComposer: Composer, BuilderInfo: true },
}
const openMain = () => {
  const routes = ['/', '/settings'].map((path) => ({ path, component: { template: '<div />' } }))
  const router = createRouter({ history: createMemoryHistory(), routes })
  return keep(mount(BuilderMain, { global: { ...global, plugins: [createPinia(), router], components: { NuxtLink: RouterLink } } }))
}
const openList = () => keep(mount(BuilderList, { attachTo: document.body, global }))

beforeEach(() => {
  setActivePinia(createPinia())
  window.localStorage.clear()
  vi.clearAllMocks()
  Object.assign(mocks.store, {
    presence: 'ready', builders: [builder], builder, draft: { id: 'draft-1' }, actions: {}, subject: null, subjects: [writer, tester, builder, writers],
    ideaInField: null, focusRequests: 0, dragged: null, carrying: false,
    put: vi.fn(), writeIdea: vi.fn(), chooseBuilder: vi.fn(),
  })
})
afterEach(() => { wrappers.splice(0).forEach((wrapper) => wrapper.unmount()) })

describe('the field of the Agent Builder page (autobyteus-927)', () => {
  it('is New chat\'s composer without `@`, and asks what to make while nobody is in it', () => {
    const composer = openMain().get('[data-test="composer"]')

    expect(composer.attributes('data-sendable')).toBe('false')
    expect(composer.attributes('data-mentions')).toBe('null')
    expect(composer.attributes('data-placeholder')).toBe('What is your task?')
  })

  it('holds the agent put into it as a chip, which can be sent with no word and taken out again', async () => {
    mocks.store.subject = writer
    const wrapper = openMain()

    expect(wrapper.get('[data-test="builder-chip"]').text()).toContain('Documentation Writer')
    expect(wrapper.get('[data-test="composer"]').attributes('data-sendable')).toBe('true')
    await wrapper.get('[data-test="builder-chip-remove"]').trigger('click')
    expect(mocks.store.put).toHaveBeenCalledWith(null)
  })

  it('writes a sentence into the field on a click', async () => {
    const wrapper = openMain()

    await wrapper.get('[data-test="builder-idea-video"]').trigger('click')

    expect(mocks.store.writeIdea).toHaveBeenCalledWith('video', expect.stringContaining('video'))
  })

  it('takes the agent dragged onto the page, anywhere, and lights the field up meanwhile', async () => {
    const wrapper = openMain()
    const page = wrapper.get('[data-test="builder-main"] > div')
    mocks.store.dragged = writer
    await nextTick()
    expect(wrapper.get('[data-test="composer"]').classes()).toContain('!border-blue-400')

    const over = new Event('dragover', { bubbles: true, cancelable: true })
    page.element.dispatchEvent(over)
    await nextTick()
    expect(over.defaultPrevented).toBe(true)
    expect(wrapper.get('[data-test="composer"]').classes()).toContain('!border-blue-500')

    await page.trigger('drop')
    expect(mocks.store.put).toHaveBeenCalledWith(writer)
    expect(side.closeDrawer).toHaveBeenCalled()
    expect(mocks.store.dragged).toBeNull()
  })

  it('leaves a dragged file to the field', async () => {
    const wrapper = openMain()

    const over = new Event('dragover', { bubbles: true, cancelable: true })
    wrapper.get('[data-test="builder-main"] > div').element.dispatchEvent(over)
    await wrapper.get('[data-test="builder-main"] > div').trigger('drop')

    expect(over.defaultPrevented).toBe(false)
    expect(mocks.store.put).not.toHaveBeenCalled()
  })

  it('takes the cursor behind the text when something was put into the field', async () => {
    openMain()
    mocks.store.focusRequests += 1
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(focusEnd).toHaveBeenCalled()
  })

  it('says which package is missing where there is no builder, with both ways to it', () => {
    Object.assign(mocks.store, { presence: 'missing', builders: [], builder: null, draft: null })
    const wrapper = openMain()

    expect(wrapper.find('[data-test="composer"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="builder-package"]').text()).toBe('Agent Builder needs the AutoByteus agent package. Add it in Settings.')
    expect(wrapper.get('[data-test="builder-package-github"]').attributes('href')).toBe('https://github.com/AutoByteus/autobyteus-agents')
    expect(wrapper.getComponent(RouterLink).attributes('data-test')).toBe('builder-package-settings')
    expect(wrapper.getComponent(RouterLink).props('to')).toEqual({
      path: '/settings', query: { section: 'agent-packages', source: 'https://github.com/AutoByteus/autobyteus-agents' },
    })
  })

  it('shows neither while the lists are not read', () => {
    Object.assign(mocks.store, { presence: 'unknown', builders: [], builder: null, draft: null })
    const wrapper = openMain()

    expect(wrapper.find('[data-test="composer"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="builder-package"]').exists()).toBe(false)
  })
})

describe('who does the work (autobyteus-927)', () => {
  it('offers no choice where there is one builder', () => {
    const wrapper = keep(mount(BuilderTitle, { props: { builders: [builder], current: builder } }))

    expect(wrapper.find('[data-test="builder-choice"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="builder-current"]').text()).toContain('Agent Package Creator')
  })

  it('lets him choose among several', async () => {
    const other: Subject = { kind: 'agent', id: 'other', name: 'Other Builder' }
    const wrapper = keep(mount(BuilderTitle, { props: { builders: [builder, other], current: builder } }))

    await wrapper.get('[data-test="builder-choice"]').trigger('click')
    expect(wrapper.get('[data-test="builder-choice-creator"]').attributes('aria-checked')).toBe('true')
    await wrapper.get('[data-test="builder-choice-other"]').trigger('click')

    expect(wrapper.emitted('choose')).toEqual([[other]])
    expect(wrapper.find('[data-test="builder-choice-menu"]').exists()).toBe(false)
  })
})

describe('the tab Builder (autobyteus-927)', () => {
  const names = (wrapper: VueWrapper) => wrapper.findAll('li button').map((row) => row.text())

  it('lists agents and teams apart, and remembers which he used', async () => {
    const wrapper = openList()
    expect(names(wrapper)).toHaveLength(2)

    await wrapper.get('[data-test="builder-tab-team"]').trigger('click')
    expect(names(wrapper)).toEqual([expect.stringContaining('Agent Package Creator'), expect.stringContaining('Writers')])
    wrapper.unmount()
    wrappers.pop()

    expect(openList().get('[data-test="builder-tab-team"]').attributes('aria-selected')).toBe('true')
  })

  it('finds by name and description, and says when the other list has it', async () => {
    const wrapper = openList()
    await wrapper.get('[data-test="builder-list-search"]').setValue('docs')
    expect(names(wrapper)).toEqual([expect.stringContaining('Documentation Writer')])

    await wrapper.get('[data-test="builder-list-search"]').setValue('a team')
    expect(names(wrapper)).toEqual([])
    await wrapper.get('[data-test="builder-list-other"]').trigger('click')
    expect(names(wrapper)).toEqual([expect.stringContaining('Writers')])
  })

  it('puts a clicked row into the field, and marks it', async () => {
    mocks.store.subject = writer
    const wrapper = openList()
    expect(wrapper.get('[data-test="builder-subject-writer"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-test="builder-subject-tester"]').attributes('aria-pressed')).toBe('false')

    await wrapper.get('[data-test="builder-subject-tester"]').trigger('click')

    expect(mocks.store.put).toHaveBeenCalledWith(tester)
    expect(side.closeDrawer).toHaveBeenCalled()
  })

  it('carries a dragged row, and lets go of it when the drag ends', async () => {
    const wrapper = openList()
    const row = wrapper.get('[data-test="builder-subject-writer"]')

    await row.trigger('dragstart', { dataTransfer: { setData: vi.fn(), setDragImage: vi.fn() } })
    expect(mocks.store.dragged).toEqual(writer)
    await new Promise((resolve) => setTimeout(resolve, 0))
    await flushPromises()
    expect(mocks.store.carrying).toBe(true)

    await row.trigger('dragend')
    expect({ dragged: mocks.store.dragged, carrying: mocks.store.carrying }).toEqual({ dragged: null, carrying: false })
  })
})
