import { describe, expect, it, vi } from 'vitest'
import { PrivateNetworkProxy, readEmbeddedPrivateNetwork, type PrivateNetworkSnapshot } from '../privateNetworkProxy'

// autobyteus-661 DS-7 / AR-004: the PAC is installed only while the embedded node is joined, lists exactly its machines'
// private addresses (everything else DIRECT), and the relay's credential answers only the relay's own 407.

const routeOf = (config: Record<string, unknown>, host: string): string => {
  const script = Buffer.from(String(config.pacScript).split(',')[1], 'base64').toString('utf8')
  // eslint-disable-next-line no-new-func
  const findProxy = new Function(`${script}; return FindProxyForURL`)() as (url: string, host: string) => string
  return findProxy(`http://${host}:8000/`, host)
}

const harness = (snapshot: () => PrivateNetworkSnapshot | null) => {
  const setProxy = vi.fn(async (_config: Record<string, unknown>) => undefined)
  const proxy = new PrivateNetworkProxy({ sessions: [{ setProxy }], read: async () => snapshot() })
  return { setProxy, proxy }
}

const JOINED: PrivateNetworkSnapshot = { joined: true, addresses: ['100.88.80.80', '100.88.80.81'], relay: { port: 41000, credential: 'relay-credential' } }

describe('PrivateNetworkProxy', () => {
  it('while joined, sends exactly the listed private addresses to the relay and everything else DIRECT', async () => {
    const f = harness(() => JOINED)
    await f.proxy.refresh()
    expect(f.setProxy).toHaveBeenCalledTimes(1)
    const config = f.setProxy.mock.calls[0]![0]
    expect(config.mode).toBe('pac_script')
    expect(routeOf(config, '100.88.80.80')).toBe('PROXY 127.0.0.1:41000')
    expect(routeOf(config, '100.88.80.81')).toBe('PROXY 127.0.0.1:41000')
    // Another 100.64/10 address (the computer's own Tailscale app reaches it), the LAN, loopback, names: DIRECT.
    for (const host of ['100.100.151.112', '192.168.2.124', '127.0.0.1', 'localhost', 'example.com', '100.88.80.8']) {
      expect(routeOf(config, host)).toBe('DIRECT')
    }
  })

  it('answers only the relay\'s own proxy challenge with the relay credential', async () => {
    const f = harness(() => JOINED)
    await f.proxy.refresh()
    expect(f.proxy.loginFor({ isProxy: true, host: '127.0.0.1', port: 41000 })).toEqual({ username: 'autobyteus', password: 'relay-credential' })
    expect(f.proxy.loginFor({ isProxy: false, host: '127.0.0.1', port: 41000 })).toBeNull()
    expect(f.proxy.loginFor({ isProxy: true, host: '127.0.0.1', port: 41001 })).toBeNull()
    expect(f.proxy.loginFor({ isProxy: true, host: '100.88.80.80', port: 41000 })).toBeNull()
  })

  it('not joined, no relay, no machines or no answer from the node: everything DIRECT and no credential given', async () => {
    let current: PrivateNetworkSnapshot | null = JOINED
    const f = harness(() => current)
    await f.proxy.refresh()
    for (const next of [{ ...JOINED, joined: false }, { ...JOINED, relay: null }, { ...JOINED, addresses: [] }, null] as (PrivateNetworkSnapshot | null)[]) {
      current = JOINED
      await f.proxy.refresh()
      current = next
      await f.proxy.refresh()
      expect(f.setProxy.mock.calls.at(-1)![0]).toEqual({ mode: 'direct' })
      expect(f.proxy.loginFor({ isProxy: true, host: '127.0.0.1', port: 41000 })).toBeNull()
    }
  })

  it('CR-T6-002: settled() waits for a refresh in progress, so a request takes the route that is being set', async () => {
    let release: (snapshot: PrivateNetworkSnapshot) => void = () => undefined
    const setProxy = vi.fn(async (_config: Record<string, unknown>) => undefined)
    const proxy = new PrivateNetworkProxy({ sessions: [{ setProxy }], read: () => new Promise((resolve) => { release = resolve }) })
    await proxy.settled()
    const refreshing = proxy.refresh()
    let settled = false
    const waiting = proxy.settled().then(() => { settled = true })
    await Promise.resolve()
    expect(settled).toBe(false)
    release(JOINED)
    await refreshing
    await waiting
    expect(settled).toBe(true)
    expect(setProxy).toHaveBeenCalledTimes(1)
  })

  it('sets the proxy only when it changes: a new machine, or a new relay start', async () => {
    let current: PrivateNetworkSnapshot = JOINED
    const f = harness(() => current)
    await f.proxy.refresh()
    await f.proxy.refresh()
    expect(f.setProxy).toHaveBeenCalledTimes(1)
    current = { ...JOINED, addresses: [...JOINED.addresses, '100.88.80.82'] }
    await f.proxy.refresh()
    expect(routeOf(f.setProxy.mock.calls.at(-1)![0], '100.88.80.82')).toBe('PROXY 127.0.0.1:41000')
    current = { ...current, relay: { port: 41200, credential: 'next-start' } }
    await f.proxy.refresh()
    expect(f.setProxy).toHaveBeenCalledTimes(3)
    expect(f.proxy.loginFor({ isProxy: true, host: '127.0.0.1', port: 41200 })).toEqual({ username: 'autobyteus', password: 'next-start' })
    await f.proxy.stop()
    expect(f.setProxy.mock.calls.at(-1)![0]).toEqual({ mode: 'direct' })
  })
})

