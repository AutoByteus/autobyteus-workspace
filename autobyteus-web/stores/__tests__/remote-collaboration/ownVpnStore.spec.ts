import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://node.test/rest/' }) }),
}))

import { ownVpnStatusOf, useOwnVpnStore } from '../../ownVpnStore'

/**
 * autobyteus-736: the Nodes page's view of a routed network provider (Your VPN): the node's VPN state (C-2a) as the card
 * reads it, and the provider switch (C-5, C-6), which runs on the node and is read until it is done.
 */
const VPN = { address: '10.77.0.2', range: '10.77.0.0/24', interface: 'utun4' }
const OTHER = { address: '10.9.0.4', range: '10.9.0.0/24', interface: 'utun5' }
const previewOf = (overrides: Record<string, unknown> = {}) => ({
  from: 'private-network-tailscale', to: 'private-network-own-vpn', toKind: 'routed', vpns: [VPN], pairedOverFrom: [{ nodeId: 'srv_b', name: 'linux-box' }],
  needsChoice: false, blocked: null, targetReady: 'yes', needsSetup: false, endsFor: [], switching: false, lastSwitch: null, ...overrides,
})
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('ownVpnStore', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

  it('reads the node\'s VPN state: offer → found, vpnChanged → changed (with the previous network), inUse → using', () => {
    expect(ownVpnStatusOf({ state: 'offer', vpns: [VPN, OTHER], inUse: null, previous: null })).toEqual({ state: 'found', vpn: null, offers: [VPN, OTHER], previous: null })
    expect(ownVpnStatusOf({ state: 'vpnChanged', vpns: [OTHER], inUse: null, previous: { range: '10.77.0.0/24', address: null } }))
      .toEqual({ state: 'changed', vpn: null, offers: [OTHER], previous: '10.77.0.0/24' })
    expect(ownVpnStatusOf({ state: 'vpnOff', vpns: [], inUse: null, previous: { range: null, address: '10.77.0.2' } }))
      .toEqual({ state: 'vpnOff', vpn: null, offers: [], previous: '10.77.0.2' })
    expect(ownVpnStatusOf({ state: 'inUse', vpns: [VPN, OTHER], inUse: { address: '10.77.0.2', range: '10.77.0.0/24' }, previous: null }))
      .toEqual({ state: 'using', vpn: { address: '10.77.0.2', range: '10.77.0.0/24' }, offers: [], previous: null })
    expect(ownVpnStatusOf({ state: 'noVpn', vpns: [], inUse: null, previous: null }).state).toBe('noVpn')
    expect(ownVpnStatusOf({ state: 'container', vpns: [], inUse: null, previous: null }).state).toBe('container')
  })

  it('the switch preview: to Your VPN with one VPN, with several to choose from, or none (blocked); back from it, the VPN in use', async () => {
    const store = useOwnVpnStore()
    const fetch = vi.fn(async (_url: string) => json(previewOf()))
    vi.stubGlobal('fetch', fetch)
    await expect(store.switchPreview('private-network-own-vpn')).resolves.toEqual({ from: 'private-network-tailscale', toRouted: true,
      vpn: { connected: true, address: '10.77.0.2', range: '10.77.0.0/24', several: 1, offers: [] }, pairedOver: [{ nodeId: 'srv_b', name: 'linux-box' }], needsSetup: false, endsFor: [] })
    expect(fetch.mock.calls[0]![0]).toBe('http://node.test/rest/private-network/provider-switch?to=private-network-own-vpn')

    fetch.mockResolvedValueOnce(json(previewOf({ vpns: [VPN, OTHER], needsChoice: true })))
    await expect(store.switchPreview('private-network-own-vpn')).resolves.toMatchObject({
      vpn: { connected: true, address: null, several: 2, offers: [{ address: '10.77.0.2', range: '10.77.0.0/24' }, { address: '10.9.0.4', range: '10.9.0.0/24' }] } })
    fetch.mockResolvedValueOnce(json(previewOf({ vpns: [], blocked: 'VPN_NOT_CONNECTED', targetReady: 'unknown' })))
    await expect(store.switchPreview('private-network-own-vpn')).resolves.toMatchObject({ vpn: { connected: false } })

    store.status = { state: 'using', vpn: { address: '10.77.0.2', range: '10.77.0.0/24' }, offers: [], previous: null }
    fetch.mockResolvedValueOnce(json(previewOf({ from: 'private-network-own-vpn', to: 'private-network-tailscale', toKind: 'overlay', targetReady: 'unknown' })))
    await expect(store.switchPreview('private-network-tailscale')).resolves.toMatchObject({ from: 'private-network-own-vpn', toRouted: false,
      vpn: { connected: true, address: '10.77.0.2', range: '10.77.0.0/24' } })
    fetch.mockResolvedValueOnce(json(previewOf({ toKind: 'overlay', needsSetup: true, endsFor: ['Laptop', 'Pixel 9'] })))
    await expect(store.switchPreview('private-network-autobyteus')).resolves.toMatchObject({ needsSetup: true, endsFor: ['Laptop', 'Pixel 9'] })
    fetch.mockResolvedValueOnce(json({ code: 'NODE_ROUTE_NOT_PERMITTED' }, 403))
    await expect(store.switchPreview('private-network-tailscale')).resolves.toBeNull()
  })

  it('switchTo: a refusal is shown; otherwise the node\'s result is read until the switch is done (a failure with its reason)', async () => {
    const store = useOwnVpnStore()
    const answers: Response[] = []
    const fetch = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') return answers.shift() ?? json({ started: true }, 202)
      return answers.shift() ?? json(previewOf())
    })
    vi.stubGlobal('fetch', fetch)

    answers.push(json(previewOf()), json({ code: 'VPN_NOT_CHOSEN', message: 'Several VPNs are connected: choose the one to use.' }, 409))
    await expect(store.switchTo('private-network-own-vpn')).resolves.toEqual({ ok: false, message: 'Several VPNs are connected: choose the one to use.' })

    const last = { to: 'private-network-tailscale', outcome: 'failed', reason: 'Tailscale did not connect within 60 s: open Tailscale on this node to sign in, then switch again.', at: '2026-12-07T10:00:00.000Z' }
    answers.push(json(previewOf({ lastSwitch: null })), json({ started: true }, 202), json(previewOf({ switching: true })), json(previewOf({ switching: false, lastSwitch: last })))
    const failed = store.switchTo('private-network-tailscale')
    await vi.advanceTimersByTimeAsync(2_500)
    await expect(failed).resolves.toEqual({ ok: false, message: last.reason })
    expect(JSON.parse(String(fetch.mock.calls.find(([, init]) => init?.method === 'POST' && String(init.body).includes('tailscale'))![1]!.body)))
      .toEqual({ to: 'private-network-tailscale', address: null })

    // autobyteus-945: a network the owner runs says why it went back.
    const cause = { code: 'portInUse', server: 'Home Mac', port: 51820 }
    const went = { ...last, cause, at: '2026-12-07T10:02:00.000Z' }
    answers.push(json(previewOf({ lastSwitch: last })), json({ started: true }, 202), json(previewOf({ lastSwitch: went })))
    const why = store.switchTo('private-network-autobyteus')
    await vi.advanceTimersByTimeAsync(1_500)
    await expect(why).resolves.toEqual({ ok: false, message: last.reason, cause })

    const switched = { ...last, outcome: 'switched', reason: null, at: '2026-12-07T10:05:00.000Z' }
    answers.push(json(previewOf({ lastSwitch: last })), json({ started: true }, 202), json(previewOf({ lastSwitch: switched })))
    const ok = store.switchTo('private-network-own-vpn', '10.77.0.2')
    await vi.advanceTimersByTimeAsync(1_500)
    await expect(ok).resolves.toEqual({ ok: true })

    // The window loses the node during the switch (it reached it over the old network): it stops asking; the node finishes.
    answers.push(json(previewOf()), json({ started: true }, 202))
    fetch.mockImplementationOnce(async () => answers.shift()!).mockImplementationOnce(async () => answers.shift()!)
      .mockImplementationOnce(async () => { throw new TypeError('Failed to fetch') })
    const lost = store.switchTo('private-network-own-vpn', '10.77.0.2')
    await vi.advanceTimersByTimeAsync(1_500)
    await expect(lost).resolves.toEqual({ ok: true })
  })
})
