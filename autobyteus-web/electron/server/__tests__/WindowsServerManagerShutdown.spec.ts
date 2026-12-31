import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { WindowsServerManager, requestedNetworking } from '../windowsServerManager'
import { ServerStatusManager } from '../serverStatusManager'
import { NODE_REQUEST_PARTITION } from '../../privateNetwork/nodeRequestFetch'

const sessions = vi.hoisted(() => {
  const main = { closeAllConnections: vi.fn(async () => {}) }
  const window = { closeAllConnections: vi.fn(async () => {}) }
  return { main, window, fromPartition: vi.fn(() => main) }
})
vi.mock('electron', () => ({ app: { isPackaged: false }, session: { defaultSession: sessions.window, fromPartition: sessions.fromPartition } }))
vi.mock('../backendPortAvailability', async original => ({
  ...await original<typeof import('../backendPortAvailability')>(), assertBackendPortAvailable: vi.fn().mockResolvedValue(undefined),
}))

const { get, log } = vi.hoisted(() => ({ get: vi.fn(), log: { child: vi.fn(), info: vi.fn(), error: vi.fn(), warn: vi.fn() } }))
const settings = vi.hoisted(() => ({ readFile: vi.fn(), stat: vi.fn() }))
vi.mock('node:fs/promises', async importOriginal => ({ ...await importOriginal<typeof import('node:fs/promises')>(), ...settings }))
vi.mock('axios', () => ({ default: { get } }))
vi.mock('../../logger', () => { log.child.mockReturnValue(log); return { logger: log } })
vi.mock('node:timers/promises', () => ({ setTimeout: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)) }))
vi.mock('../services/AppDataService', () => { throw new Error('No native data on Windows') })

const ok = { status: 200, data: { status: 'ok' } }
const config = {
  clientEndpoint: { host: 'localhost', port: 54321 }, listenerPolicy: 'preserve-backend-default',
  baseDataRoot: '/test-owned-data', environmentPolicy: 'isolated-baseline', developmentRendererOrigin: null, releaseVersion: '1.5.17',
} as const
const args = ['--share', 'ro', 'D:\\Tax 2025', '/mnt/d/Tax 2025']

function fixture() {
  const calls: string[] = []
  const child = () => Object.assign(new EventEmitter(), {
    stdout: new PassThrough(), stderr: new PassThrough(), stdin: Object.assign(new EventEmitter(), { end: vi.fn() }),
    pid: 123, exitCode: null as number | null, signalCode: null,
  })
  let active = child()
  const exit = (code = 0) => { active.exitCode = code; active.emit('exit', code) }
  const host = {
    terminate: vi.fn(() => host.command(['--terminate', 'AutoByteus'])),
    hold: vi.fn(() => { calls.push('hold'); active = child(); return active }),
    asRoot: vi.fn(async () => { calls.push('stop'); exit(); return '' }),
    command: vi.fn(async ([action]) => { calls.push(action); if (action === '--terminate') exit(1); return '' }),
    distribution: vi.fn(),
    vmStartedAt: vi.fn(),
    // Windows' own programs, read when the node exits before health: nothing listens on the port.
    run: vi.fn(async () => ''),
  }
  const updates = {
    getStatus: vi.fn().mockResolvedValue({ version: '1.5.17' }),
    requestUpdate: vi.fn().mockResolvedValue({ kind: 'accepted' }),
  }
  const busy = vi.fn(() => false)
  const folders = { shareArguments: vi.fn(async () => args) }
  class Probe extends WindowsServerManager {
    protected async waitForPortToBeFree() { calls.push('port') }
  }
  const manager = new Probe(config, { host, folders, busy } as any, updates)
  const bridge = new ServerStatusManager(manager)
  return { manager, bridge, host, updates, busy, calls, folders, active: () => active, exit }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  get.mockReset().mockResolvedValue(ok).mockRejectedValueOnce(new Error('no earlier process'))
})
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers() })

