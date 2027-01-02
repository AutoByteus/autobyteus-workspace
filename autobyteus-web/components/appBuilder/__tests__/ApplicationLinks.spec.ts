import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import MarkdownRenderer from '~/components/conversation/segments/renderer/MarkdownRenderer.vue'
import { useApplicationStore } from '~/stores/applicationStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { nodeApplication, catalogAnswer } from '~/test-support/applicationCatalogFixture'

const io = vi.hoisted(() => ({ query: vi.fn(), openApplication: vi.fn(), retain: vi.fn(), release: vi.fn() }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }))
vi.mock('~/composables/useApplicationOpening', () => ({ useApplicationOpening: () => io }))
vi.mock('~/services/runningApplications/runningApplicationsFeed', () => ({ getRunningApplicationsFeed: () => io }))
vi.mock('~/components/conversation/segments/renderer/MermaidDiagram.vue', () => ({ default: {} }))

beforeEach(() => {
  vi.clearAllMocks()
  setActivePinia(createPinia())
  vi.spyOn(useWindowNodeContextStore(), 'waitForBoundBackendReady').mockResolvedValue(true)
  io.retain.mockReturnValue(io.release)
})

describe('Markdown in conversations', () => {
  it('holds a feed, waits for the first list, and follows removal and reinstall even in a chat opened first', async () => {
    const app = nodeApplication({ id: 'm', localApplicationId: 'maps', name: 'Maps' })
    let answer!: (result: unknown) => void
    io.query.mockReturnValueOnce(new Promise(resolve => { answer = resolve }))
    const link = '[Open Maps](/applications/maps)'
    const wrapper = mount(MarkdownRenderer, { props: {
      content: link + '\n\nSee ' + link + '.', enableEventMonitorFileActions: true,
    } })
    await flushPromises()
    expect(io.retain).toHaveBeenCalledOnce()
    const first = wrapper.get('a')
    expect(first.classes()).not.toContain('app-open-button')
    await first.trigger('click')
    expect(io.openApplication).not.toHaveBeenCalled()
    answer(catalogAnswer([app]))
    await flushPromises()
    expect(io.openApplication).toHaveBeenCalledWith('m')
    expect(wrapper.findAll('.app-open-button')).toHaveLength(1)
    expect(wrapper.findAll('a[href]')).toHaveLength(2)
    io.query.mockResolvedValueOnce(catalogAnswer([]))
    await useApplicationStore().fetchApplications(true)
    await nextTick()
    expect(wrapper.findAll('a[href]')).toHaveLength(0)
    expect(wrapper.text()).toContain('Open Maps')
    io.query.mockResolvedValueOnce(catalogAnswer([app]))
    await useApplicationStore().fetchApplications(true)
    expect(wrapper.findAll('.app-open-button')).toHaveLength(1)
    expect(wrapper.emitted('file-path-action')).toBeUndefined()
    wrapper.unmount()
    expect(io.release).toHaveBeenCalledOnce()
  })
})
