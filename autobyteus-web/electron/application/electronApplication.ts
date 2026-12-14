import { composeManagedUpdates } from './composeManagedUpdates'
import type { ManagedUpdateSession } from './managedUpdateSession'
import { ApplicationShutdown } from './applicationShutdown'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import * as fsSync from 'fs'
import * as fs from 'fs/promises'
import isDev from 'electron-is-dev'
import * as path from 'path'
import { pathToFileURL } from 'url'
import {
  formatEmbeddedServerClientBaseUrl,
} from '../../shared/embeddedServerClientEndpoint'
import type { ElectronLaunchProfile } from '../launch-profile/electronLaunchProfile'
import type {
  NodeCredentialRevocation,
  NodeRegistryChange,
  NodeRegistryChangeResult,
  NodeRegistrySnapshot,
  WindowNodeContext,
} from '../nodeRegistryTypes'
import { EMBEDDED_ENTRY_ID, isNodeId } from '../nodeRegistryTypes'
import { logger } from '../logger'
import { attachRendererConsoleDiagnostics, attachRendererLoadFailureDiagnostics } from '../rendererConsoleDiagnostics'
import {
  ensureEmbeddedNode,
  getEntryById,
  loadNodeRegistrySnapshot,
  nowIsoString,
  identifyNodeEntry,
  sanitizeBaseUrl,
  saveNodeRegistrySnapshot,
  setNodeAutoUpdate,
} from '../nodeRegistryStore'
import { startWindowsNode } from './startWindowsNode'
import { composeWindowsServices } from './composeWindowsServices'
import { registerComputerAddresses, registerFolderDialogs } from '../windows/windowsIpc'
import type { NativeServerManager } from '../server/nativeServerManager'
import type { WindowsServerManager } from '../server/windowsServerManager'
import { ServerManagerFactory } from '../server/serverManagerFactory'
import type { BaseServerManager } from '../server/baseServerManager'
import { ServerStatusManager } from '../server/serverStatusManager'
import { AppUpdater } from '../updater/appUpdater'
import type { AppUpdateController } from '../updater/appUpdateController'
import { DisabledAppUpdater } from '../updater/disabledAppUpdater'
import { BrowserRuntime, startBrowserRuntime } from '../browser/browser-runtime'
import { registerBrowserShellIpcHandlers } from '../browser/register-browser-shell-ipc-handlers'
import { BrowserBridgeAuthRegistry } from '../browser/browser-bridge-auth-registry'
import { WorkspaceShellWindow } from '../shell/workspace-shell-window'
import { WorkspaceShellWindowRegistry } from '../shell/workspace-shell-window-registry'
import { validateReadableRegularFile } from '../localFileValidation'
import { installLocalFileProtocol } from '../local-file-protocol/local-file-protocol'
import { runElectronFileMigrations } from '../../client-data-migrations/electron-file-runner'
import { NodeAutoUpdater } from '../nodeAutoUpdate/nodeAutoUpdater'
import { NodeAutoUpdateRecord } from '../nodeAutoUpdate/nodeAutoUpdateRecord'
import { createNodeUpdateClient } from '../nodeAutoUpdate/nodeUpdateClient'
import { registerNodeAutoUpdateIpc } from '../nodeAutoUpdate/nodeAutoUpdateIpc'
import { registerExternalLinkIpc } from '../links/externalLinkIpc'
import { startDesktopNodeAccess } from '../nodeAccess/desktopNodeAccess'
import type { NodeConnectService } from '../nodeAccess/nodeConnectService'
import { startDesktopPrivateNetwork } from '../privateNetwork/desktopPrivateNetwork'
import type { NodeRequestFetch } from '../privateNetwork/nodeRequestFetch'
import type { PrivateNetworkProxy } from '../privateNetwork/privateNetworkProxy'
import { NODE_AUTO_UPDATE_CHANGED_CHANNEL, type NodeAutoUpdateEntries } from '../../shared/nodeAutoUpdateTypes'

type ElectronApplicationOptions = {
  profile: ElectronLaunchProfile
}


