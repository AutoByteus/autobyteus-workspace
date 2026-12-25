import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useApplicationRequiredExtensions } from '~/composables/useApplicationRequiredExtensions'

/** autobyteus-72: an answer that arrives late for an application no longer shown is dropped. */
const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://node/rest/' }) }),
}))

const answer = (id: string) => new Response(JSON.stringify({
  requiredExtensions: [{ id, name: id, nameTranslations: null, state: 'off' }],
}), { status: 200 })
/** One pending request per call, settled by the test. */
const pending: Array<{ url: string; settle: (response: Response) => void; fail: () => void }> = []
const flush = async () => { await new Promise((resolve) => setTimeout(resolve, 0)) }

describe('useApplicationRequiredExtensions', () => {
  beforeEach(() => {
    pending.length = 0
    fetchMock.mockReset().mockImplementation((url: string) => new Promise<Response>((resolve, reject) => {
      pending.push({ url, settle: resolve, fail: () => reject(new TypeError('offline')) })
    }))
  })

  it('keeps the shown application\'s answer when an earlier one arrives after it', async () => {
    const applicationId = ref('first app')
    const scope = effectScope()
    const required = scope.run(() => useApplicationRequiredExtensions(applicationId))!
    await flush()
    applicationId.value = 'second'
    await nextTick()
    await flush()
    expect(pending.map((request) => request.url)).toEqual([
      'http://node/rest/applications/first%20app/required-extensions',
      'http://node/rest/applications/second/required-extensions',
    ])

    pending[1]!.settle(answer('for-second'))
    await flush()
    pending[0]!.settle(answer('for-first'))
    await flush()
    expect(required.extensions.map((extension) => extension.id)).toEqual(['for-second'])
    scope.stop()
  })

  it('drops a late Check again of the earlier application, its failure too', async () => {
    const applicationId = ref('first')
    const scope = effectScope()
    const required = scope.run(() => useApplicationRequiredExtensions(applicationId))!
    await flush()
    pending[0]!.settle(answer('for-first'))
    await flush()
    const checking = required.checkAgain()
    await flush()
    expect(required.checking).toBe(true)

    applicationId.value = 'second'
    await nextTick()
    expect(required).toMatchObject({ extensions: [], checking: false, checkFailed: false })
    pending[1]!.fail()
    await checking
    expect(required).toMatchObject({ extensions: [], checking: false, checkFailed: false })
    scope.stop()
  })
})
