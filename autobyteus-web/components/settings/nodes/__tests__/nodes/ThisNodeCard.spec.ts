import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'

const h = vi.hoisted(() => ({ windowNode: null as any }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => h.windowNode }))
vi.mock('~/services/qr/qrCodeDataUrlService', () => ({ toQrCodeDataUrl: async () => 'data:image/svg+xml;charset=utf-8,qr' }))

import ThisNodeCard from '../../ThisNodeCard.vue'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'

/**
 * extensions-ui-516 UIS-004 with autobyteus-661 REQ-021/REQ-022: This node shows Controlled by and Create access code in
 * owner windows; Create access code only when the node has an address another computer reaches. The node's REST answers
 * are stubbed at fetch; codes and names are made up.
 */
const REST = 'http://127.0.0.1:29695/rest'
const LAUNCH = { credentialId: 'launch', desktopName: 'home-mac', createdAt: '2026-10-20T08:00:00.000Z', lastSeenAt: '2026-11-30T12:00:00.000Z', current: true }
const WORK = { credentialId: 'owncred_work', desktopName: 'work-laptop', createdAt: '2026-11-18T08:00:00.000Z', lastSeenAt: null, current: false }
const CODE = { accessCode: 'abps_made-up-code', expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(), address: '100.64.1.2:29695' }

let routes: Record<string, (init?: RequestInit) => { status: number; body?: unknown }>
let controllers: Array<Record<string, unknown>>
const answer = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status })

const mountCard = () => mount(ThisNodeCard, {
  props: { nodeName: 'home-mac', nodeTypeLabel: 'embedded', baseUrl: 'http://127.0.0.1:29695' },
  global: { stubs: { LocalNetworkVisibility: { props: ['nodeName'], template: '<div data-testid="local-network-visibility" />' }, PrivateNetworkCard: { props: ['part'], template: '<div data-testid="private-network-this-node" />' } } },
})

describe('ThisNodeCard', () => {
  beforeEach(() => {
    h.windowNode = reactive({ isEmbeddedWindow: true, entryId: 'embedded', getBoundEndpoints: () => ({ rest: REST }) })
    ;(window as any).electronAPI = {}
    controllers = [LAUNCH, WORK]
    routes = {
      'GET /node-access/access-codes/address': () => ({ status: 200, body: { address: '100.64.1.2:29695' } }),
      'POST /node-access/access-codes': () => ({ status: 201, body: CODE }),
      'GET /node-access/owner-credentials': () => ({ status: 200, body: { credentials: controllers } }),
      'DELETE /node-access/owner-credentials/owncred_work': () => { controllers = [LAUNCH]; return { status: 204 } },
    }
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const route = routes[`${init?.method ?? 'GET'} ${url.replace(REST, '')}`]
      if (!route) return answer(404, { code: 'NOT_FOUND', message: 'not found' })
      const { status, body } = route(init)
      return answer(status, body)
    }))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    delete (window as any).electronAPI
  })

  it('REQ-022 Controlled by: This AutoByteus marked and not revocable; Revoke another → confirmation → gone', async () => {
    const wrapper = mountCard()
    await flushPromises()
    const launch = wrapper.get('[data-testid="this-node-controller-launch"]')
    expect(launch.text()).toContain('home-mac')
    expect(launch.text()).toContain('This AutoByteus')
    expect(wrapper.find('[data-testid="this-node-revoke-launch"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="this-node-controller-owncred_work"]').text()).toContain('never used')
    await wrapper.get('[data-testid="this-node-revoke-owncred_work"]').trigger('click')
    expect(wrapper.get('[data-testid="this-node-revoke-confirm-owncred_work"]').text())
      .toContain('work-laptop loses control of this node; it can control it again only with a new access code.')
    await wrapper.get('[data-testid="this-node-revoke-yes-owncred_work"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="this-node-controller-owncred_work"]').exists()).toBe(false)
  })

  it('REQ-021 Create access code: shown when the node has a reachable address; the code with Copy, expiry and the warning; used once another app controls the node', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const wrapper = mountCard()
      await flushPromises()
      await wrapper.get('[data-testid="this-node-control-toggle"]').trigger('click')
      await wrapper.get('[data-testid="node-code-make"]').trigger('click')
      await flushPromises()
      expect((wrapper.get('[data-testid="node-code-text"]').element as HTMLTextAreaElement).value).toBe(CODE.accessCode)
      expect(wrapper.get('[data-testid="node-code-state"]').text()).toMatch(/^Expires in (29:5\d|30:00) · works once$/)
      expect(wrapper.text()).toContain('Treat it like a password')
      controllers = [LAUNCH, WORK, { ...WORK, credentialId: 'owncred_new', desktopName: 'studio-mac' }]
      await vi.advanceTimersByTimeAsync(5_000)
      await flushPromises()
      expect(wrapper.get('[data-testid="node-code-state"]').text()).toBe('Used: this node is now added in AutoByteus.')
    } finally {
      vi.useRealTimers()
    }
  })

  it('no Create access code without a reachable address; neither section outside an owner window', async () => {
    routes['GET /node-access/access-codes/address'] = () => ({ status: 200, body: { address: null } })
    const wrapper = mountCard()
    await flushPromises()
    expect(wrapper.find('[data-testid="this-node-control"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="this-node-controllers"]').exists()).toBe(true)
    delete (window as any).electronAPI
    const browser = mountCard()
    await flushPromises()
    expect(browser.find('[data-testid="this-node-controllers"]').exists()).toBe(false)
    expect(browser.find('[data-testid="this-node-control"]').exists()).toBe(false)
  })

  it('a remote window counts as an owner window only while this desktop holds its key', async () => {
    h.windowNode.isEmbeddedWindow = false
    h.windowNode.entryId = 'remote-1'
    useNodeAccessStore().states = { 'remote-1': 'needs_connecting' }
    const wrapper = mountCard()
    await flushPromises()
    expect(wrapper.find('[data-testid="this-node-controllers"]').exists()).toBe(false)
  })
})