export class ElectronApplication {
  private readonly profile: ElectronLaunchProfile
  private readonly serverManager: BaseServerManager
  private readonly serverStatusManager: ServerStatusManager
  private readonly appUpdateController: AppUpdateController
  private readonly managedUpdates: ManagedUpdateSession | null
  private readonly shellWindowRegistry = new WorkspaceShellWindowRegistry()
  private readonly windows?: ReturnType<typeof composeWindowsServices>
  private browserRuntime: BrowserRuntime | null = null
  private readonly shutdown = new ApplicationShutdown(() => this.stopResources(), () => logger.close(), process.platform === 'win32' ? 210000 : 30000,
    error => logger.error('Application shutdown incomplete', error))
  private nodeRegistrySnapshot: NodeRegistrySnapshot = { version: 0, nodes: [] }
  private nodeAutoUpdater: NodeAutoUpdater | null = null
  private nodeAccess: NodeConnectService | null = null
  private privateNetworkProxy: PrivateNetworkProxy | null = null

  constructor({ profile }: ElectronApplicationOptions) {
    this.profile = profile
    if (process.platform === 'win32') this.windows = composeWindowsServices(this.shellWindowRegistry, profile)
    this.serverManager = ServerManagerFactory.createServerManager({
      clientEndpoint: profile.clientEndpoint,
      listenerPolicy: 'preserve-backend-default',
      baseDataRoot: profile.baseDataRoot,
      environmentPolicy: profile.name === 'e2e' ? 'isolated-baseline' : 'inherit-caller',
      developmentRendererOrigin: isDev ? new URL(this.getStartUrl()).origin : null,
      releaseVersion: app.getVersion(),
    }, this.windows?.services)
    this.serverStatusManager = new ServerStatusManager(this.serverManager)
    this.managedUpdates = composeManagedUpdates({ shutdown: this.shutdown, serverGone: () => this.serverManager.isServerProcessGone(),
      notifyQuit: () => this.shellWindowRegistry.broadcast('app-quitting', undefined), report: error => logger.error('Managed update failed', error) })
    const installHooks = {
      managedSession: this.managedUpdates ?? undefined,
      showRestartUnavailable: (message: string) => dialog.showErrorBox('AutoByteus update', message),
      prepareForInstall: () => this.prepareForInstall(),
      recoverAfterFailedInstall: () => this.recoverAfterFailedInstall(),
    }
    this.appUpdateController = profile.updaterEnabled
      ? new AppUpdater(installHooks)
      : profile.testUpdateFeedUrl
        ? new AppUpdater({ ...installHooks, testFeedUrl: profile.testUpdateFeedUrl })
        : new DisabledAppUpdater()
  }

  private get activeEmbeddedBaseUrl(): string {
    return formatEmbeddedServerClientBaseUrl(this.profile.clientEndpoint)
  }

  private getWindowIcon(): string {
    const iconFile = '512x512.png'
    const prodPath = path.join(process.resourcesPath, 'icons', iconFile)
    const devPath = path.join(__dirname, '..', '..', '..', 'build', 'icons', iconFile)
    const resolvedPath = app.isPackaged ? prodPath : devPath
    if (!fsSync.existsSync(resolvedPath)) {
      logger.warn(`Window icon not found at ${resolvedPath}. Falling back to Electron default.`)
    }
    return resolvedPath
  }

  private getStartUrl(): string {
    if (isDev) {
      return process.env.VITE_DEV_SERVER_URL || 'http://localhost:3000'
    }
    const rendererIndexCandidates = [
      path.join(__dirname, '../../../renderer/index.html'),
      path.join(__dirname, '../../renderer/index.html'),
    ]
    for (const candidate of rendererIndexCandidates) {
      if (fsSync.existsSync(candidate)) {
        return pathToFileURL(candidate).toString()
      }
    }
    logger.error('Renderer index.html not found for packaged app', {
      dirname: __dirname,
      candidates: rendererIndexCandidates,
    })
    return pathToFileURL(rendererIndexCandidates[0]).toString()
  }

  private broadcastNodeRegistrySnapshot(): void {
    this.shellWindowRegistry.broadcast('node-registry-updated', this.nodeRegistrySnapshot)
  }

  /** Commits a new list; answers the entries it removed, whose credentials the caller then revokes. */
  private commitNodeRegistrySnapshot(snapshot: NodeRegistrySnapshot): NodeRegistrySnapshot['nodes'] {
    const removed = this.nodeRegistrySnapshot.nodes.filter((node) => !snapshot.nodes.some((next) => next.id === node.id))
    this.nodeRegistrySnapshot = snapshot
    this.nodeAccess?.refresh()
    saveNodeRegistrySnapshot(app.getPath('userData'), snapshot)
    this.broadcastNodeRegistrySnapshot()
    this.nodeAutoUpdater?.nodesChanged()
    return removed
  }