it('launches with argv and the three names only; the secret goes to stdin and changes on restart', async () => {
  const { manager, bridge, host, active, calls } = fixture()
  manager.setRuntimeEnvOverrides({ BROWSER_BRIDGE: 'never-forward' })
  await bridge.initializeServer()
  const secret = manager.getLaunchOwnerCredential()
  expect(secret).toMatch(/^own_/)
  expect(active().stdin.end).toHaveBeenCalledExactlyOnceWith(secret + '\n')
  expect(host.hold).toHaveBeenCalledExactlyOnceWith(args, {
    AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_SERVER_HOST: 'http://localhost:54321', AUTOBYTEUS_SERVER_PORT: '54321',
  })
  expect(JSON.stringify([log.info.mock.calls, log.warn.mock.calls, log.error.mock.calls, host.hold.mock.calls])).not.toContain(secret)
  get.mockRejectedValueOnce(new Error('gone'))
  await bridge.restartServer()
  expect(calls).toEqual(['port', 'hold', 'stop', 'port', 'hold'])
  expect(host.asRoot).toHaveBeenCalledExactlyOnceWith(['--stop'], 150000)
  expect(manager.getLaunchOwnerCredential()).not.toBe(secret)
  expect(host.command).not.toHaveBeenCalled()
})

it.each(['quit', 'restart', 'restart-wsl', 'previous'])('releases both Chromium sessions around DS-B5: %s', async path => {
  const { manager, host, bridge } = fixture()
  if (path === 'previous') get.mockReset().mockResolvedValue(ok)
  await manager.startServer()
  get.mockRejectedValueOnce(new Error('gone'))
  if (path === 'quit') await manager.stopServer()
  if (path === 'restart') await bridge.restartServer()
  if (path === 'restart-wsl') expect(await manager.restartWsl()).toEqual({ ok: true })
  expect(host.asRoot).toHaveBeenCalledExactlyOnceWith(['--stop'], 150000)
  expect(host.terminate).not.toHaveBeenCalled()
  expect(sessions.fromPartition).toHaveBeenCalledWith(NODE_REQUEST_PARTITION)
  const stop = host.asRoot.mock.invocationCallOrder[0]
  for (const session of [sessions.main, sessions.window]) {
    const calls = session.closeAllConnections.mock.invocationCallOrder
    expect(calls).toHaveLength(2)
    expect(calls[0]).toBeLessThan(stop)
    expect(calls[1]).toBeGreaterThan(stop)
    if (path !== 'quit') expect(calls[1]).toBeLessThan(host.hold.mock.invocationCallOrder.at(-1)!)
    if (path === 'restart-wsl') expect(calls[1]).toBeLessThan(host.command.mock.invocationCallOrder[0])
  }
})

it('does not open a WSL session on quit if nothing launched', async () => {
  const { manager, calls } = fixture()
  await manager.stopServer()
  expect(calls).toEqual([])
  expect(sessions.window.closeAllConnections).not.toHaveBeenCalled()
})

it.each(['before', 'after'])('stops the desktop exactly once when its hold exited %s health', async timing => {
  const { manager, exit, host, calls } = fixture()
  if (timing === 'before') {
    get.mockRejectedValue(new Error('no server'))
    const starting = expect(manager.startServer()).rejects.toThrow('exited before health')
    await vi.advanceTimersByTimeAsync(0)
    exit(1)
    await starting
  } else {
    await manager.startServer()
    exit(1)
  }
  expect(manager.isServerProcessGone()).toBe(true)
  await Promise.all([manager.stopServer(), manager.stopServer()])
  await manager.stopServer()
  expect(calls).toEqual(['port', 'hold', 'stop'])
  expect(host.terminate).not.toHaveBeenCalled()
  expect(sessions.main.closeAllConnections).toHaveBeenCalledTimes(2)
})

