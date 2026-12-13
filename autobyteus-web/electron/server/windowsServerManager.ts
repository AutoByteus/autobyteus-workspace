import type { ChildProcess } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import axios from 'axios'
import type { WindowsNodeInfo, WslRestartResult } from '../../shared/windows'
import { logger } from '../logger'
import { createNodeUpdateClient, type NodeUpdateClient } from '../nodeAutoUpdate/nodeUpdateClient'
import type { WslHost } from '../windows/wslHost'
import type { WindowsSharedFolders } from '../windows/windowsSharedFolders'
import { BaseServerManager } from './baseServerManager'
import type { EmbeddedServerLaunchConfig } from './embeddedServerLaunchConfig'
import { ShutdownIncompleteError, waitForChildExit } from './managedBackendStop'

export type WindowsServices = {
  host: Pick<WslHost, 'terminate' | 'asRoot' | 'command' | 'distribution' | 'hold' | 'vmStartedAt'>
  folders: Pick<WindowsSharedFolders, 'shareArguments'>
  busy(): boolean
}

export function requestedNetworking(config: string) {
  let inWsl = false
  let mirrored = false
  for (const raw of config.split('\n')) {
    const line = raw.replace(/[;#].*$/, '').trim().toLowerCase()
    if (line.startsWith('[')) inWsl = line === '[wsl2]'
    if (inWsl && /^networkingmode\s*=/.test(line)) mirrored = /^networkingmode\s*=\s*mirrored$/.test(line)
  }
  return mirrored ? 'mirrored' : 'nat'
}

/** The held child is the foreground WSL starter, not a local Node process. */
export class WindowsServerManager extends BaseServerManager {
  protected gracefulShutdownTimeoutMs = 150_000
  private readonly updates: NodeUpdateClient
  private version = ''
  private updating = false
  private restarting = false

  constructor(config: EmbeddedServerLaunchConfig, private readonly services: WindowsServices, updates?: NodeUpdateClient) {
    super(config)
    this.updates = updates ?? createNodeUpdateClient({ fetch, credentialFor: () => this.getLaunchOwnerCredential() })
  }

  async info(): Promise<WindowsNodeInfo> {
    const disk = await this.services.host.distribution()
    if (!disk) throw new Error('AutoByteus is not set up')
    const file = join(homedir(), '.wslconfig')
    const config = await readFile(file, 'utf8').catch(() => '')
    const wslNetworkingRequested = requestedNetworking(config)
    const wslConfigNewerThanVm = wslNetworkingRequested === 'mirrored'
      && (await stat(file)).mtimeMs > await this.services.host.vmStartedAt()
    return { ...disk, version: this.version, wslNetworkingRequested, wslConfigNewerThanVm }
  }

  protected async prepareStart(signal: AbortSignal) {
    const previous = await axios.get(this.getServerUrls().health, { signal, timeout: 2000 })
      .then(reply => reply.status === 200 && reply.data.status === 'ok', () => false)
    signal.throwIfAborted()
    if (previous) await this.stopDistribution(null)
  }

  protected async launchServerProcess(signal: AbortSignal) {
    const args = await this.services.folders.shareArguments()
    signal.throwIfAborted()
    const proc = this.services.host.hold(args, {
      AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1',
      AUTOBYTEUS_SERVER_HOST: this.serverUrl,
      AUTOBYTEUS_SERVER_PORT: String(this.serverPort),
    })
    this.serverProcess = proc
    // Keep only the WSL startup failure text, never the server's steady-state output.
    let detail = ''
    const capture = (chunk: Buffer) => { detail = (detail + chunk.toString()).slice(-4096) }
    const clear = () => {
      proc.stderr.off('data', capture)
      proc.stdout.off('data', capture)
      this.off('healthy', clear)
      detail = ''
    }
    proc.stderr.on('data', capture)
    proc.stdout.on('data', capture)
    this.once('healthy', clear)
    this.setupProcessHandlers({ startupDetail: () => detail ? '\n' + detail.trim() : '', reportCleanExit: true })
    proc.once('exit', clear)
    proc.stdin.on('error', () => logger.warn('WSL startup input was closed'))
    proc.stdin.end(this.newLaunchCredential() + '\n')
  }

  protected async afterHealth(signal: AbortSignal) {
    const target = this.launchConfig.releaseVersion
    const read = async () => {
      const result = await this.updates.getStatus(this.serverUrl, target)
      signal.throwIfAborted()
      if (result?.version) this.version = result.version
      return result
    }
    const current = await read()
    if (!current?.version) throw new Error('Your AutoByteus did not report its version.')
    if (this.version === target && current.update?.state !== 'running') return
    this.updating = true
    this.emit('updating', target)
    try {
      if (current.update?.state !== 'running') {
        const response = await this.updates.requestUpdate(this.serverUrl, target)
        signal.throwIfAborted()
        if (response.kind !== 'accepted') return this.updateFailed(response.message)
      }
      // A switch and a rollback both involve a short interval with no HTTP server.
      for (;;) {
        await delay(1000, undefined, { signal })
        const status = await read()
        if (!status?.version || status.update?.state === 'running') continue
        if (status.version === target) return
        const update = status.update
        if (update?.state === 'failed' || update?.state === 'refused' || update?.state === 'succeeded') {
          return this.updateFailed(update.message ?? update.code ?? 'The node did not switch versions.')
        }
      }
    } finally { this.updating = false }
  }

  private updateFailed(message: string) {
    this.emit('update-failed', { kind: 'update-failed', message, version: this.version, targetVersion: this.launchConfig.releaseVersion })
  }

  canRestart() { return !this.updating && !this.restarting && !this.services.busy() }

  async restartWsl(): Promise<WslRestartResult> {
    if (!this.canRestart()) return { ok: false, code: 'STOP_FAILED', detail: 'AutoByteus is busy.' }
    this.restarting = true
    let code: 'STOP_FAILED' | 'SHUTDOWN_FAILED' | 'START_FAILED' = 'STOP_FAILED'
    try {
      this.emit('restarting')
      await this.stopServer()
      code = 'SHUTDOWN_FAILED'
      await this.services.host.command(['--shutdown'])
      code = 'START_FAILED'
      await this.startServer()
      return { ok: true }
    } catch (error) {
      if (code !== 'START_FAILED' && this.listenerCount('error')) this.emit('error', error)
      return { ok: false, code, detail: String(error) }
    } finally { this.restarting = false }
  }

  protected stopProcess(proc: ChildProcess) { return this.stopDistribution(proc) }

  private async stopDistribution(proc: ChildProcess | null) {
    const deadline = Date.now() + this.gracefulShutdownTimeoutMs
    try {
      const cleanup = await this.services.host.asRoot(['--stop'], this.gracefulShutdownTimeoutMs)
      if (cleanup) logger.info(cleanup)
      if (!proc) return
      await waitForChildExit(proc, deadline - Date.now())
      if (proc.exitCode !== 0) throw new Error('WSL starter exited with ' + proc.exitCode)
    } catch (error) {
      logger.warn('Forcing stop of the AutoByteus distribution', error)
      try {
        await this.services.host.terminate()
        if (proc) await waitForChildExit(proc, 5000)
      } catch (failure) {
        throw new ShutdownIncompleteError('WSL shutdown incomplete: ' + String(failure))
      }
    }
  }
}