  /**
   * A removed node's credential is revoked on the node and forgotten here (autobyteus-437 REQ-011). The window that
   * removed it waits for the outcome and shows it as a step (autobyteus-685 E3-1); the list change is already made.
   */
  private async revokeRemoved(removed: NodeRegistrySnapshot['nodes']): Promise<NodeCredentialRevocation | undefined> {
    let revocation: NodeCredentialRevocation | undefined
    for (const node of removed) {
      const outcome = this.nodeAccess ? await this.nodeAccess.nodeRemoved(node.id, node.baseUrl) : { outcome: 'noCredential' as const }
      if (!revocation || revocation.outcome === 'revoked' || revocation.outcome === 'noCredential') revocation = outcome
    }
    return revocation
  }

  private getWindowContextByWebContentsId(webContentsId: number): WindowNodeContext {
    return {
      windowId: webContentsId,
      nodeSharesThisComputer: !this.windows,
      entryId: this.shellWindowRegistry.getEntryIdForShell(webContentsId) || EMBEDDED_ENTRY_ID,
    }
  }

  private createNodeBoundWindow(entryId: string): WorkspaceShellWindow {
    const startUrl = this.getStartUrl()
    const window = new WorkspaceShellWindow({
      entryId,
      startUrl,
      preloadPath: path.join(__dirname, '..', 'preload.js'),
      iconPath: this.getWindowIcon(),
    })
    this.shellWindowRegistry.register(window)
    this.browserRuntime?.registerShell(window)
    logger.info(`Creating node-bound window for entryId=${entryId}; url=${startUrl}`)
    attachRendererConsoleDiagnostics(window.browserWindow.webContents, { logger, entryId })
    window.browserWindow.webContents.on('did-finish-load', () => {
      window.send('server-status', this.serverStatusManager.getStatus())
      window.send('node-registry-updated', this.nodeRegistrySnapshot)
    })
    attachRendererLoadFailureDiagnostics(window.browserWindow.webContents, { logger, entryId, startUrl })
    window.browserWindow.on('closed', () => {
      this.browserRuntime?.unregisterShell(window.shellId)
      this.shellWindowRegistry.unregister(window.shellId)
    })
    return window
  }

  private openNodeWindow(entryId: string): { windowId: number; created: boolean } {
    const existingWindow = this.shellWindowRegistry.getByEntryId(entryId)
    if (existingWindow && !existingWindow.isDestroyed()) {
      const focused = this.shellWindowRegistry.focusShell(existingWindow.shellId)
      if (focused) {
        return { windowId: existingWindow.shellId, created: false }
      }
    }
    const createdWindow = this.createNodeBoundWindow(entryId)
    return { windowId: createdWindow.shellId, created: true }
  }

  private ensureNodeExists(entryId: string): void {
    if (!getEntryById(this.nodeRegistrySnapshot, entryId)) {
      throw new Error(`Node does not exist: ${entryId}`)
    }
  }

