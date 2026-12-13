import { networkInterfaces } from 'node:os'
import type { IpcMainInvokeEvent } from 'electron'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { app, dialog, ipcMain, shell as desktopShell } from 'electron'
import type { FolderDialogResult, WindowsSetupAction, WindowsSetupState } from '../../shared/windows'
import type { WindowsServerManager } from '../server/windowsServerManager'
import type { ServerStatusManager } from '../server/serverStatusManager'
import { EMBEDDED_ENTRY_ID } from '../nodeRegistryTypes'
import type { WorkspaceShellWindowRegistry } from '../shell/workspace-shell-window-registry'
import { logger } from '../logger'
import { WindowsSetup } from './windowsSetup'
import { WindowsSharedFolders } from './windowsSharedFolders'
import { WslArchive } from './wslArchive'
import type { ElectronLaunchProfile } from '../launch-profile/electronLaunchProfile'
import { windowsDistribution } from './windowsDistribution'
import { WslHost } from './wslHost'

type Registry = Pick<WorkspaceShellWindowRegistry, 'getEntryIdForShell' | 'isOwnedMainFrame' | 'broadcast'>
const log = (message: string) => logger.warn(message)

function shell(registry: Registry, event: IpcMainInvokeEvent) {
  if (!event.senderFrame || !registry.isOwnedMainFrame(event.sender.id, event.senderFrame)) throw new Error('Not an app window')
  return registry.getEntryIdForShell(event.sender.id)
}

export function registerComputerAddresses(registry: Registry) {
  ipcMain.handle('this-computer:addresses', event => {
    shell(registry, event)
    if (process.platform !== 'win32') return { addresses: null }
    const addresses = Object.values(networkInterfaces()).flatMap(items =>
      (items ?? []).filter(item => !item.internal).map(item => item.address.toLowerCase()))
    return { addresses }
  })
}

export function registerFolderDialogs(registry: Registry, windows?: WindowsIpc) {
  // autobyteus-808 (Shared folders' Open): a folder opens in Finder / Files; anything but an existing folder is refused.
  ipcMain.handle('open-folder', async (event, folderPath: unknown) => {
    try {
      if (windows && typeof folderPath === 'string' && shell(registry, event) === EMBEDDED_ENTRY_ID) {
        folderPath = await windows.folders.pathForOpen(folderPath)
      }
      if (typeof folderPath !== 'string' || !path.isAbsolute(folderPath) || !(await fs.stat(folderPath)).isDirectory()) {
        return { success: false, error: 'Not a folder' }
      }
      const failure = await desktopShell.openPath(folderPath)
      return failure ? { success: false, error: failure } : { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) }
    }
  })
  ipcMain.handle('show-folder-dialog', async event => {
    try {
      return await folderDialog(windows && shell(registry, event) === EMBEDDED_ENTRY_ID
        ? windows : undefined)
    } catch (error) {
      return { canceled: true, path: null, error: error instanceof Error ? error.message : String(error) }
    }
  })
}

async function folderDialog(windows?: WindowsIpc): Promise<FolderDialogResult> {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] })
  if (result.canceled || !result.filePaths.length) return { canceled: true, path: null }
  const windowsPath = result.filePaths[0]
  if (!windows) return { canceled: false, path: windowsPath }
  const path = await windows.folders.mapPickedFolder(windowsPath)
  return path ? { canceled: false, path } : { canceled: true, path: null, refused: 'NOT_SHARED', windowsPath }
}

export class WindowsIpc {
  readonly host: WslHost
  readonly folders: WindowsSharedFolders
  private readonly setup: WindowsSetup
  private changing = false

  constructor(private readonly windows: Registry, profile: ElectronLaunchProfile) {
    const target = windowsDistribution(profile)
    this.host = new WslHost(target)
    this.folders = new WindowsSharedFolders(app.getPath('userData'), {
      profile: app.getPath('home'), testRoot: target.root, roaming: app.getPath('appData'), local: process.env.LOCALAPPDATA!,
    }, this.host, log)
    this.setup = new WindowsSetup(this.host, new WslArchive(app.getVersion()),
      (state: WindowsSetupState) => windows.broadcast('windows-setup:state', state), log)
  }

  busy() { return this.changing }

  async start(status: ServerStatusManager, retry = false) {
    if (retry) this.setup.retryStart()
    else await this.setup.ensureSetUp()
    try {
      await status.initializeServer()
      this.setup.started()
    } catch (error) {
      this.setup.startFailed(error)
      throw error
    }
  }

  private async change(code: string, operation: () => Promise<object | void>) {
    if (this.changing) return { ok: false, code, detail: 'A folder change is in progress.' }
    this.changing = true
    try { return { ok: true, ...await operation() } }
    catch (error) { return { ok: false, code, detail: String(error) } }
    finally { this.changing = false }
  }

  install(manager: WindowsServerManager, status: ServerStatusManager) {
    const handle = (name: string, listener: (arg: any) => unknown, embeddedOnly = true) => {
      ipcMain.handle(name, (event, arg) => {
        if (shell(this.windows, event) !== EMBEDDED_ENTRY_ID && embeddedOnly) throw new Error('Not the embedded window')
        return listener(arg)
      })
    }
    handle('windows-setup:get-state', () => this.setup.snapshot())
    handle('windows-setup:choose-drive', ({ drive }) => this.setup.chooseDrive(drive))
    handle('windows-setup:act', async ({ action }: { action: WindowsSetupAction }) => {
      if (action === 'tryAgain' && this.setup.snapshot().failure?.code === 'START_FAILED') {
        await manager.stopServer()
        void this.start(status, true).catch(error => log(String(error)))
        return this.setup.snapshot()
      }
      return this.setup.act(action)
    })
    handle('your-autobyteus:get-info', () => manager.info(), false)
    handle('your-autobyteus:restart-wsl', () => manager.restartWsl(), false)
    handle('windows-shared-folders:pick', async () => {
      const result = await folderDialog()
      return this.folders.pick(result.path)
    })
    handle('windows-shared-folders:list', async () => {
      try { return { ok: true, folders: await this.folders.visibleFolders() } }
      catch (error) { return { ok: false, code: 'RECORD_UNREADABLE', detail: String(error) } }
    })
    handle('windows-shared-folders:mount', folder => this.change('MOUNT_FAILED', () => this.folders.mount(folder)))
    handle('windows-shared-folders:unmount', ({ windowsPath }) => this.change('UNMOUNT_FAILED', () => this.folders.unmount(windowsPath)))
    handle('windows-shared-folders:record', change => this.change('RECORD_FAILED', () => this.folders.record(change)))
  }
}
