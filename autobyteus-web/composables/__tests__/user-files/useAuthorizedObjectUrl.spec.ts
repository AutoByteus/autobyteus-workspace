import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthorizedObjectUrl, useAuthorizedObjectUrlMap } from '~/composables/useAuthorizedObjectUrl'
import { useMobileNodeSessionStore } from '~/stores/mobileNodeSessionStore'
import type { MobileNodeSession } from '~/types/remoteAccess'

const sessionWithCredential = (credential: string): MobileNodeSession => ({
  entryId: 'mobile-paired-node',
  serverBaseUrl: 'http://node.example',
  credential,
  pairedAt: '2026-07-12T00:00:00.000Z',
  device: {
    deviceId: 'device-1',
    displayName: 'Phone',
    clientFacingBaseUrl: 'http://node.example',
    connectionWay: null,
    createdAt: '2026-07-12T00:00:00.000Z',
    lastSeenAt: null,
    revokedAt: null,
  },
})

const deferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((nextResolve) => {
    resolve = nextResolve
  })
  return { promise, resolve }
}

const blobResponse = (label: string): Response => ({
  ok: true,
  status: 200,
  statusText: 'OK',
  blob: () => Promise.resolve(new Blob([label], { type: 'image/png' })),
}) as Response

describe('useAuthorizedObjectUrlMap credential generations', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('invalidates unchanged sources and commits only the latest credential snapshot', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const sessionStore = useMobileNodeSessionStore()
    const source = '/rest/workspaces/ws/content?path=image.png'
    const requestA = deferred<Response>()
    const requestB = deferred<Response>()
    vi.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => {
      const credential = new Headers(init?.headers).get('Authorization')
      if (credential === 'Bearer credential-a') return requestA.promise
      if (credential === 'Bearer credential-b') return requestB.promise
      throw new Error(`Unexpected credential: ${credential}`)
    })
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:credential-b')
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)

    let resources!: ReturnType<typeof useAuthorizedObjectUrlMap>
    const wrapper = mount(defineComponent({
      setup() {
        resources = useAuthorizedObjectUrlMap(() => [source])
        return () => h('div')
      },
    }), { global: { plugins: [pinia] } })

    expect(resources.resolvedUrlsBySource.value).toEqual({ [source]: source })

    sessionStore.$patch({ session: sessionWithCredential('credential-a') })
    expect(resources.resolvedUrlsBySource.value).toEqual({})

    sessionStore.$patch({ session: sessionWithCredential('credential-b') })
    expect(resources.resolvedUrlsBySource.value).toEqual({})

    requestA.resolve(blobResponse('a'))
    await flushPromises()
    expect(resources.resolvedUrlsBySource.value).toEqual({})
    expect(createObjectUrl).not.toHaveBeenCalled()

    requestB.resolve(blobResponse('b'))
    await flushPromises()
    expect(resources.resolvedUrlsBySource.value).toEqual({ [source]: 'blob:credential-b' })

    sessionStore.$patch({ session: null })
    expect(resources.resolvedUrlsBySource.value).toEqual({ [source]: source })
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:credential-b')

    wrapper.unmount()
  })

  it('restores an unchanged direct source when credential A is removed in flight', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const sessionStore = useMobileNodeSessionStore()
    const source = '/rest/workspaces/ws/content?path=image.png'
    const requestA = deferred<Response>()
    vi.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => {
      const credential = new Headers(init?.headers).get('Authorization')
      if (credential === 'Bearer credential-a') return requestA.promise
      throw new Error(`Unexpected credential: ${credential}`)
    })
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL')

    let resources!: ReturnType<typeof useAuthorizedObjectUrlMap>
    const wrapper = mount(defineComponent({
      setup() {
        resources = useAuthorizedObjectUrlMap(() => [source])
        return () => h('div')
      },
    }), { global: { plugins: [pinia] } })

    expect(resources.resolvedUrlsBySource.value).toEqual({ [source]: source })

    sessionStore.$patch({ session: sessionWithCredential('credential-a') })
    expect(resources.resolvedUrlsBySource.value).toEqual({})

    sessionStore.$patch({ session: null })
    expect(resources.resolvedUrlsBySource.value).toEqual({ [source]: source })

    requestA.resolve(blobResponse('stale-a'))
    await flushPromises()
    expect(resources.resolvedUrlsBySource.value).toEqual({ [source]: source })
    expect(createObjectUrl).not.toHaveBeenCalled()

    wrapper.unmount()
  })
})

