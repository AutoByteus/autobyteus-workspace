/**
 * The desktop's way to private addresses (autobyteus-661 design DS-7, AR-004): while the desktop's own (embedded) node
 * is joined to its private network, the app windows' session and the main process's node-request session
 * (`nodeRequestFetch`, CR-T6-002) send exactly the private addresses of that network's machines to the node's network
 * relay (one PAC script, set by this one owner on both); every other address goes DIRECT, including other 100.64/10
 * addresses the computer's own Tailscale app reaches. Not joined, the network extension off or removed, or the node not
 * answering: the PAC is removed and everything goes DIRECT. The relay's credential is new at every start of the
 * network program; it is given only to the relay's own 407 challenge (proxy login), never to anything else.
 */

/** What the proxy is built from. */
export type PrivateNetworkSnapshot = Readonly<{
  joined: boolean
  /** The private IPv4 addresses of the network's machines (the node's machine list). */
  addresses: readonly string[]
  relay: Readonly<{ port: number; credential: string }> | null
}>

/** The part of Electron's session the proxy sets. */
export type ProxySession = Readonly<{ setProxy(config: Readonly<Record<string, unknown>>): Promise<void> }>

/** The part of Electron's login event's authInfo the proxy reads. */
export type ProxyAuthInfo = Readonly<{ isProxy: boolean; host: string; port: number }>

export const PRIVATE_NETWORK_PROXY_POLL_MS = 15_000
export const RELAY_USER = 'autobyteus'
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/

/** A PAC script that sends exactly `addresses` to the relay on 127.0.0.1:`port` and everything else DIRECT. */
export const pacScriptFor = (addresses: readonly string[], port: number): string => [
  'function FindProxyForURL(url, host) {',
  `  var listed = ${JSON.stringify([...addresses])};`,
  '  for (var i = 0; i < listed.length; i++) {',
  `    if (host === listed[i]) return "PROXY 127.0.0.1:${port}";`,
  '  }',
  '  return "DIRECT";',
  '}',
].join('\n')

const pacUrlFor = (script: string): string => `data:application/x-ns-proxy-autoconfig;base64,${Buffer.from(script, 'utf8').toString('base64')}`

export class PrivateNetworkProxy {
  private applied: string | null = null
  private relay: PrivateNetworkSnapshot['relay'] = null
  private timer: ReturnType<typeof setInterval> | null = null
  private refreshing: Promise<void> | null = null

  constructor(private readonly deps: Readonly<{
    /** Every session whose requests take this route: the app windows' and the main process's node requests. */
    sessions: readonly ProxySession[]
    /** The embedded node's private network now; `null` when the node does not answer. */
    read(): Promise<PrivateNetworkSnapshot | null>
    pollMs?: number
    log?(message: string): void
  }>) {}

  start(): void {
    void this.refresh()
    this.timer = setInterval(() => void this.refresh(), this.deps.pollMs ?? PRIVATE_NETWORK_PROXY_POLL_MS)
    this.timer.unref?.()
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    await this.apply(null)
  }

  /** Reads the node's private network again and sets the proxy when it changed (one refresh at a time). */
  refresh(): Promise<void> {
    this.refreshing ??= (async () => {
      try {
        const snapshot = await this.deps.read().catch(() => null)
        await this.apply(snapshot)
      } finally {
        this.refreshing = null
      }
    })()
    return this.refreshing
  }

  /** Resolves once a refresh in progress has set the route (a main-process request waits for it; CR-T6-002). */
  async settled(): Promise<void> {
    await this.refreshing
  }

  /** The relay's credential for its own 407 challenge; nothing for any other login. */
  loginFor(authInfo: ProxyAuthInfo): Readonly<{ username: string; password: string }> | null {
    const relay = this.relay
    if (!relay || !authInfo.isProxy || authInfo.host !== '127.0.0.1' || Number(authInfo.port) !== relay.port) return null
    return { username: RELAY_USER, password: relay.credential }
  }