it('forces only if the residual desktop cannot be stopped', async () => {
  const { manager, exit, host } = fixture()
  await manager.startServer()
  exit(1)
  host.asRoot.mockRejectedValueOnce(new Error('failed stop'))
  await manager.stopServer()
  expect(host.terminate).toHaveBeenCalledOnce()
  expect(sessions.window.closeAllConnections).toHaveBeenCalledTimes(2)
})

it('does not skip cleanup or force a healthy stop if one session is already unavailable', async () => {
  const { manager, host } = fixture()
  await manager.startServer()
  sessions.main.closeAllConnections.mockRejectedValueOnce(new Error('closed session'))
  await manager.stopServer()
  expect(host.asRoot).toHaveBeenCalledOnce()
  expect(host.terminate).not.toHaveBeenCalled()
  expect(sessions.window.closeAllConnections).toHaveBeenCalledTimes(2)
})

it('logs detached desktop processes from a clean stop without terminating WSL', async () => {
  const { manager, host, exit } = fixture()
  await manager.startServer()
  const report = 'Ending remaining vncuser processes:\n42 ssh-agent\n43 gpg-agent\n44 xiccd'
  host.asRoot.mockImplementationOnce(async () => { exit(); return report })
  await manager.stopServer()
  expect(log.info).toHaveBeenCalledWith(report)
  expect(host.terminate).not.toHaveBeenCalled()
})

it('stops a previous healthy instance before even checking the port', async () => {
  get.mockReset().mockResolvedValue(ok)
  const { manager, calls } = fixture()
  await manager.startServer()
  expect(get.mock.calls[0][0]).toBe('http://localhost:54321/rest/health')
  expect(calls).toEqual(['stop', 'port', 'hold'])
})

it.each(['timeout', 'nonzero'])('terminates only AutoByteus on %s', async reason => {
  const { manager, host, exit } = fixture()
  await manager.startServer()
  host.asRoot.mockImplementationOnce(async () => { if (reason === 'nonzero') exit(1); return '' })
  const stopping = manager.stopServer()
  if (reason === 'timeout') {
    await vi.advanceTimersByTimeAsync(149999)
    expect(host.command).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
  }
  await stopping
  expect(host.command).toHaveBeenCalledExactlyOnceWith(['--terminate', 'AutoByteus'])
})

it('does not launch if stopped while reading shares', async () => {
  const { manager, host, folders } = fixture()
  let release!: () => void
  folders.shareArguments.mockImplementationOnce(() => new Promise(resolve => { release = () => resolve(args) }))
  const start = expect(manager.startServer()).rejects.toThrow('startup stopped')
  await vi.advanceTimersByTimeAsync(0)
  await manager.stopServer()
  release()
  await start
  expect(host.hold).not.toHaveBeenCalled()
})

it.each(['succeeded', 'failed'])('waits across update downtime before ready: %s', async state => {
  const { manager, bridge, updates, host } = fixture()
  updates.getStatus.mockResolvedValueOnce({ version: '1.5.16' }).mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ version: '1.5.17', update: { state: 'running' } })
    .mockResolvedValueOnce({ version: state === 'succeeded' ? '1.5.17' : '1.5.16', update: { state, message: 'rollback details' } })
  const start = bridge.initializeServer()
  await vi.advanceTimersByTimeAsync(2100)
  expect(updates.requestUpdate).toHaveBeenCalledExactlyOnceWith('http://localhost:54321', '1.5.17')
  expect(bridge.getStatus()).toMatchObject({ status: 'updating', targetVersion: '1.5.17' })
  expect(manager.isRunning()).toBe(false)
  expect((await manager.restartWsl()).ok).toBe(false)
  expect(host.asRoot).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(900)
  await start
  expect(manager.isRunning()).toBe(true)
  expect(bridge.getStatus().diagnostic).toEqual(state === 'failed'
    ? { kind: 'update-failed', message: 'rollback details', version: '1.5.16', targetVersion: '1.5.17' } : undefined)
})