// autobyteus-1002 REQ-003, REQ-005: several pictures of one message on a slow link.
describe('useAuthorizedObjectUrlMap reads its protected sources one after another', () => {
  const [A, B, C] = ['a', 'b', 'c'].map((name) => `/rest/node-files/content?path=%2F${name}.png`) as [string, string, string]
  let answers: Map<string, ReturnType<typeof deferred<Response>>>
  let requested: string[]
  let revoked: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.restoreAllMocks()
    answers = new Map()
    requested = []
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input)
      requested.push(url)
      answers.set(url, deferred<Response>())
      return answers.get(url)!.promise
    })
    let objectUrls = 0
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:${++objectUrls}`)
    revoked = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  })

  const mountMap = (initial: string[], credential: string | null = 'credential-a') => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const sessionStore = useMobileNodeSessionStore()
    if (credential) sessionStore.$patch({ session: sessionWithCredential(credential) })
    const sources = ref(initial)
    let map!: ReturnType<typeof useAuthorizedObjectUrlMap>
    const wrapper = mount(defineComponent({
      setup() {
        map = useAuthorizedObjectUrlMap(() => sources.value)
        return () => h('div')
      },
    }), { global: { plugins: [pinia] } })
    const answer = async (url: string, response: Response = blobResponse(url)) => {
      answers.get(url)!.resolve(response)
      await flushPromises()
    }
    return { map, sources, sessionStore, wrapper, answer }
  }

  it('publishes each as it arrives, in listed order, with a failed one among them', async () => {
    const { map, answer } = mountMap([A, B, C])
    expect(requested).toEqual([A])
    await answer(A)
    expect(map.resolvedUrlsBySource.value).toEqual({ [A]: 'blob:1' })
    expect(requested).toEqual([A, B])

    await answer(B, new Response('gone', { status: 404, statusText: 'Not Found' }))
    expect(map.errorsBySource.value).toEqual({ [B]: expect.stringContaining('404') })
    expect(requested).toEqual([A, B, C])
    await answer(C)
    expect(map.resolvedUrlsBySource.value).toEqual({ [A]: 'blob:1', [C]: 'blob:2' })
  })

  it('a list that grows keeps what is shown and reads only the new source', async () => {
    const { map, sources, answer } = mountMap([A])
    await answer(A)
    sources.value = [A, B]
    expect(map.resolvedUrlsBySource.value).toEqual({ [A]: 'blob:1' })
    await answer(B)
    expect(map.resolvedUrlsBySource.value).toEqual({ [A]: 'blob:1', [B]: 'blob:2' })
    expect(requested).toEqual([A, B])
    expect(revoked).not.toHaveBeenCalled()
  })

  it('a source that is no longer listed is dropped and revoked; the others stay', async () => {
    const { map, sources, answer } = mountMap([A, B])
    await answer(A)
    await answer(B)
    sources.value = [B]
    expect(map.resolvedUrlsBySource.value).toEqual({ [B]: 'blob:2' })
    expect(revoked.mock.calls).toEqual([['blob:1']])
    expect(requested).toEqual([A, B])
  })

  it('a source dropped while it is read does not hold up the next one, and its answer is ignored', async () => {
    const { map, sources, answer } = mountMap([A, B])
    sources.value = [B]
    expect(requested).toEqual([A, B])
    await answer(A)
    expect(URL.createObjectURL).not.toHaveBeenCalled()
    await answer(B)
    expect(map.resolvedUrlsBySource.value).toEqual({ [B]: 'blob:1' })
  })

  it('a changed key drops and reads everything again, a failed source too', async () => {
    const { map, sessionStore, answer } = mountMap([A, B])
    await answer(A)
    await answer(B, new Response('gone', { status: 404, statusText: 'Not Found' }))
    sessionStore.$patch({ session: sessionWithCredential('credential-b') })
    expect(map.resolvedUrlsBySource.value).toEqual({})
    expect(map.errorsBySource.value).toEqual({})
    expect(revoked.mock.calls).toEqual([['blob:1']])
    await answer(A)
    await answer(B)
    expect(map.resolvedUrlsBySource.value).toEqual({ [A]: 'blob:2', [B]: 'blob:3' })
    expect(requested).toEqual([A, B, A, B])
  })

  it('reads nothing more after unmount and revokes what it made', async () => {
    const { wrapper, answer } = mountMap([A, B, C])
    await answer(A)
    wrapper.unmount()
    expect(revoked.mock.calls).toEqual([['blob:1']])
    await answer(B)
    expect(requested).toEqual([A, B])
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
  })

  it('without a phone key every source is its own URL at once, and nothing is read', () => {
    const { map } = mountMap([A, B], null)
    expect(map.resolvedUrlsBySource.value).toEqual({ [A]: A, [B]: B })
    expect(requested).toEqual([])
  })
})

describe('useAuthorizedObjectUrl while a protected file downloads on the phone (autobyteus-572 D-2)', () => {
  it('is loading with rising progress, then resolves to an object URL and clears both', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useMobileNodeSessionStore().$patch({ session: sessionWithCredential('credential-a') })
    let push!: (bytes: Uint8Array | null) => void
    const body = new ReadableStream<Uint8Array>({ start(controller) { push = (bytes) => (bytes ? controller.enqueue(bytes) : controller.close()) } })
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body, { status: 200, headers: { 'content-length': '10', 'content-type': 'video/mp4' } }))
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:video-1')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)

    let media!: ReturnType<typeof useAuthorizedObjectUrl>
    const wrapper = mount(defineComponent({
      setup() {
        media = useAuthorizedObjectUrl(() => '/rest/workspaces/ws/content?path=big.mp4')
        return () => h('div')
      },
    }), { global: { plugins: [pinia] } })

    expect(media.loading.value).toBe(true)
    expect(media.resolvedUrl.value).toBeNull()
    await flushPromises()
    push(new Uint8Array(6))
    await flushPromises()
    expect(media.progress.value).toEqual({ loaded: 6, total: 10 })
    push(new Uint8Array(4)); push(null)
    await flushPromises()
    expect(media.loading.value).toBe(false)
    expect(media.progress.value).toBeNull()
    expect(media.resolvedUrl.value).toBe('blob:video-1')
    wrapper.unmount()
  })

  it('a failed download ends loading with the error', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useMobileNodeSessionStore().$patch({ session: sessionWithCredential('credential-a') })
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('gone', { status: 404, statusText: 'Not Found' }))
    let media!: ReturnType<typeof useAuthorizedObjectUrl>
    const wrapper = mount(defineComponent({
      setup() {
        media = useAuthorizedObjectUrl(() => '/rest/workspaces/ws/content?path=gone.mp4')
        return () => h('div')
      },
    }), { global: { plugins: [pinia] } })
    await flushPromises()
    expect(media.loading.value).toBe(false)
    expect(media.error.value).toContain('404')
    wrapper.unmount()
  })

  it('a desktop window (no phone key) gets the URL at once and never loads', () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    let media!: ReturnType<typeof useAuthorizedObjectUrl>
    const wrapper = mount(defineComponent({
      setup() {
        media = useAuthorizedObjectUrl(() => '/rest/workspaces/ws/content?path=big.mp4')
        return () => h('div')
      },
    }), { global: { plugins: [pinia] } })
    expect(media.loading.value).toBe(false)
    expect(media.resolvedUrl.value).toBe('/rest/workspaces/ws/content?path=big.mp4')
    wrapper.unmount()
  })
})