  private applyNodeRegistryChange(change: NodeRegistryChange): NodeRegistrySnapshot {
    const now = nowIsoString()
    let existingNodes = [...this.nodeRegistrySnapshot.nodes]
    if (change.type === 'add') {
      const candidate = change.node
      if (!candidate.id.trim() || !candidate.name.trim() || !candidate.baseUrl.trim()) {
        throw new Error('Node id, name, and baseUrl are required')
      }
      if (candidate.nodeType !== 'remote') {
        throw new Error('Only remote nodes can be added manually')
      }
      if (existingNodes.some((node) => node.id === candidate.id)) {
        throw new Error(`Node id already exists: ${candidate.id}`)
      }
      if (candidate.nodeId !== undefined && !isNodeId(candidate.nodeId)) {
        throw new Error(`Invalid node ID: ${candidate.nodeId}`)
      }
      const normalizedBaseUrl = sanitizeBaseUrl(candidate.baseUrl)
      if (existingNodes.some(
        (node) => sanitizeBaseUrl(node.baseUrl).toLowerCase() === normalizedBaseUrl.toLowerCase(),
      )) {
        throw new Error(`Node baseUrl already exists: ${candidate.baseUrl}`)
      }
      existingNodes.push({
        ...candidate,
        baseUrl: normalizedBaseUrl,
        createdAt: candidate.createdAt || now,
        updatedAt: now,
      })
    } else if (change.type === 'remove') {
      if (change.entryId === EMBEDDED_ENTRY_ID) {
        throw new Error('Embedded node cannot be removed')
      }
      const removeIndex = existingNodes.findIndex((node) => node.id === change.entryId)
      if (removeIndex === -1) {
        throw new Error(`Node does not exist: ${change.entryId}`)
      }
      this.shellWindowRegistry.closeNodeWindow(change.entryId)
      existingNodes.splice(removeIndex, 1)
    } else if (change.type === 'rename') {
      const target = existingNodes.find((node) => node.id === change.entryId)
      if (!target || !change.name.trim()) {
        throw new Error(target ? 'Node name is required' : `Node does not exist: ${change.entryId}`)
      }
      target.name = change.name.trim()
      target.updatedAt = now
    } else if (change.type === 'identify') {
      const identified = identifyNodeEntry(existingNodes, change, now)
      if (identified === existingNodes) return this.nodeRegistrySnapshot
      existingNodes = identified
    } else if (change.type === 'set-auto-update') {
      const changed = setNodeAutoUpdate(existingNodes, change, now)
      if (changed === existingNodes) return this.nodeRegistrySnapshot
      existingNodes = changed
    } else {
      const neverChange: never = change
      throw new Error(`Unsupported registry change: ${JSON.stringify(neverChange)}`)
    }
    return {
      version: this.nodeRegistrySnapshot.version + 1,
      nodes: ensureEmbeddedNode(
        { version: this.nodeRegistrySnapshot.version, nodes: existingNodes },
        this.activeEmbeddedBaseUrl,
      ).nodes,
    }
  }

