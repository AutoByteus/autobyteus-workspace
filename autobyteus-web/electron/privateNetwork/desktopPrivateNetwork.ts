import { app, net, session } from 'electron'
import { createNodeRequestFetch, NODE_REQUEST_PARTITION, type NodeRequestFetch } from './nodeRequestFetch'
import { installPrivateNetworkProxy, type PrivateNetworkProxy } from './privateNetworkProxy'

/**
 * autobyteus-661 DS-7, AR-004 (CR-T6-002): the desktop's one route to private addresses, for the app windows' session
 * and for the main process's node requests (their own in-memory session). `PrivateNetworkProxy` owns the route on both;
 * `nodeRequestFetch` sends the main process's requests through Chromium on that session and answers only the relay's 407.
 */
export function startDesktopPrivateNetwork(input: Readonly<{
  embedded(): Readonly<{ baseUrl: string; credential: string | null }>
  onNodeRestarted(listener: () => void): void
  log?(message: string): void
}>): Readonly<{ proxy: PrivateNetworkProxy; nodeRequestFetch: NodeRequestFetch }> {
  const nodeRequestSession = session.fromPartition(NODE_REQUEST_PARTITION)
  const proxy = installPrivateNetworkProxy({ app, sessions: [session.defaultSession, nodeRequestSession], ...input })
  const nodeRequestFetch = createNodeRequestFetch({
    request: ({ method, url }) => net.request({ method, url, session: nodeRequestSession, redirect: 'error', cache: 'no-store', useSessionCookies: false }),
    loginFor: (authInfo) => proxy.loginFor(authInfo),
    routeSettled: () => proxy.settled(),
  })
  return { proxy, nodeRequestFetch }
}
