// Real loopback HTTP, no WSL or app: the desktop must close first, including reconnected sockets.
import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo, Socket } from 'node:net'
import { PassThrough } from 'node:stream'
import { expect, it, vi } from 'vitest'
import { WindowsServerManager } from '../windowsServerManager'
import { ServerStatusManager } from '../serverStatusManager'
import { startDesktopPrivateNetwork } from '../../privateNetwork/desktopPrivateNetwork'

vi.mock('electron', () => {
  const browser = { closeAllConnections: async () => {}, setProxy: async () => {} }
  return { app: { on: vi.fn() }, net: {}, session: { defaultSession: browser, fromPartition: () => browser } }
})
vi.mock('../../logger', () => {
  const logger = { child: () => logger, info: vi.fn(), warn: vi.fn(), error: vi.fn() }
  return { logger }
})

it.each([false, true])('uses one keep-alive connection for health and C1, drains twice (update refused: %s)', async refused => {
  const version = '1.5.17'
  const clients = new Set<Socket>()
  const requests: string[] = []
  let started = false
  let closedBeforeStop = false
  const authenticated: boolean[] = []
  const globalFetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unexpected global fetch'))
  let network: ReturnType<typeof startDesktopPrivateNetwork> | undefined
  let posted = ''
  const server = createServer((req, res) => {
    const route = req.url!.split('?')[0]
    requests.push(route + ' ' + req.headers.connection)
    if (route === '/rest/node-update') authenticated.push(Boolean(req.headers.authorization))
    res.setHeader('content-type', 'application/json')
    if (route === '/graphql' || route === '/rest/private-network/relay') {
      if (!req.headers.authorization) return res.writeHead(401).end()
      req.resume()
      res.end(JSON.stringify(route === '/graphql'
        ? { data: { privateNetwork: { state: 'joined', machines: [{ ip: '100.88.80.80' }] } } }
        : { port: 41000, credential: 'test-only' }))
      return
    }
    if (req.method === 'POST') {
      req.on('data', chunk => { posted += chunk })
      req.on('end', () => {
        res.statusCode = 409
        res.end(JSON.stringify({ refused: 'NEEDS_NEW_IMAGE', message: 'New image required' }))
      })
      return
    }
    res.end(JSON.stringify(route === '/rest/node-update'
      ? { inPlaceUpdate: 'available', version: refused ? '1.5.16' : version } : { status: started ? 'ok' : 'starting' }))
  })
  server.on('connection', socket => {
    clients.add(socket)
    socket.once('close', () => clients.delete(socket))
  })
  server.keepAliveTimeout = 30_000
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const child = Object.assign(new PassThrough(), {
    stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(),
    pid: 123, exitCode: null as number | null, signalCode: null,
  })
  class Probe extends WindowsServerManager {
    protected async waitForPortToBeFree() {} // The test server already owns this port.
  }
  const host = {
    hold: () => { started = true; return child },
    asRoot: async () => {
      await vi.waitFor(() => expect(clients.size).toBe(0), { timeout: 1000 })
      closedBeforeStop = true
      await network!.proxy.refresh() // Another poll arrives while --stop runs.
      child.exitCode = 0
      child.emit('exit', 0)
      return ''
    },
    terminate: vi.fn(async () => { throw new Error('unexpected termination') }),
  }
  const manager = new Probe({
    clientEndpoint: { host: '127.0.0.1', port: (server.address() as AddressInfo).port },
    listenerPolicy: 'preserve-backend-default', baseDataRoot: '/test-owned-data', releaseVersion: version,
    environmentPolicy: 'isolated-baseline', developmentRendererOrigin: null,
  }, { host: host as any, folders: { shareArguments: async () => [] }, busy: () => false })
  const bridge = new ServerStatusManager(manager)
  try {
    await manager.startServer()
    expect(authenticated).toEqual(refused ? [true, true] : [true])
    if (refused) {
      expect(JSON.parse(posted)).toEqual({ version })
      expect(bridge.getStatus().diagnostic).toMatchObject({
        kind: 'update-failed', code: 'NEEDS_NEW_IMAGE', message: 'New image required',
      })
    }
    // The failure is delivered on the ready transition, before the next status snapshot.
    await bridge.checkServerHealth()
    network = startDesktopPrivateNetwork({
      embedded: () => ({
        baseUrl: manager.getServerBaseUrl(), credential: manager.getLaunchOwnerCredential(),
        fetch: manager.fetchEmbedded,
      }),
      onNodeRestarted: () => {},
    })
    await network.proxy.settled()
    expect(globalFetch.mock.calls.length).toBe(0)
    expect(requests).toEqual([
      '/rest/health keep-alive', '/rest/health keep-alive', '/rest/node-update keep-alive',
      ...(refused ? ['/rest/node-update keep-alive'] : []), '/rest/health keep-alive',
      '/graphql keep-alive', '/rest/private-network/relay keep-alive',
    ])
    expect(clients.size).toBe(1)
    await manager.stopServer()
    expect(closedBeforeStop).toBe(true)
    expect(requests).toHaveLength(refused ? 9 : 8)
    expect(requests.slice(-2)).toEqual(['/graphql keep-alive', '/rest/private-network/relay keep-alive'])
    expect(host.terminate).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(clients.size).toBe(0), { timeout: 1000 })
  } finally {
    globalFetch.mockRestore()
    await network?.proxy.stop()
    server.closeAllConnections()
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
})
