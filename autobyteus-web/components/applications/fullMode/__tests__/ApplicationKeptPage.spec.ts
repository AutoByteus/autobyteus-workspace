import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  records: {} as Record<string, unknown>,
  fetchApplicationById: vi.fn(),
  surfaceRetry: vi.fn(),
}))

vi.mock('~/stores/applicationStore', async () => {
  const { reactive } = await import('vue')
  const records = reactive(mocks.records)
  return {
    useApplicationStore: () => ({
      getApplicationById: (id: string) => records[id] ?? null,
      fetchApplicationById: mocks.fetchApplicationById,
      __records: records,
    }),
  }
})
vi.mock('~/components/applications/ApplicationSurface.vue', () => ({
  default: defineComponent({
    name: 'ApplicationSurface',
    props: ['application', 'iframeLaunchId', 'presentation'],
    emits: ['launch-state', 'computer-viewer'],
    setup(_props, { expose }) {
      expose({ retry: mocks.surfaceRetry })
      return () => h('div', { 'data-testid': 'surface' })
    },
  }),
}))

import ApplicationKeptPage from '../ApplicationKeptPage.vue'

const mountPage = () => mount(ApplicationKeptPage, { props: { applicationId: 'app-1', iframeLaunchId: 'launch-1', presentation: 'phone' } })
const launchStates = (wrapper: ReturnType<typeof mountPage>) => (wrapper.emitted('launch-state') ?? []).map(([event]) => event)

describe('ApplicationKeptPage (autobyteus-781)', () => {
  it('reports a record that did not load as a failed launch, and Try again loads it again', async () => {
    mocks.fetchApplicationById.mockRejectedValueOnce(new Error('Failed to fetch'))
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="surface"]').exists()).toBe(false)
    expect(launchStates(wrapper).at(-1)).toEqual({ state: 'failed', reason: 'Failed to fetch' })

    const records = ref(mocks.records)
    mocks.fetchApplicationById.mockImplementationOnce(async (id: string) => {
      records.value[id] = { id, name: 'Atlas Notebook' }
      return records.value[id]
    })
    ;(wrapper.vm as unknown as { retry: () => void }).retry()
    expect(launchStates(wrapper).at(-1)).toEqual({ state: 'waiting_for_ready', reason: null })
    await flushPromises()

    expect(mocks.fetchApplicationById).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[data-testid="surface"]').exists()).toBe(true)
    expect(mocks.surfaceRetry).not.toHaveBeenCalled()
  })

  it('retries the page itself once the record is there', async () => {
    mocks.records['app-2'] = { id: 'app-2', name: 'Signal Desk' }
    const wrapper = mount(ApplicationKeptPage, { props: { applicationId: 'app-2', iframeLaunchId: 'launch-1', presentation: 'phone' } })
    await flushPromises()

    expect(wrapper.find('[data-testid="surface"]').exists()).toBe(true)
    ;(wrapper.vm as unknown as { retry: () => void }).retry()
    expect(mocks.surfaceRetry).toHaveBeenCalledTimes(1)
  })


  it('passes the page\'s computer-viewer request up as it is (autobyteus-986)', async () => {
    mocks.records['app-3'] = { id: 'app-3', name: 'Computer Desk' }
    const wrapper = mount(ApplicationKeptPage, { props: { applicationId: 'app-3', iframeLaunchId: 'launch-1', presentation: 'phone' } })
    await flushPromises()
    const call = { page: { applicationId: 'app-3', iframeLaunchId: 'launch-1', pagePath: '/application-pages/app-3/pass' }, request: { kind: 'watch' }, reply: vi.fn() }
    await wrapper.getComponent({ name: 'ApplicationSurface' }).vm.$emit('computer-viewer', call)
    expect(wrapper.emitted('computer-viewer')).toEqual([[call]])
  })})
