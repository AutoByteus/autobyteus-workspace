import type { ChildProcess } from 'child_process'
import { randomBytes } from 'crypto'
import type { Agent } from 'node:http'
import { HealthChecker } from './services/HealthChecker'
import { EventEmitter } from 'events'
import { waitForBackendPort, assertBackendPortAvailable, isAddressInUse, PortConflictError } from './backendPortAvailability'
import { inspectPortOwner } from './portOwnerInspector'
import { stopManagedBackend, waitForChildExit, childExited, ShutdownIncompleteError } from './managedBackendStop'
import { PROCESS_TREE_GRACE_MS, readProcessTable, selectServerTreeTargets, signalTargets, waitForTargetsGone, type KillTarget } from './serverProcessTree'
import { logger as rootLogger } from '../logger'
import {
  formatEmbeddedServerClientBaseUrl,
  formatEmbeddedServerClientWebSocketBaseUrl,
} from '../../shared/embeddedServerClientEndpoint'
import { createServerProcessOutputForwarder } from './serverOutputLogging'
import { parseEmbeddedServerPlatformFatal, platformFatalError } from './embeddedServerPlatformFatal'
import type { EmbeddedServerLaunchConfig } from './embeddedServerLaunchConfig'
import { buildServerProcessEnv } from './serverRuntimeEnv'
import type { EmbeddedServerUrls } from '../../types/serverStatus'

const logger = rootLogger.child('server.base-server-manager')

/**
 * The variable that hands the node this start's launch owner credential (node access model NA-5, NA-15). It is set
 * only in the node process's spawn environment; the node removes it from its environment before any other code loads.
 */
export const LAUNCH_OWNER_CREDENTIAL_ENV = 'AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL'
export const RELEASE_VERSION_ENV = 'AUTOBYTEUS_RELEASE_VERSION'

const createLaunchOwnerCredential = (): string => `own_${randomBytes(32).toString('base64url')}`
const stdoutLogger = rootLogger.child('embedded-server.stdout')
const stderrLogger = rootLogger.child('embedded-server.stderr')

/**
 * Base server manager with platform-agnostic functionality.
 * Simplified to always use an internal server.
 * Now extends EventEmitter for robust event handling.
 */
export abstract class BaseServerManager extends EventEmitter {
  protected serverProcess: ChildProcess | null = null
  protected isServerRunning: boolean = false
  protected readonly serverPort: number
  protected readonly serverUrl: string
  protected readonly serverWebSocketUrl: string
  protected ready: boolean = false
  protected serverStartTime: number = 0
  protected startupWarningAfterMs: number = 100000 // Informational only; not a deadline
  protected gracefulShutdownTimeoutMs: number = 20000
  protected runtimeEnvOverrides: Record<string, string> = {}
  /** This start's launch owner credential: memory only, never stored or logged; a new one at every start. */
  private launchOwnerCredential: string | null = null
  protected healthPollIntervalMs: number = 250
  private stopPromise: Promise<void> | null = null
  private pendingStartup: { promise: Promise<void>; cancel: () => void } | null = null
  private startupGeneration: number = 0
  private settledStartupGeneration: number = 0
  private lastStartupError: Error | null = null

  private readonly health: HealthChecker

  constructor(protected readonly launchConfig: EmbeddedServerLaunchConfig, httpAgent?: Agent) {
    super()
    if (launchConfig.listenerPolicy !== 'preserve-backend-default') {
      throw new Error(`Unsupported embedded server listener policy: ${launchConfig.listenerPolicy}`)
    }
    this.serverPort = launchConfig.clientEndpoint.port
    this.serverUrl = formatEmbeddedServerClientBaseUrl(launchConfig.clientEndpoint)
    this.health = new HealthChecker(this.serverUrl, httpAgent)
    this.serverWebSocketUrl = formatEmbeddedServerClientWebSocketBaseUrl(launchConfig.clientEndpoint)
  }

  /**
   * Wait for the server port to be free before starting the server.
   * This is to ensure that TIME_WAIT state has cleared.
   */
  protected async waitForPortToBeFree(
    timeoutMs: number = (process.platform === 'linux' ? 10000 : 5000),
    signal?: AbortSignal
  ): Promise<void> {
    await waitForBackendPort(this.serverPort, timeoutMs, signal)
  }

