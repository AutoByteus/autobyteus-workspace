import type { ChildProcess } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import { Agent } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import axios from 'axios'
import { app, session } from 'electron'
import type { WindowsNodeInfo, WslRestartResult } from '../../shared/windows'
import { logger } from '../logger'
import { createNodeUpdateClient, type NodeUpdateClient } from '../nodeAutoUpdate/nodeUpdateClient'
import { NODE_REQUEST_PARTITION, type NodeRequestFetch } from '../privateNetwork/nodeRequestFetch'
import { readWindowsPortHolders } from '../windows/windowsPortHolder'
import type { WslHost } from '../windows/wslHost'
import type { WindowsSharedFolders } from '../windows/windowsSharedFolders'
import { syncWslLayer } from '../windows/wslLayer'
import { PortConflictError } from './backendPortAvailability'
import { BaseServerManager } from './baseServerManager'
import type { EmbeddedServerLaunchConfig } from './embeddedServerLaunchConfig'
import { ShutdownIncompleteError, waitForChildExit } from './managedBackendStop'

export type WindowsServices = {
  host: Pick<WslHost, 'terminate' | 'asRoot' | 'command' | 'distribution' | 'hold' | 'vmStartedAt' | 'run' | 'rootWithInput'>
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
  private readonly nodeAgent: Agent
  private holdNeedsStop = false
  private distributionStop?: Promise<void>
  private version = ''
  private updating = false
  private restarting = false

  constructor(config: EmbeddedServerLaunchConfig, private readonly services: WindowsServices, updates?: NodeUpdateClient) {
    const agent = new Agent({ keepAlive: true })
    super(config, agent)
    this.nodeAgent = agent
    this.updates = updates ?? createNodeUpdateClient({
      credentialFor: () => this.getLaunchOwnerCredential(),
      fetch: this.fetchEmbedded,
    })
  }

  /** Only this app's node. C1 and relay discovery share health's HTTP pool,
   * never the global pool. Do not follow redirects with the owner header. */
  readonly fetchEmbedded: NodeRequestFetch = async (url, init) => {
    const { status, data } = await axios.request({
      url, method: init?.method, headers: init?.headers, signal: init?.signal, data: init?.body,
      httpAgent: this.nodeAgent, proxy: false, maxRedirects: 0, validateStatus: () => true,
    })
    return { status, ok: status >= 200 && status < 300, json: async () => data }
  }

  async info(): Promise<WindowsNodeInfo> {
    const disk = await this.services.host.distribution()
    if (!disk) throw new Error('AutoByteus is not set up')
    const file = join(homedir(), '.wslconfig')
    const config = await readFile(file, 'utf8').catch(() => '')
    const wslNetworkingRequested = requestedNetworking(config)
    const wslConfigNewerThanVm = wslNetworkingRequested === 'mirrored'
      && (await stat(file)).mtimeMs > await this.services.host.vmStartedAt()
    return { drive: disk.drive, diskBytes: disk.diskBytes, version: this.version, wslNetworkingRequested, wslConfigNewerThanVm }
  }

  protected async prepareStart(signal: AbortSignal) {
    const previous = await this.requestHealth(2000, signal)
      .then(reply => reply.status === 200 && reply.data.status === 'ok', () => false)
    signal.throwIfAborted()
    if (previous) await this.stopDistribution(null)
    await this.syncLayer(signal)
  }

  /** The Linux's own files follow the app, so a node set up by an earlier version gets its fixes
   * without a new download. A failure never stops the start: the earlier files run, and the next
   * start tries again. */
  private async syncLayer(signal: AbortSignal) {
    // A development run carries no layer bundle.
    if (!app.isPackaged) return void logger.info('Development run: the Linux layer is not updated')
    signal.throwIfAborted()
    try {
      const layer = await syncWslLayer(this.services.host, join(process.resourcesPath, 'wsl-layer.tar'), signal)
      logger.info(`Linux layer ${layer.state} ${layer.id}`)
      // WSL reads wsl.conf only when the Linux boots.
      if (layer.restart) await this.services.host.terminate()
    } catch (error) {
      signal.throwIfAborted()
      logger.warn('Could not update the Linux layer; starting with its earlier files', error)
    }
    signal.throwIfAborted()
  }

  /** A WSL node's port is busy only when a Windows program listens on it. Windows can refuse the
   * base's exclusive bind while the VM is up, although the Linux can bind and serve the port. */
  protected override async findPortConflict() {
    const { owners, readFailure } = await readWindowsPortHolders(this.services.host, this.serverPort)
    const found = [...owners.map(owner => `${owner.executable ?? 'unnamed program'} (pid ${owner.pid})`), readFailure]
    logger.info(`Windows listeners on port ${this.serverPort}: ${found.filter(Boolean).join(', ') || 'nothing'}`)
    if (!owners.length) return undefined
    return new PortConflictError({
      kind: 'port-conflict', port: this.serverPort, owners, inspection: 'available', observedAt: new Date().toISOString(),
    })
  }

  /** One read, no wait: the starter waits for the Linux's own bind. */
  protected override async waitForPortToBeFree(_timeoutMs?: number, signal?: AbortSignal) {
    const conflict = await this.findPortConflict()
    signal?.throwIfAborted()
    if (conflict) throw conflict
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
    this.holdNeedsStop = true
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
        if (response.kind !== 'accepted') {
          return this.updateFailed(response.message, response.kind === 'refused' ? response.code : undefined)
        }
      }
      // A switch and a rollback both involve a short interval with no HTTP server.
      for (;;) {
        await delay(1000, undefined, { signal })
        const status = await read()
        if (!status?.version || status.update?.state === 'running') continue
        if (status.version === target) return
        const update = status.update
        if (update?.state === 'failed' || update?.state === 'refused' || update?.state === 'succeeded') {
          return this.updateFailed(update.message ?? update.code ?? 'The node did not switch versions.', update.code)
        }
      }
    } finally { this.updating = false }
  }

  private updateFailed(message: string, code?: string | null) {
    const targetVersion = this.launchConfig.releaseVersion
    logger.warn(`Server update to ${targetVersion} failed; keeping ${this.version}: ${message}`)
    this.emit('update-failed', { kind: 'update-failed', code: code ?? undefined, message, version: this.version, targetVersion })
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

  public override stopServer(): Promise<void> {
    // The starter can exit before Quit while its independent desktop is still running.
    if (this.serverProcess || (!this.holdNeedsStop && !this.distributionStop)) return super.stopServer()
    this.cancelPendingStartup()
    return this.stopDistribution(null)
  }

  protected stopProcess(proc: ChildProcess) { return this.stopDistribution(proc) }

  private stopDistribution(proc: ChildProcess | null) {
    return this.distributionStop ??= this.stopAndDrain(proc).finally(() => {
      this.holdNeedsStop = false
      this.distributionStop = undefined
    })
  }

  private async releaseConnections() {
    // Close from the client side, not via Connection: close: the WSL relay
    // would otherwise keep TIME_WAIT on the server port in mirrored mode.
    this.nodeAgent.destroy()
    const drains = await Promise.allSettled([
      async () => session.defaultSession.closeAllConnections(),
      async () => session.fromPartition(NODE_REQUEST_PARTITION).closeAllConnections(),
    ].map(close => close()))
    for (const result of drains) {
      if (result.status === 'rejected') logger.warn('Could not drain desktop connections', result.reason)
    }
  }

  private async stopAndDrain(proc: ChildProcess | null) {
    await this.releaseConnections()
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
    } finally { await this.releaseConnections() }
  }
}
