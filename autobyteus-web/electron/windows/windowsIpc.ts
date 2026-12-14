import { networkInterfaces } from 'node:os'
import type { IpcMainInvokeEvent } from 'electron'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { dialog, ipcMain, shell as desktopShell } from 'electron'
import type { FolderDialogResult, WindowsNodeInfo, WindowsSetupAction, WslRestartResult } from '../../shared/windows'
import { EMBEDDED_ENTRY_ID } from '../nodeRegistryTypes'
import type { WorkspaceShellWindowRegistry } from '../shell/workspace-shell-window-registry'
import { logger } from '../logger'
import type { WindowsSetup } from './windowsSetup'
import type { WindowsSharedFolders } from './windowsSharedFolders'

export type WindowsRegistry = Pick<WorkspaceShellWindowRegistry, 'getEntryIdForShell' | 'isOwnedMainFrame' | 'broadcast'>
type DialogFolders = Pick<WindowsSharedFolders, 'mapPickedFolder' | 'pathForOpen'>
const log = (message: string) => logger.warn(message)

function shell(registry: WindowsRegistry, event: IpcMainInvokeEvent) {
  if (!event.senderFrame || !registry.isOwnedMainFrame(event.sender.id, event.senderFrame)) throw new Error('Not an app window')
  return registry.getEntryIdForShell(event.sender.id)
}

export function registerComputerAddresses(registry: WindowsRegistry) {
  ipcMain.handle('this-computer:addresses', event => {
    shell(registry, event)
    if (process.platform !== 'win32') return { addresses: null }
    const addresses = Object.values(networkInterfaces()).flatMap(items =>
      (items ?? []).filter(item => !item.internal).map(item => item.address.toLowerCase()))
    return { addresses }
  })
}

export function registerFolderDialogs(registry: WindowsRegistry, folders?: DialogFolders) {
  // autobyteus-808 (Shared folders' Open): a folder opens in Finder / Files; anything but an existing folder is refused.
  ipcMain.handle('open-folder', async (event, folderPath: unknown) => {
    try {
      if (folders && typeof folderPath === 'string' && shell(registry, event) === EMBEDDED_ENTRY_ID) {
        folderPath = await folders.pathForOpen(folderPath)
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
      return await folderDialog(folders && shell(registry, event) === EMBEDDED_ENTRY_ID
        ? folders : undefined)
    } catch (error) {
      return { canceled: true, path: null, error: error instanceof Error ? error.message : String(error) }
    }
  })
}

async function folderDialog(folders?: DialogFolders): Promise<FolderDialogResult> {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] })
  if (result.canceled || !result.filePaths.length) return { canceled: true, path: null }
  const windowsPath = result.filePaths[0]
  if (!folders) return { canceled: false, path: windowsPath }
  const path = await folders.mapPickedFolder(windowsPath)
  return path ? { canceled: false, path } : { canceled: true, path: null, refused: 'NOT_SHARED', windowsPath }
}

export class WindowsIpc {
  private changing = false

  constructor(
    private readonly registry: WindowsRegistry,
    private readonly setup: WindowsSetup,
    private readonly folders: WindowsSharedFolders,
  ) {}

  busy() { return this.changing }

  private async change(code: string, operation: () => Promise<object | void>) {
    if (this.changing) return { ok: false, code, detail: 'A folder change is in progress.' }
    this.changing = true
    try { return { ok: true, ...await operation() } }
    catch (error) { return { ok: false, code, detail: String(error) } }
    finally { this.changing = false }
  }

  install(actions: { info(): Promise<WindowsNodeInfo>; restartWsl(): Promise<WslRestartResult>; retryStart(): Promise<void> }) {
    const handle = (name: string, listener: (arg: any) => unknown, embeddedOnly = true) => {
      ipcMain.handle(name, (event, arg) => {
        if (shell(this.registry, event) !== EMBEDDED_ENTRY_ID && embeddedOnly) throw new Error('Not the embedded window')
        return listener(arg)
      })
    }
    handle('windows-setup:get-state', () => this.setup.snapshot())
    handle('windows-setup:choose-drive', ({ drive }) => this.setup.chooseDrive(drive))
    handle('windows-setup:act', async ({ action }: { action: WindowsSetupAction }) => {
      if (action === 'tryAgain' && this.setup.snapshot().failure?.code === 'START_FAILED') {
        void actions.retryStart().catch(error => log(String(error)))
        return this.setup.snapshot()
      }
      return this.setup.act(action)
    })
    handle('your-autobyteus:get-info', () => actions.info(), false)
    handle('your-autobyteus:restart-wsl', () => actions.restartWsl(), false)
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