  /** Start once; all callers share the same pending startup, including preflight. */
  public startServer(): Promise<void> {
    if (this.pendingStartup) return this.pendingStartup.promise
    if (this.isRunning()) return Promise.resolve()
    if (this.serverProcess && !childExited(this.serverProcess)) return Promise.reject(new ShutdownIncompleteError('Previous backend exit remains unconfirmed'))

    const generation = ++this.startupGeneration
    this.settledStartupGeneration = 0
    this.lastStartupError = null
    this.ready = false
    this.isServerRunning = false
    const controller = new AbortController()
    const cancelled = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true })
    })
    const cancel = () => {
      const error = generation === this.startupGeneration && this.lastStartupError
        ? this.lastStartupError : new Error('Server startup stopped')
      if (generation === this.startupGeneration && this.settledStartupGeneration !== generation) {
        this.settledStartupGeneration = generation
        this.lastStartupError = error
      }
      controller.abort(error)
    }
    this.once('stopped', cancel)
    // Defer setup until pending ownership and cancellation are installed.
    const work = Promise.resolve().then(() => this.startAttempt(generation, controller.signal))
    const promise = Promise.race([work, cancelled]).finally(() => {
      this.removeListener('stopped', cancel)
      if (this.pendingStartup?.promise === promise) this.pendingStartup = null
    })
    this.pendingStartup = { promise, cancel }
    return promise
  }

  /** Platform stop overrides must also cancel preflight/no-close startup waits. */
  protected cancelPendingStartup(): void {
    this.pendingStartup?.cancel()
  }

  private async startAttempt(generation: number, signal: AbortSignal): Promise<void> {
    try {
      signal.throwIfAborted()
      await this.prepareStart(signal)
      signal.throwIfAborted()
      this.serverStartTime = Date.now()

      // Wait for the port to be free to avoid TIME_WAIT conflicts
      await this.waitForPortToBeFree(undefined, signal);
      signal.throwIfAborted()

      // Always start a new internal server process.
      await this.launchServerProcess(signal)
      const launchedProcess = this.serverProcess
      if (!launchedProcess) {
        throw new Error('Server launcher did not provide a child process')
      }
      signal.throwIfAborted()
      await this.waitForServerReady(generation, launchedProcess, signal)
      signal.throwIfAborted()
      await this.afterHealth(signal)
      signal.throwIfAborted()
      if (this.lastStartupError) throw this.lastStartupError
      if (generation !== this.startupGeneration || launchedProcess !== this.serverProcess) throw new Error('Backend exited during startup')
      this.isServerRunning = true
      this.ready = true
      this.settledStartupGeneration = generation
      this.emit('ready')
    } catch (error) {
      logger.error('Failed to start server:', error)
      const normalized = error instanceof Error ? error : new Error(`${error}`)
      if (!signal.aborted) this.settleStartupError(generation, normalized)
      throw normalized
    }
  }

  protected abstract prepareStart(signal: AbortSignal): Promise<void>
  protected async afterHealth(_signal: AbortSignal): Promise<void> {}

  /**
   * Launch the server process - to be implemented by platform-specific subclasses.
   */
  protected abstract launchServerProcess(signal: AbortSignal): Promise<void>;

  /**
   * Stop the backend server with graceful-to-forceful fallback.
   * First sends SIGTERM for graceful shutdown, then escalates to SIGKILL if timeout expires.
   */
  public stopServer(): Promise<void> {
    this.cancelPendingStartup()
    if (this.stopPromise) return this.stopPromise
    const proc = this.serverProcess
    if (!proc) return Promise.resolve()
    this.stopPromise = this.stopProcess(proc).finally(() => {
        if (childExited(proc) && this.serverProcess === proc) {
          this.serverProcess = null; this.isServerRunning = false; this.ready = false; this.emit('stopped')
        }
        this.stopPromise = null
      })
    return this.stopPromise
  }
  /** The managed server process is confirmed gone: none was started, or it has an exit code or signal. */
  public isServerProcessGone(): boolean {
    return !this.serverProcess || childExited(this.serverProcess)
  }
  protected stopProcess(proc: ChildProcess): Promise<void> {
    return stopManagedBackend(proc, this.gracefulShutdownTimeoutMs,
      () => this.requestGracefulStop(proc), () => this.forceStop(proc))
  }
  protected async requestGracefulStop(proc: ChildProcess): Promise<void> {
    if (!childExited(proc)) proc.kill('SIGTERM')
    await waitForChildExit(proc, this.gracefulShutdownTimeoutMs)
  }
  /**
   * POSIX force step: stop the server's whole tree, not the server alone. Record its descendants
   * first, SIGTERM them (runtime CLIs end their own tool commands on SIGTERM, not on SIGKILL or EOF),
   * SIGKILL the server, then SIGKILL the recorded survivors after a short grace.
   */
  protected async forceStop(proc: ChildProcess): Promise<void> {
    if (childExited(proc) || !proc.pid) return
    const kill: KillTarget = (target, signal) => { process.kill(target, signal) }
    let targets: number[] = []
    try { targets = selectServerTreeTargets(await readProcessTable(), proc.pid) }
    catch (error) { logger.warn(`Server process tree unreadable; force-stopping the server only: ${String(error)}`) }
    if (targets.length) logger.warn(`Force-stopping the server and ${targets.length} recorded descendant target(s)`)
    const logFailures = (errors: unknown[], signal: NodeJS.Signals) => {
      for (const error of errors) logger.warn(`Server process-tree ${signal} failed: ${String(error)}`)
    }
    logFailures(signalTargets(targets, 'SIGTERM', kill), 'SIGTERM')
    if (!childExited(proc)) proc.kill('SIGKILL')
    if (!targets.length) return
    const survivors = await waitForTargetsGone(targets, PROCESS_TREE_GRACE_MS, kill)
    logFailures(signalTargets(survivors, 'SIGKILL', kill), 'SIGKILL')
  }

  public requestHealth(timeout: number, signal?: AbortSignal) {
    return this.health.request(timeout, signal)
  }

  /** Check if the server is healthy by calling the health check endpoint. */
  protected async checkServerHealth(
    generation: number = this.startupGeneration,
    process: ChildProcess | null = this.serverProcess
  ): Promise<void> {
    try {
      const response = await this.requestHealth(2000)
      if (response.status === 200 && response.data.status === 'ok') {
        if (generation !== this.startupGeneration || process !== this.serverProcess) {
          return
        }
        if (!this.ready && this.settledStartupGeneration !== generation) this.emit('healthy')
      }
    } catch (error) {
      // Ignore errors during health check polling.
    }
  }

  /**
   * Check if the server is running.
   */
  public isRunning(): boolean {
    return this.isServerRunning && this.ready
  }

  /**
   * Get the server port.
   */
  public getServerPort(): number {
    return this.serverPort
  }

  /**
   * Get the server URL (base URL without path).
   */
  public getServerBaseUrl(): string {
    return this.serverUrl
  }

  /**
   * Get the server API URLs for all required endpoints.
   */
  public getServerUrls(): EmbeddedServerUrls {
    return {
      graphql: `${this.serverUrl}/graphql`,
      rest: `${this.serverUrl}/rest`,
      graphqlWs: `${this.serverWebSocketUrl}/graphql`,
      terminalWs: `${this.serverWebSocketUrl}/ws/terminal`,
      health: `${this.serverUrl}/rest/health`
    }
  }

  public setRuntimeEnvOverrides(overrides: Record<string, string | null | undefined>): void {
    const next: Record<string, string> = {}
    for (const [key, value] of Object.entries(overrides)) {
      if (typeof value === 'string' && value.trim().length > 0) {
        next[key] = value
      }
    }
    this.runtimeEnvOverrides = next
  }

  protected getRuntimeEnvOverrides(): Record<string, string> {
    return { ...this.runtimeEnvOverrides }
  }

  /** The launch owner credential of the node process started last (null before the first start). */
  public getLaunchOwnerCredential(): string | null {
    return this.launchOwnerCredential
  }

  protected newLaunchCredential(): string {
    this.launchOwnerCredential = createLaunchOwnerCredential()
    this.emit('launch-credential-changed')
    return this.launchOwnerCredential
  }

  /**
   * Compose the server child environment under this launch's environment policy, with a fresh launch owner
   * credential for this start (the spawn environment only; never Electron's own environment).
   */
  protected buildServerEnv(loginShellPath: string | null): NodeJS.ProcessEnv {
    return {
      ...buildServerProcessEnv({
        policy: this.launchConfig.environmentPolicy,
        callerEnv: process.env,
        loginShellPath,
        publicServerUrl: this.serverUrl,
        developmentRendererOrigin: this.launchConfig.developmentRendererOrigin,
        runtimeOverrides: this.getRuntimeEnvOverrides(),
      }),
      [LAUNCH_OWNER_CREDENTIAL_ENV]: this.newLaunchCredential(),
      // autobyteus-581: the release the node runs, so its computers with AutoByteus start from the same server image (DESIGN rule 9);
      // autobyteus-685 E3-2: also the version its node-update route answers (the Nodes page's "Server <version>").
      [RELEASE_VERSION_ENV]: this.launchConfig.releaseVersion,
    }
  }

  /**
   * Set up event handlers for the server process.
   */
  protected setupProcessHandlers(options?: { startupDetail: () => string; reportCleanExit: boolean }): void {
    if (!this.serverProcess) return
    const process = this.serverProcess
    const generation = this.startupGeneration
    let httpStartupFailure: Error | undefined
    const capturePlatformFatal = (line: string): void => {
      if (
        generation !== this.startupGeneration
        || process !== this.serverProcess
        || this.ready
      ) return
      const fatal = parseEmbeddedServerPlatformFatal(line)
      if (fatal?.code === 'HTTP_SERVER_INITIALIZATION_FAILED') {
        // Bind can race the preflight. Diagnose only after this captured child exits,
        // otherwise its own partially initialized listener could look external.
        httpStartupFailure = platformFatalError(fatal)
      } else if (fatal) this.settleStartupError(generation, platformFatalError(fatal))
    }
    const stdoutForwarder = createServerProcessOutputForwarder(
      stdoutLogger,
      'info',
      capturePlatformFatal,
    )
    const stderrForwarder = createServerProcessOutputForwarder(
      stderrLogger,
      'error',
      capturePlatformFatal,
    )

    this.serverProcess.stdout?.on('data', (data) => {
      const output = data.toString()
      stdoutForwarder.pushChunk(output)
    })

    this.serverProcess.stderr?.on('data', (data) => {
      const output = data.toString()
      stderrForwarder.pushChunk(output)
    })

    this.serverProcess.on('error', (error) => {
      logger.error('Server process error:', error)
      if (generation !== this.startupGeneration || process !== this.serverProcess) return
      this.isServerRunning = false
      this.ready = false
      this.settleStartupError(generation, error)
      if (!process.pid) this.serverProcess = null
    })

    this.serverProcess.on('exit', (code) => {
      stdoutForwarder.flush()
      stderrForwarder.flush()
      logger.info(`Server process exited with code ${code}`)
      if (generation !== this.startupGeneration || process !== this.serverProcess) return
      const closedBeforeHealth = !this.ready
      this.isServerRunning = false
      this.ready = false
      this.serverProcess = null
      if (closedBeforeHealth && !this.stopPromise) {
        void this.diagnoseExitedStartup(generation, httpStartupFailure ?? new Error(`Server process exited before health was available (code ${code ?? 'unknown'})${options?.startupDetail() ?? ''}`))
      } else if (!this.stopPromise && (options?.reportCleanExit || (code !== 0 && code !== null))) {
        this.emit('error', new Error(`Server process exited with code ${code}`))
      }
      if (this.stopPromise || !closedBeforeHealth) this.emit('stopped');
    })
  }

  private async diagnoseExitedStartup(generation: number, error: Error): Promise<void> {
    this.settleStartupError(generation, await this.findPortConflict() ?? error)
  }

  /** The conflict on the server's port, if something else holds it now. */
  protected async findPortConflict(): Promise<PortConflictError | undefined> {
    try { await assertBackendPortAvailable(this.serverPort) }
    catch (bindError) {
      if (isAddressInUse(bindError)) return new PortConflictError(await inspectPortOwner(this.serverPort))
    }
    return undefined
  }

  private settleStartupError(generation: number, error: Error): void {
    if (
      generation !== this.startupGeneration
      || this.settledStartupGeneration === generation
    ) {
      return
    }
    this.settledStartupGeneration = generation
    this.lastStartupError = error
    this.cancelPendingStartup()
    if (this.listenerCount('error') > 0) {
      this.emit('error', error)
    }
  }

  /** Observe the current child until health, a genuine failure, or explicit stop. */
  protected async waitForServerReady(
    generation: number,
    process: ChildProcess,
    signal: AbortSignal
  ): Promise<void> {
    signal.throwIfAborted()
    if (this.ready) return
    if (this.settledStartupGeneration === generation && this.lastStartupError) {
      throw this.lastStartupError
    }
    return new Promise<void>((resolve, reject) => {
      let warningTimer: NodeJS.Timeout
      let healthInterval: NodeJS.Timeout
      let settled = false
      const finish = (error?: Error) => {
        if (settled) return
        settled = true
        clearTimeout(warningTimer)
        clearInterval(healthInterval)
        this.removeListener('healthy', onReady)
        this.removeListener('error', onError)
        signal.removeEventListener('abort', onAbort)
        if (error) reject(error)
        else resolve()
      }
      const onReady = () => finish()
      const onError = (error: Error) => finish(error)
      const onAbort = () => finish(signal.reason)
      this.once('healthy', onReady)
      this.once('error', onError)
      signal.addEventListener('abort', onAbort, { once: true })

      const pollHealth = () => { void this.checkServerHealth(generation, process) }
      healthInterval = setInterval(pollHealth, this.healthPollIntervalMs)
      warningTimer = setTimeout(() => {
        if (settled || signal.aborted || generation !== this.startupGeneration || process !== this.serverProcess) return
        const message = 'Startup is taking longer than usual. Waiting for the backend; see logs for details.'
        logger.warn(message)
        this.emit('startup-delayed', message)
      }, this.startupWarningAfterMs)
      pollHealth()
    })
  }
}