describe('readEmbeddedPrivateNetwork', () => {
  const answer = (status: number, body: unknown) => Promise.resolve({ ok: status === 200, status, json: async () => body } as Response)

  it('reads the overview and, while joined, the relay, with the launch credential', async () => {
    const fetch = vi.fn(async (url: string, _init?: RequestInit) => url.endsWith('/graphql')
      ? answer(200, { data: { privateNetwork: { state: 'joined', machines: [{ ip: '100.88.80.80' }, { ip: '100.88.80.81' }] } } })
      : answer(200, { port: 41000, credential: 'relay-credential' }))
    await expect(readEmbeddedPrivateNetwork({ baseUrl: 'http://127.0.0.1:29695', credential: 'own_x', fetch: fetch as never })).resolves.toEqual(JOINED)
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['http://127.0.0.1:29695/graphql', 'http://127.0.0.1:29695/rest/private-network/relay'])
    expect(fetch.mock.calls[0]![1]?.headers).toMatchObject({ authorization: 'Bearer own_x' })
  })

  it('does not ask for the relay unless joined; nothing without a credential or an answer', async () => {
    const fetch = vi.fn(async () => answer(200, { data: { privateNetwork: { state: 'signedOut', machines: [] } } }))
    await expect(readEmbeddedPrivateNetwork({ baseUrl: 'http://127.0.0.1:29695', credential: 'own_x', fetch: fetch as never })).resolves.toEqual({ joined: false, addresses: [], relay: null })
    expect(fetch).toHaveBeenCalledTimes(1)
    await expect(readEmbeddedPrivateNetwork({ baseUrl: 'http://x', credential: null, fetch: fetch as never })).resolves.toBeNull()
    await expect(readEmbeddedPrivateNetwork({ baseUrl: 'http://x', credential: 'c', fetch: (async () => answer(401, {})) as never })).resolves.toBeNull()
  })
})

describe('installPrivateNetworkProxy', () => {
  it('answers the login event only for the relay, and refreshes when the node restarts', async () => {
    const listeners: Record<string, (...args: never[]) => void> = {}
    const restarted: Array<() => void> = []
    const setProxy = vi.fn(async (_config: Record<string, unknown>) => undefined)
    const nodeRequests = vi.fn(async (_config: Record<string, unknown>) => undefined)
    const fetch = vi.fn(async (url: string) => url.endsWith('/graphql')
      ? { ok: true, status: 200, json: async () => ({ data: { privateNetwork: { state: 'joined', machines: [{ ip: '100.88.80.80' }] } } }) }
      : { ok: true, status: 200, json: async () => ({ port: 41000, credential: 'relay-credential' }) })
    vi.stubGlobal('fetch', fetch)
    try {
      const { installPrivateNetworkProxy } = await import('../privateNetworkProxy')
      const proxy = installPrivateNetworkProxy({
        app: { on: (event, listener) => { listeners[event] = listener as never } },
        sessions: [{ setProxy }, { setProxy: nodeRequests }],
        embedded: () => ({ baseUrl: 'http://127.0.0.1:29695', credential: 'own_x' }),
        onNodeRestarted: (listener) => { restarted.push(listener) },
      })
      await proxy.refresh()
      // CR-T6-002: one owner sets the same route on the windows' session and the main process's node-request session.
      expect(nodeRequests.mock.calls).toEqual(setProxy.mock.calls)
      expect(routeOf(nodeRequests.mock.calls[0]![0], '100.88.80.80')).toBe('PROXY 127.0.0.1:41000')
      const answered = vi.fn()
      const event = { preventDefault: vi.fn() }
      listeners.login!(event as never, undefined as never, undefined as never, { isProxy: true, host: '127.0.0.1', port: 41000 } as never, answered as never)
      expect(event.preventDefault).toHaveBeenCalled()
      expect(answered).toHaveBeenCalledWith('autobyteus', 'relay-credential')
      const other = { preventDefault: vi.fn() }
      listeners.login!(other as never, undefined as never, undefined as never, { isProxy: false, host: 'example.com', port: 443 } as never, vi.fn() as never)
      expect(other.preventDefault).not.toHaveBeenCalled()
      expect(restarted).toHaveLength(1)
      await proxy.stop()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