it.each(['immediate', 'after acceptance'])('keeps the previous node and logs the starter refusal: %s', async timing => {
  const { bridge, updates } = fixture()
  const refusal = { code: 'NEEDS_NEW_IMAGE', message: 'Use autobyteus-docker upgrade --all --tag 1.5.17' }
  updates.getStatus.mockResolvedValue({ version: '1.5.16' })
  if (timing === 'immediate') {
    updates.requestUpdate.mockResolvedValue({ kind: 'refused', ...refusal })
  } else {
    updates.getStatus.mockResolvedValueOnce({ version: '1.5.16' })
      .mockResolvedValueOnce({ version: '1.5.16', update: { state: 'refused', ...refusal } })
  }
  const start = bridge.initializeServer()
  await vi.advanceTimersByTimeAsync(1000)
  await start
  expect(bridge.getStatus()).toMatchObject({
    status: 'running', diagnostic: { kind: 'update-failed', version: '1.5.16', targetVersion: '1.5.17', ...refusal },
  })
  expect(log.warn).toHaveBeenCalledWith(expect.stringContaining(refusal.message))
})

it('refuses restart during a share change; otherwise stops, shuts down WSL, then starts', async () => {
  const { manager, busy, calls } = fixture()
  await manager.startServer()
  busy.mockReturnValueOnce(true)
  expect(await manager.restartWsl()).toMatchObject({ ok: false, code: 'STOP_FAILED' })
  get.mockRejectedValueOnce(new Error('gone'))
  expect(await manager.restartWsl()).toEqual({ ok: true })
  expect(calls).toEqual(['port', 'hold', 'stop', '--shutdown', 'port', 'hold'])
})

it.each(['STOP_FAILED', 'SHUTDOWN_FAILED', 'START_FAILED'])('stops at the failing restart stage: %s', async code => {
  const { manager, host, calls } = fixture()
  await manager.startServer()
  if (code === 'STOP_FAILED') host.asRoot.mockRejectedValueOnce(new Error('stop error'))
  if (code !== 'START_FAILED') host.command.mockRejectedValueOnce(new Error('command error'))
  else host.hold.mockImplementationOnce(() => { throw new Error('launch error') })
  get.mockRejectedValueOnce(new Error('gone'))
  expect(await manager.restartWsl()).toMatchObject({ ok: false, code })
  if (code !== 'START_FAILED') expect(calls.filter(s => s === 'port')).toHaveLength(1)
})

it('reads the requested setting only from wsl2', () => {
  expect(requestedNetworking('[Wsl2]\r\n networkingMode = Mirrored # saved')).toBe('mirrored')
  expect(requestedNetworking('[wsl2]\n#networkingMode=mirrored\n[other]\nnetworkingMode=mirrored')).toBe('nat')
})

it('re-reads config age against the VM, even after an external restart and a later edit', async () => {
  const { host, manager } = fixture()
  host.distribution.mockResolvedValue({ drive: 'D', folder: 'D:\\AutoByteus', diskBytes: 123 })
  settings.readFile.mockResolvedValue('[wsl2]\nnetworkingMode=mirrored')
  settings.stat.mockResolvedValue({ mtimeMs: 200 })
  host.vmStartedAt.mockResolvedValueOnce(100).mockResolvedValue(300)
  const first = await manager.info()
  expect(first).toMatchObject({ drive: 'D', diskBytes: 123, wslNetworkingRequested: 'mirrored', wslConfigNewerThanVm: true })
  expect(first).not.toHaveProperty('folder')
  expect(await manager.info()).toMatchObject({ wslNetworkingRequested: 'mirrored', wslConfigNewerThanVm: false })
  settings.stat.mockResolvedValue({ mtimeMs: 400 })
  expect((await manager.info()).wslConfigNewerThanVm).toBe(true)
  settings.readFile.mockRejectedValueOnce(new Error('ENOENT'))
  expect(await manager.info()).toMatchObject({ wslNetworkingRequested: 'nat', wslConfigNewerThanVm: false })
  expect(host.vmStartedAt).toHaveBeenCalledTimes(3)
})
