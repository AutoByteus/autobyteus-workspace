import { EventEmitter } from 'node:events'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterAll, beforeEach, expect, it, vi } from 'vitest'
import { WindowsServerManager } from '../windowsServerManager'
import { ServerStatusManager } from '../serverStatusManager'

// Before each start the app brings the Linux's own files to its version. Only the Linux is scripted.
const electron = vi.hoisted(() => ({ app: { isPackaged: true } }))
vi.mock('electron', () => {
  const session = { closeAllConnections: async () => {} }
  return { app: electron.app, session: { defaultSession: session, fromPartition: () => session } }
})
vi.mock('../backendPortAvailability', async original => ({
  ...await original<typeof import('../backendPortAvailability')>(), assertBackendPortAvailable: vi.fn().mockResolvedValue(undefined),
}))
const { get, log } = vi.hoisted(() => ({ get: vi.fn(), log: { child: vi.fn(), info: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
const readBundle = vi.hoisted(() => vi.fn())
vi.mock('node:fs/promises', async original => ({ ...await original<typeof import('node:fs/promises')>(), readFile: readBundle }))
vi.mock('axios', () => ({ default: { get } }))
vi.mock('../../logger', () => { log.child.mockReturnValue(log); return { logger: log } })
vi.mock('node:timers/promises', () => ({ setTimeout: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)) }))

const config = {
  clientEndpoint: { host: 'localhost', port: 54321 }, listenerPolicy: 'preserve-backend-default',
  baseDataRoot: '/test-owned-data', environmentPolicy: 'isolated-baseline', developmentRendererOrigin: null, releaseVersion: '1.5.17',
} as const
const id = 'b2'.repeat(32)
const resources = Object.getOwnPropertyDescriptor(process, 'resourcesPath')

function fixture() {
  const calls: string[] = []
  const child = () => Object.assign(new EventEmitter(), {
    stdout: new PassThrough(), stderr: new PassThrough(), stdin: Object.assign(new EventEmitter(), { end: vi.fn() }),
    pid: 123, exitCode: null as number | null, signalCode: null,
  })
  let active = child()
  const exit = () => { active.exitCode = 0; active.emit('exit', 0) }
  const host = {
    hold: vi.fn(() => { calls.push('hold'); active = child(); return active }),
    asRoot: vi.fn(async () => { calls.push('stop'); exit(); return '' }),
    rootWithInput: vi.fn(async (_script: string, _input: Buffer, _timeout: number, _signal?: AbortSignal) => {
      calls.push('layer')
      return 'LAYER installed ' + id
    }),
    terminate: vi.fn(async () => { calls.push('terminate'); return '' }),
    command: vi.fn(async () => ''), distribution: vi.fn(), vmStartedAt: vi.fn(), run: vi.fn(async () => ''),
  }
  class Probe extends WindowsServerManager {
    protected async waitForPortToBeFree() {}
  }
  const updates = { getStatus: vi.fn().mockResolvedValue({ version: '1.5.17' }), requestUpdate: vi.fn() }
  const manager = new Probe(config, { host, folders: { shareArguments: async () => [] }, busy: () => false } as any, updates)
  new ServerStatusManager(manager)
  return { manager, host, calls }
}
const logged = (lines: unknown[][]) => lines.map(line => String(line[0])).filter(line => line.includes('Linux layer'))

beforeEach(() => {
  vi.clearAllMocks()
  electron.app.isPackaged = true
  Object.defineProperty(process, 'resourcesPath', { configurable: true, value: '/app/resources' })
  readBundle.mockReset().mockResolvedValue(Buffer.from('bundle'))
  // No earlier node answers the first question; the started one does.
  get.mockReset().mockResolvedValue({ status: 200, data: { status: 'ok' } }).mockRejectedValueOnce(new Error('no earlier process'))
})
afterAll(() => {
  if (resources) Object.defineProperty(process, 'resourcesPath', resources)
  else delete (process as any).resourcesPath
})

it('stops an earlier node, updates the layer from the app resources, then starts', async () => {
  get.mockReset().mockResolvedValue({ status: 200, data: { status: 'ok' } })
  const { manager, host, calls } = fixture()
  await manager.startServer()
  expect(calls).toEqual(['stop', 'layer', 'hold'])
  expect(readBundle).toHaveBeenCalledExactlyOnceWith(join('/app/resources', 'wsl-layer.tar'))
  expect(host.terminate).not.toHaveBeenCalled()
  expect(logged(log.info.mock.calls)).toEqual(['Linux layer installed ' + id])
})

it('restarts the Linux before the start when its settings changed', async () => {
  const { manager, host, calls } = fixture()
  host.rootWithInput.mockImplementation(async () => { calls.push('layer'); return 'LAYER installed ' + id + ' restart' })
  await manager.startServer()
  expect(calls).toEqual(['layer', 'terminate', 'hold'])
})

it.each([
  ['the installer fails', ({ host }: ReturnType<typeof fixture>) => host.rootWithInput.mockRejectedValue(new Error('bash: syntax error'))],
  ['the packaged app has no bundle', () => readBundle.mockRejectedValue(new Error('ENOENT: wsl-layer.tar'))],
])('logs why and starts with the earlier files when %s', async (_label, fail) => {
  const box = fixture()
  fail(box)
  await box.manager.startServer()
  expect(box.host.hold).toHaveBeenCalledOnce()
  expect(box.host.terminate).not.toHaveBeenCalled()
  expect(log.warn).toHaveBeenCalledExactlyOnceWith(
    'Could not update the Linux layer; starting with its earlier files', expect.any(Error))
})

it('leaves the layer alone in a development run', async () => {
  electron.app.isPackaged = false
  const { manager, host, calls } = fixture()
  await manager.startServer()
  expect(calls).toEqual(['hold'])
  expect(host.rootWithInput).not.toHaveBeenCalled()
  expect(readBundle).not.toHaveBeenCalled()
})

it('does not start the node when the start is cancelled during the update', async () => {
  const { manager, host } = fixture()
  let aborted = false
  host.rootWithInput.mockImplementation((_script, _input, _timeout, signal) => new Promise<string>((_, reject) => {
    signal!.addEventListener('abort', () => { aborted = true; reject(signal!.reason) })
  }))
  const starting = manager.startServer().then(() => 'started', () => 'cancelled')
  await vi.waitFor(() => expect(host.rootWithInput).toHaveBeenCalled())
  await manager.stopServer()
  expect(await starting).toBe('cancelled')
  expect(aborted).toBe(true)
  await new Promise(resolve => setImmediate(resolve))
  expect(host.hold).not.toHaveBeenCalled()
  expect(log.warn).not.toHaveBeenCalled()
})