  private async apply(snapshot: PrivateNetworkSnapshot | null): Promise<void> {
    const addresses = (snapshot?.addresses ?? []).filter((address) => IPV4.test(address))
    const relay = snapshot?.joined && snapshot.relay && addresses.length ? snapshot.relay : null
    const script = relay ? pacScriptFor([...new Set(addresses)].sort(), relay.port) : null
    const key = script ?? 'direct'
    this.relay = relay
    if (key === this.applied) return
    try {
      const config = script ? { mode: 'pac_script', pacScript: pacUrlFor(script) } : { mode: 'direct' }
      await Promise.all(this.deps.sessions.map((session) => session.setProxy(config)))
      this.applied = key
      this.deps.log?.(script ? `private network: ${addresses.length} private addresses through the node's relay` : 'private network: all addresses DIRECT')
    } catch (error) {
      this.deps.log?.(`private network: the proxy could not be set: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
}

export type EmbeddedNetworkNode = Readonly<{
  baseUrl: string
  credential: string | null
  /** The embedded node is reached directly, before any private route is set. */
  fetch?(url: string, init: {
    headers: Record<string, string>; signal: AbortSignal; method?: 'POST'; body?: string
  }): Promise<{ ok: boolean; json(): Promise<unknown> }>
}>

/**
 * Reads the embedded node's private network with its launch credential: `privateNetwork` (owner GraphQL) and, while
 * joined, the relay (`GET /rest/private-network/relay`, owner). `null` when the node does not answer.
 */
export const readEmbeddedPrivateNetwork = async (input: EmbeddedNetworkNode): Promise<PrivateNetworkSnapshot | null> => {
  if (!input.credential) return null
  const request = input.fetch ?? globalThis.fetch
  const headers = { authorization: `Bearer ${input.credential}`, 'content-type': 'application/json' }
  const signal = AbortSignal.timeout(10_000)
  const answer = await request(`${input.baseUrl}/graphql`, {
    method: 'POST', headers, signal,
    body: JSON.stringify({ query: '{ privateNetwork { state machines { ip } } }' }),
  })
  if (!answer.ok) return null
  const body = await answer.json() as { data?: { privateNetwork?: { state?: unknown; machines?: { ip?: unknown }[] } } }
  const network = body.data?.privateNetwork
  if (!network) return null
  const joined = network.state === 'joined'
  const addresses = (network.machines ?? []).map((machine) => machine.ip).filter((ip): ip is string => typeof ip === 'string')
  if (!joined) return { joined, addresses, relay: null }
  const relayAnswer = await request(`${input.baseUrl}/rest/private-network/relay`, { headers: { authorization: headers.authorization }, signal })
  if (!relayAnswer.ok) return { joined, addresses, relay: null }
  const relay = await relayAnswer.json() as { port?: unknown; credential?: unknown }
  return Number.isInteger(relay.port) && typeof relay.credential === 'string' && relay.credential
    ? { joined, addresses, relay: { port: relay.port as number, credential: relay.credential } }
    : { joined, addresses, relay: null }
}

/** The part of Electron's app the proxy needs: its login event. */
type LoginEventApp = Readonly<{
  on(event: 'login', listener: (event: { preventDefault(): void }, webContents: unknown, details: unknown, authInfo: ProxyAuthInfo,
    callback: (username?: string, password?: string) => void) => void): unknown
}>

/**
 * Starts the proxy on the app windows' session and the main process's node-request session: it reads the embedded node
 * with its launch credential, refreshes when the node restarts, and answers the relay's own proxy login (and no other)
 * for the windows; `nodeRequestFetch` asks `loginFor` for the main process's requests.
 */
export const installPrivateNetworkProxy = (input: Readonly<{
  app: LoginEventApp
  sessions: readonly ProxySession[]
  embedded(): EmbeddedNetworkNode
  onNodeRestarted(listener: () => void): void
  log?(message: string): void
}>): PrivateNetworkProxy => {
  const proxy = new PrivateNetworkProxy({
    sessions: input.sessions,
    read: () => readEmbeddedPrivateNetwork(input.embedded()),
    log: input.log,
  })
  input.app.on('login', (event, _webContents, _details, authInfo, callback) => {
    const answer = proxy.loginFor(authInfo)
    if (!answer) return
    event.preventDefault()
    callback(answer.username, answer.password)
  })
  input.onNodeRestarted(() => void proxy.refresh())
  proxy.start()
  return proxy
}

