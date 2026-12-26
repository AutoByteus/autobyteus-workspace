import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

/**
 * An extension's page learns from its first message what a link from another page asked it to open, once, and Phone
 * Setup opens on its VPN tab (autobyteus-951, extension-contract.md §5).
 */
const { route, replace, push } = vi.hoisted(() => ({
  route: { query: {} as Record<string, string>, hash: '' },
  replace: vi.fn(),
  push: vi.fn(),
}))
vi.mock('vue-router', async (original) => ({
  ...(await original<typeof import('vue-router')>()), useRoute: () => route, useRouter: () => ({ replace, push }),
}))
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ isEmbeddedWindow: true, entryId: 'embedded-local', nodeBaseUrl: '' }),
}))
vi.mock('~/stores/nodeStore', () => ({ useNodeStore: () => ({ getEntryById: () => ({ name: 'Home Mac' }) }) }))
vi.mock('~/stores/extensionsStore', () => ({ useExtensionsStore: () => ({ callAction: vi.fn(), refresh: vi.fn() }) }))
// The frame loads nothing in a test.
vi.mock('~/utils/nodeEndpoints', () => ({ deriveNodeEndpoints: () => ({ rest: 'about:blank#' }) }))

import ExtensionPageFrame from '../ExtensionPageFrame.vue'

const ID = 'private-network-autobyteus'

describe('ExtensionPageFrame', () => {
  const posted = vi.fn()
  const page = { postMessage: posted }
  let wrapper: ReturnType<typeof mount> | null = null

  beforeEach(() => {
    Object.assign(route, { query: {}, hash: '' })
    replace.mockReset().mockImplementation((to: { query: Record<string, string>; hash: string }) => { Object.assign(route, to) })
    push.mockReset()
    posted.mockReset()
    vi.spyOn(HTMLIFrameElement.prototype, 'contentWindow', 'get').mockReturnValue(page as unknown as Window)
  })
  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    vi.restoreAllMocks()
  })

  const load = async (): Promise<unknown> => {
    wrapper ??= mount(ExtensionPageFrame, { props: { extensionId: ID, title: 'AutoByteus VPN' } })
    posted.mockClear()
    await wrapper.get('iframe').trigger('load')
    expect(posted).toHaveBeenCalledOnce()
    return (posted.mock.calls[0]![0] as { open: unknown }).open
  }

  it.each([
    [{ add: 'phone' }, { panel: 'addPhone' }],
    [{ renew: 'dev_90bc' }, { panel: 'newCode', device: 'dev_90bc' }],
  ])('hands a link’s %o to the page it names and takes it out of the address', async (link, open) => {
    Object.assign(route, { query: { extension: ID, ...link }, hash: '#network-providers' })
    expect(await load()).toEqual(open)
    expect(replace.mock.calls).toEqual([[{ query: { extension: ID }, hash: '#network-providers' }]])
    expect(await load()).toBeNull()
  })

  it.each([
    ['names another extension', { extension: 'private-network-tailscale', add: 'phone' }],
    ['asks for nothing', { extension: ID }],
    ['adds something unknown', { extension: ID, add: 'router' }],
  ])('tells the page nothing and leaves the address when the link %s', async (_case, query) => {
    route.query = query as Record<string, string>
    expect(await load()).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })

  it('opens Phone Setup on the VPN tab when the page asks for it', async () => {
    await load()
    window.dispatchEvent(new MessageEvent('message', { data: { openPage: 'phoneSetup' }, source: page as unknown as Window }))
    expect(push.mock.calls).toEqual([[{ path: '/nodes', query: { nodeTab: 'phoneSetup', way: 'vpn' } }]])
  })
})
