import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { assertBackendPortAvailable, PortConflictError, waitForBackendPort } from '../backendPortAvailability'
import { WindowsServerManager } from '../windowsServerManager'
import { ServerStatusManager } from '../serverStatusManager'
import { ServerStatus } from '../../../types/serverStatus'

// The start path of a WSL node with the port check in place; only Windows' own programs are scripted.
vi.mock('electron', () => {
  const session = { closeAllConnections: async () => {} }
  return { app: { isPackaged: false }, session: { defaultSession: session, fromPartition: () => session } }
})
vi.mock('../backendPortAvailability', async original => ({
  ...await original<typeof import('../backendPortAvailability')>(), waitForBackendPort: vi.fn(), assertBackendPortAvailable: vi.fn(),
}))
// What the base's diagnosis reads on win32, where it can name no owner.
vi.mock('../portOwnerInspector', () => ({
  inspectPortOwner: async (port: number) => ({ kind: 'port-conflict', port, owners: [], inspection: 'unavailable', observedAt: 'test' }),
}))
const { get, log } = vi.hoisted(() => ({ get: vi.fn(), log: { child: vi.fn(), info: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
vi.mock('axios', () => ({ default: { get } }))
vi.mock('../../logger', () => { log.child.mockReturnValue(log); return { logger: log } })
vi.mock('node:timers/promises', () => ({ setTimeout: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)) }))

const config = {
  clientEndpoint: { host: 'localhost', port: 54321 }, listenerPolicy: 'preserve-backend-default',
  baseDataRoot: '/test-owned-data', environmentPolicy: 'isolated-baseline', developmentRendererOrigin: null, releaseVersion: '1.5.17',
} as const
const listener = (address: string, pid: number) => `  TCP    ${address}:54321        ${address === '[::1]' ? '[::]' : '0.0.0.0'}:0              LISTENING       ${pid}`

function fixture() {
  const listening: string[] = []
  const images = new Map<number, string>([[4160, 'wslrelay.exe'], [912, 'node.exe']])
  const child = () => Object.assign(new EventEmitter(), {
    stdout: new PassThrough(), stderr: new PassThrough(), stdin: Object.assign(new EventEmitter(), { end: vi.fn() }),
    pid: 123, exitCode: null as number | null, signalCode: null,
  })
  let active = child()
  const exit = () => { active.exitCode = 0; active.emit('exit', 0) }
  const host = {
    run: vi.fn(async (file: string, args: string[]) => file === 'netstat.exe'
      ? listening.filter(row => row.includes('[') === (args[2] === 'TCPv6')).join('\r\n')
      : `"${images.get(Number(args[1].split(' ').at(-1)))}","912","Console","1","48,000 K"`),
    hold: vi.fn(() => { active = child(); return active }),
    asRoot: vi.fn(async () => { exit(); return '' }),
    command: vi.fn(async () => ''),
    terminate: vi.fn(), distribution: vi.fn(), vmStartedAt: vi.fn(),
  }
  const updates = { getStatus: vi.fn().mockResolvedValue({ version: '1.5.17' }), requestUpdate: vi.fn() }
  const manager = new WindowsServerManager(config, { host, folders: { shareArguments: async () => [] }, busy: () => false } as any, updates)
  const bridge = new ServerStatusManager(manager)
  /** The held process ends before health, as after a failed server start. */
  const die = async (detail: string) => {
    active.stderr.write(detail)
    await new Promise(resolve => setImmediate(resolve))
    active.exitCode = 1
    active.emit('exit', 1)
  }
  return { manager, bridge, host, listening, die }
}

const portLines = () => [...log.info.mock.calls, ...log.warn.mock.calls].map(([line]) => String(line)).filter(line => line.startsWith('Windows listeners'))

beforeEach(() => {
  vi.clearAllMocks()
  get.mockReset().mockImplementation(async () => ({ status: 200, data: { status: 'ok' } }))
  get.mockRejectedValueOnce(new Error('no earlier process'))
  // The base check as it ended on the PC with the VM up: Windows refused the bind although nothing held the port.
  vi.mocked(waitForBackendPort).mockRejectedValue(new PortConflictError(
    { kind: 'port-conflict', port: 54321, owners: [], inspection: 'unavailable', observedAt: 'test' }))
  vi.mocked(assertBackendPortAvailable).mockRejectedValue(Object.assign(new Error('listen EADDRINUSE'), { code: 'EADDRINUSE' }))
})
afterEach(() => { vi.useRealTimers() })

it('starts a WSL node although Windows refuses the bind, when only WSL itself listens', async () => {
  const { manager, bridge, host, listening } = fixture()
  listening.push(listener('127.0.0.1', 4160), listener('[::1]', 4160))
  await bridge.initializeServer()
  expect(bridge.getStatus().status).toBe(ServerStatus.RUNNING)
  expect(host.hold).toHaveBeenCalledOnce()
  expect(waitForBackendPort).not.toHaveBeenCalled()
  expect(portLines()).toEqual(['Windows listeners on port 54321: nothing'])
  await manager.stopServer()
})

it.each([
  ['127.0.0.1', 912, { pid: 912, executable: 'node.exe' }, 'node.exe (pid 912)'],
  ['[::1]', 912, { pid: 912, executable: 'node.exe' }, 'node.exe (pid 912)'],
] as const)('refuses, naming the Windows program that listens on %s', async (address, pid, owner, named) => {
  const { bridge, host, listening } = fixture()
  listening.push(listener(address, pid))
  await expect(bridge.initializeServer()).rejects.toBeInstanceOf(PortConflictError)
  expect(bridge.getStatus()).toMatchObject({
    status: ServerStatus.ERROR, message: 'Backend port 54321 is in use',
    diagnostic: { kind: 'port-conflict', port: 54321, owners: [owner], inspection: 'available', observedAt: expect.any(String) },
  })
  expect(host.hold).not.toHaveBeenCalled()
  expect(portLines()).toEqual([`Windows listeners on port 54321: ${named}`])
})

it('lets the Linux decide when netstat cannot be read', async () => {
  const { manager, bridge, host } = fixture()
  host.run.mockRejectedValue(new Error('netstat timed out'))
  await bridge.initializeServer()
  expect(bridge.getStatus().status).toBe(ServerStatus.RUNNING)
  expect(host.hold).toHaveBeenCalledOnce()
  expect(portLines()).toEqual([expect.stringContaining('netstat timed out')])
  await manager.stopServer()
})

it('runs the same check on Restart Server and on restart-wsl', async () => {
  const { manager, bridge, host, listening } = fixture()
  await bridge.initializeServer()
  listening.push(listener('127.0.0.1', 912))
  get.mockRejectedValueOnce(new Error('the node is stopped'))
  await bridge.restartServer()
  expect(bridge.getStatus()).toMatchObject({ status: ServerStatus.ERROR, diagnostic: { kind: 'port-conflict', port: 54321 } })
  get.mockRejectedValueOnce(new Error('the node is stopped'))
  await expect(manager.restartWsl()).resolves.toMatchObject({ ok: false, code: 'START_FAILED', detail: expect.stringContaining('port 54321 is in use') })
  expect(host.command).toHaveBeenCalledExactlyOnceWith(['--shutdown'])
  expect(host.hold).toHaveBeenCalledOnce()
  expect(portLines()).toHaveLength(3)
})

it.each([
  ['nothing listens on Windows', (_: ReturnType<typeof fixture>) => {}],
  ["only WSL's relay listens", ({ listening }: ReturnType<typeof fixture>) => { listening.push(listener('127.0.0.1', 4160)) }],
  ['netstat cannot be read', ({ host }: ReturnType<typeof fixture>) => { host.run.mockRejectedValue(new Error('netstat timed out')) }],
])("keeps the node's own error when it exits before health and %s (CR-19)", async (_case, arrange) => {
  const node = fixture()
  get.mockReset().mockRejectedValue(new Error('not listening'))
  const start = expect(node.bridge.initializeServer()).rejects.toThrow('exited before health was available (code 1)')
  await vi.waitFor(() => expect(node.host.hold).toHaveBeenCalled())
  arrange(node)
  await node.die('the server could not open its database')
  await start
  expect(node.bridge.getStatus()).toMatchObject({ status: ServerStatus.ERROR, message: expect.stringContaining('the server could not open its database') })
  expect(node.bridge.getStatus().diagnostic).toBeUndefined()
  expect(assertBackendPortAvailable).not.toHaveBeenCalled()
})

it('blames the port, with its owner, when a Windows program took it and the node exits before health (CR-19)', async () => {
  const { bridge, host, listening, die } = fixture()
  get.mockReset().mockRejectedValue(new Error('not listening'))
  const start = expect(bridge.initializeServer()).rejects.toBeInstanceOf(PortConflictError)
  await vi.waitFor(() => expect(host.hold).toHaveBeenCalled())
  listening.push(listener('127.0.0.1', 912))
  await die('EADDRINUSE')
  await start
  expect(bridge.getStatus()).toMatchObject({
    status: ServerStatus.ERROR, message: 'Backend port 54321 is in use',
    diagnostic: { kind: 'port-conflict', port: 54321, owners: [{ pid: 912, executable: 'node.exe' }], inspection: 'available' },
  })
})

it('raises nothing late when the app is stopped while an early exit is being diagnosed (CR-19)', async () => {
  const { manager, host, listening, die } = fixture()
  get.mockReset().mockRejectedValue(new Error('not listening'))
  const errors = vi.fn()
  manager.on('error', errors)
  const stopped = expect(manager.startServer()).rejects.toThrow('Server startup stopped')
  await vi.waitFor(() => expect(host.hold).toHaveBeenCalled())
  let answer!: (value: string) => void
  host.run.mockImplementationOnce(() => new Promise<string>(resolve => { answer = resolve }))
  listening.push(listener('127.0.0.1', 912))
  await die('failed')
  await vi.waitFor(() => expect(answer).toBeTypeOf('function'))
  await manager.stopServer()
  answer(listener('127.0.0.1', 912))
  await stopped
  await new Promise(resolve => setImmediate(resolve))
  expect(errors).not.toHaveBeenCalled()
})

it('raises nothing for a start that was stopped while the port was read', async () => {
  const { manager, host } = fixture()
  let answer!: (value: string) => void
  host.run.mockImplementationOnce(() => new Promise<string>(resolve => { answer = resolve }))
  const errors = vi.fn()
  manager.on('error', errors)
  const start = manager.startServer()
  const stopped = expect(start).rejects.toThrow('Server startup stopped')
  await vi.waitFor(() => expect(host.run).toHaveBeenCalled())
  await manager.stopServer()
  answer(listener('127.0.0.1', 912))
  await stopped
  await new Promise(resolve => setImmediate(resolve))
  expect(errors).not.toHaveBeenCalled()
  expect(host.hold).not.toHaveBeenCalled()
})
