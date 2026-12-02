import type { ProxyAuthInfo } from './privateNetworkProxy'

/**
 * The main process's requests to node addresses (autobyteus-661 CR-T6-002; AR-004, DS-7): the setup exchange, the
 * revoke, the owner check and the node update client. They take the same route as the app windows: Chromium's network
 * stack on a session of their own (`NODE_REQUEST_PARTITION`, in memory), whose proxy `PrivateNetworkProxy` sets with the
 * same PAC as the windows' session. A listed private address goes through the embedded node's relay; every other
 * address goes DIRECT. The relay's credential is given only to the relay's own 407 on 127.0.0.1 (`loginFor`), on the
 * proxy hop; it is never a request header, so it never reaches a node, and it is never logged. The session has no
 * credential attacher: a request carries exactly the headers its caller set.
 */

/** The main process's node-request session (no `persist:`: nothing is written to disk). */
export const NODE_REQUEST_PARTITION = 'autobyteus-node-requests'

export type NodeRequestInit = Readonly<{
  method?: string
  headers?: Record<string, string>
  body?: string
  signal?: AbortSignal
}>

export type NodeRequestResponse = Readonly<{ status: number; ok: boolean; json: () => Promise<unknown> }>

export type NodeRequestFetch = (url: string, init?: NodeRequestInit) => Promise<NodeRequestResponse>

/** The parts of Electron's `net.request` this uses. */
export type NodeClientRequest = Readonly<{
  setHeader(name: string, value: string): void
  on(event: 'response', listener: (response: NodeIncomingMessage) => void): unknown
  on(event: 'login', listener: (authInfo: ProxyAuthInfo, callback: (username?: string, password?: string) => void) => void): unknown
  on(event: 'error', listener: (error: Error) => void): unknown
  write(chunk: string): void
  end(): void
  abort(): void
}>
export type NodeIncomingMessage = Readonly<{
  statusCode: number
  on(event: 'data', listener: (chunk: Buffer) => void): unknown
  on(event: 'end', listener: () => void): unknown
  on(event: 'error', listener: (error: Error) => void): unknown
}>

const abortError = (signal: AbortSignal): Error => (signal.reason instanceof Error ? signal.reason : new Error('The request was aborted.'))

export const createNodeRequestFetch = (deps: Readonly<{
  /** `net.request` on the node-request session (redirects refused, no cache, no cookies). */
  request(options: Readonly<{ method: string; url: string }>): NodeClientRequest
  /** The route's owner: the relay's credential for its own 407, nothing for any other login. */
  loginFor(authInfo: ProxyAuthInfo): Readonly<{ username: string; password: string }> | null
  /** Resolves once the route is set (a refresh in progress finishes first). */
  routeSettled?(): Promise<void>
}>): NodeRequestFetch => async (url, init = {}) => {
  await deps.routeSettled?.().catch(() => undefined)
  const signal = init.signal
  if (signal?.aborted) throw abortError(signal)
  return new Promise<NodeRequestResponse>((resolve, reject) => {
    let settled = false
    const finish = (outcome: () => void) => {
      if (settled) return
      settled = true
      signal?.removeEventListener('abort', onAbort)
      outcome()
    }
    const request = deps.request({ method: init.method ?? 'GET', url })
    const onAbort = () => {
      request.abort()
      finish(() => reject(abortError(signal!)))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    for (const [name, value] of Object.entries(init.headers ?? {})) request.setHeader(name, value)
    request.on('login', (authInfo, callback) => {
      const answer = deps.loginFor(authInfo)
      if (answer) callback(answer.username, answer.password)
      else callback()
    })
    request.on('error', (error) => finish(() => reject(error)))
    request.on('response', (response) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk) => { chunks.push(Buffer.from(chunk)) })
      response.on('error', (error) => finish(() => reject(error)))
      response.on('end', () => finish(() => {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve({
          status: response.statusCode,
          ok: response.statusCode >= 200 && response.statusCode < 300,
          json: async () => JSON.parse(text) as unknown,
        })
      }))
    })
    if (init.body !== undefined) request.write(init.body)
    request.end()
  })
}