  private installIpcHandlers(): void {
    ipcMain.on('ping', (event) => event.reply('pong', 'Pong from main process!'))
    ipcMain.on('start-shutdown', () => {
      app.quit()
    })
    ipcMain.handle('open-node-window', async (_event, entryId: string) => {
      this.ensureNodeExists(entryId)
      return this.openNodeWindow(entryId)
    })
    ipcMain.handle('focus-node-window', async (_event, entryId: string) => {
      this.ensureNodeExists(entryId)
      const existing = this.shellWindowRegistry.getByEntryId(entryId)
      return existing
        ? { focused: this.shellWindowRegistry.focusShell(existing.shellId) }
        : { focused: false, reason: 'not-found' }
    })
    ipcMain.handle('list-node-windows', async () => this.shellWindowRegistry.list())
    ipcMain.handle('get-window-context', async (event) =>
      this.getWindowContextByWebContentsId(event.sender.id))
    ipcMain.handle('upsert-node-registry', async (_event, change: NodeRegistryChange): Promise<NodeRegistryChangeResult> => {
      const next = this.applyNodeRegistryChange(change)
      // An `identify` with the ID already stored changes nothing, so nothing is written.
      if (next === this.nodeRegistrySnapshot) return { snapshot: this.nodeRegistrySnapshot }
      const removed = this.commitNodeRegistrySnapshot(next)
      const snapshot = this.nodeRegistrySnapshot
      const revocation = await this.revokeRemoved(removed)
      return revocation ? { snapshot, revocation } : { snapshot }
    })
    ipcMain.handle('get-node-registry-snapshot', async () => this.nodeRegistrySnapshot)
    registerBrowserShellIpcHandlers(ipcMain, () => this.browserRuntime)
    ipcMain.handle('get-server-status', () => this.serverStatusManager.getStatus())
    registerComputerAddresses(this.shellWindowRegistry)
    const windows = this.windows
    const manager = windows && this.serverManager as WindowsServerManager
    if (windows && manager) windows.ipc.install({
      info: () => manager.info(),
      restartWsl: () => manager.restartWsl(),
      retryStart: () => startWindowsNode(windows.setup, this.serverStatusManager, manager),
    })
    ipcMain.handle('restart-server', async () => {
      if (manager && !manager.canRestart()) return this.serverStatusManager.getStatus()
      return this.serverStatusManager.restartServer()
    })
    ipcMain.handle('check-server-health', async () => this.serverStatusManager.checkServerHealth())
    ipcMain.handle('get-log-file-path', () => logger.getLogPath())
    ipcMain.handle('get-platform', () => process.platform)
    ipcMain.handle('get-app-locale', () => app.getLocale())
    ipcMain.handle('reset-server-data', async () => {
      if (this.windows) return { success: false, error: 'NOT_ON_WINDOWS' }
      try {
        await this.serverManager.stopServer()
        await (this.serverManager as NativeServerManager).resetAppDataDir()
        return { success: true }
      } catch (error) {
        logger.error('Failed to reset server data:', error)
        return { success: false, error: error instanceof Error ? error.message : String(error) }
      }
    })
    ipcMain.handle('open-log-file', async (_event, filePath: string) => {
      try {
        if (!fsSync.existsSync(filePath)) return { success: false, error: 'Log file does not exist' }
        await shell.openPath(filePath)
        return { success: true }
      } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : String(error) }
      }
    })
    registerExternalLinkIpc(ipcMain, (url) => shell.openExternal(url), (line) => logger.info(line))
    ipcMain.handle('read-log-file', async (_event, filePath: string) => {
      try {
        if (!fsSync.existsSync(filePath)) return { success: false, error: 'Log file does not exist' }
        const content = await fs.readFile(filePath, 'utf8')
        const lines = content.split('\n')
        return {
          success: true,
          content: lines.slice(Math.max(0, lines.length - 500)).join('\n'),
          filePath,
        }
      } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : String(error) }
      }
    })
    ipcMain.handle('read-local-text-file', async (_event, filePath: string) => {
      try {
        const validation = await validateReadableRegularFile(filePath)
        if (!validation.ok) return { success: false, errorCode: validation.code }
        return { success: true, content: await fs.readFile(validation.filePath, 'utf-8') }
      } catch {
        return { success: false, errorCode: 'unavailable' }
      }
    })
    registerFolderDialogs(this.shellWindowRegistry, this.windows?.services.folders)
  }

  private installLifecycleHandlers(): void {
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') app.quit()
    })
    app.on('will-quit', event => {
      if (this.managedUpdates) { this.managedUpdates.willQuit(event); return }
      this.shutdown.quit(event,
        () => this.shellWindowRegistry.broadcast('app-quitting', undefined),
        () => app.quit(), () => app.exit(1))
    })
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) this.openNodeWindow(EMBEDDED_ENTRY_ID)
    })
  }

  async start(): Promise<void> {
    // autobyteus-290 SM-6: the stored node list's names follow the code before anything reads it.
    runElectronFileMigrations(app.getPath('userData'), this.profile.baseDataRoot, logger)
    this.nodeRegistrySnapshot = loadNodeRegistrySnapshot(
      app.getPath('userData'),
      this.activeEmbeddedBaseUrl,
    )
    saveNodeRegistrySnapshot(app.getPath('userData'), this.nodeRegistrySnapshot)
    await app.whenReady()
    this.appUpdateController.initialize()
    const authRegistry = new BrowserBridgeAuthRegistry()
    this.browserRuntime = await startBrowserRuntime({
      iconPath: this.getWindowIcon(),
      artifactsDir: this.profile.name === 'e2e'
        ? this.profile.paths.browserArtifacts
        : path.join(this.profile.baseDataRoot, 'browser-artifacts'),
      setRuntimeEnvOverrides: (overrides) => this.serverManager.setRuntimeEnvOverrides(overrides),
      authRegistry,
      onStartError: (error) => logger.error(
        'Failed to start browser subsystem. Browser tools will remain unavailable.',
        error,
      ),
    })
    // autobyteus-661 DS-7: the route to private addresses first; the main process's node requests take it too (CR-T6-002).
    const nodeRequestFetch = this.startPrivateNetwork()
    // Before any window loads: the app windows' requests to nodes carry their credentials (autobyteus-437).
    this.nodeAccess = startDesktopNodeAccess({
      userDataPath: app.getPath('userData'),
      nodes: () => this.nodeRegistrySnapshot.nodes,
      embedded: () => ({ baseUrl: this.activeEmbeddedBaseUrl, credential: this.serverManager.getLaunchOwnerCredential() }),
      onLaunchCredentialChanged: (listener) => { this.serverManager.on('launch-credential-changed', listener) },
      broadcast: (channel, states) => this.shellWindowRegistry.broadcast(channel, states),
      fetch: nodeRequestFetch,
    })
    this.installIpcHandlers()
    this.startNodeAutoUpdates(nodeRequestFetch)
    this.serverStatusManager.on('status-change', (status) => {
      this.shellWindowRegistry.broadcast('server-status', status)
    })
    this.installLifecycleHandlers()
    installLocalFileProtocol({
      isOwnedMainFrame: this.shellWindowRegistry.isOwnedMainFrame.bind(this.shellWindowRegistry),
    })

    if (this.profile.name === 'e2e' && !this.windows) {
      await this.serverStatusManager.initializeServer()
      this.openNodeWindow(EMBEDDED_ENTRY_ID)
      // Only with an explicit test update feed; the disabled updater schedules nothing.
      this.appUpdateController.startAutoCheck()
      return
    }

    this.openNodeWindow(EMBEDDED_ENTRY_ID)
    this.appUpdateController.startAutoCheck()
    const startup = this.windows ? startWindowsNode(this.windows.setup, this.serverStatusManager) : this.serverStatusManager.initializeServer()
    void startup.catch((error) => {
      logger.error('Server initialization failed in background:', error)
    })
  }

  stop(): Promise<void> { return this.shutdown.stop() }
  /**
   * "Install update and restart": an incomplete stop (already reported by the shutdown) still installs
   * when the server process is confirmed gone; otherwise the error stands and nothing is installed.
   */
  private async prepareForInstall(): Promise<void> {
    try { await this.shutdown.stop() }
    catch (error) {
      if (!this.serverManager.isServerProcessGone()) throw error
      this.shutdown.acceptIncompleteStopForInstall()
    }
  }
  /**
   * After a failed automatic install (autobyteus-356): the old version starts again with its server, but only when the
   * server is gone; an unconfirmed exit never relaunches, so no second server starts on the same data (284).
   */
  private recoverAfterFailedInstall(): void {
    if (!this.serverManager.isServerProcessGone()) {
      logger.error('The automatic update did not install and the server exit is not confirmed; the app stays open.')
      return
    }
    logger.warn('The automatic update did not install; relaunching this version.')
    app.relaunch()
    app.exit(0)
  }
  /** Automatic node updates run in the main process, with or without a window (autobyteus-356, DS-003). */
  private startNodeAutoUpdates(fetch: NodeRequestFetch): void {
    const record = new NodeAutoUpdateRecord(app.getPath('userData'))
    const broadcast = (entries: NodeAutoUpdateEntries) => this.shellWindowRegistry.broadcast(NODE_AUTO_UPDATE_CHANGED_CHANNEL, entries)
    const updater = new NodeAutoUpdater({ getNodes: () => this.nodeRegistrySnapshot.nodes, appVersion: app.getVersion(), isPackaged: app.isPackaged, record,
      client: createNodeUpdateClient({ fetch, credentialFor: (baseUrl) => this.nodeAccess?.credentialFor(baseUrl) ?? null,
        onCredentialRefused: (baseUrl) => void this.nodeAccess?.checkCredentialAt(baseUrl) }), onChange: broadcast })
    this.nodeAutoUpdater = updater
    registerNodeAutoUpdateIpc(ipcMain, record, broadcast, (entryId) => void updater.recheckFailure(entryId))
    updater.nodesChanged()
    updater.start()
  }
  /** autobyteus-661 DS-7: the windows and the main process reach private addresses through the embedded node's relay while it is joined. */
  private startPrivateNetwork(): NodeRequestFetch {
    const { proxy, nodeRequestFetch } = startDesktopPrivateNetwork({
      log: (message) => logger.info(message),
      embedded: () => ({
        baseUrl: this.activeEmbeddedBaseUrl,
        credential: this.serverManager.getLaunchOwnerCredential(),
        fetch: this.windows ? (this.serverManager as WindowsServerManager).fetchEmbedded : undefined,
      }),
      onNodeRestarted: (listener) => { this.serverManager.on('launch-credential-changed', listener) },
    })
    this.privateNetworkProxy = proxy
    return nodeRequestFetch
  }

  private async stopResources(): Promise<void> {
    this.nodeAutoUpdater?.stop()
    try { await this.privateNetworkProxy?.stop() } catch (error) { logger.error('Private network proxy shutdown incomplete', error) }
    const errors: unknown[] = []
    try { await this.serverManager.stopServer() } catch (error) { errors.push(error); logger.error('Backend shutdown incomplete', error) }
    try { await this.browserRuntime?.stop() } catch (error) { errors.push(error); logger.error('Browser shutdown incomplete', error) }
    if (errors.length) throw new AggregateError(errors, 'Application shutdown incomplete')
  }
}
