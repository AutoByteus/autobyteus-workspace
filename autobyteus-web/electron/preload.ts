// electron/preload.ts

import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type { NodeRegistryChange } from './nodeRegistryTypes'
import type {
  BrowserHostBounds,
  BrowserShellHistoryNavigationRequest,
  BrowserShellNavigateTabRequest,
  BrowserShellOpenTabRequest,
  BrowserShellReloadTabRequest,
  BrowserShellSetDeviceEmulationRequest,
  BrowserShellSnapshot,
} from '../types/browserShell'
import type { ServerStatusSnapshot } from '../types/serverStatus'

import type { WindowsDesktop } from '../shared/windows'

type Cleanup = () => void

function registerIpcListener<T>(
  channel: string,
  callback: (payload: T) => void,
): Cleanup {
  const listener = (_event: unknown, payload: T) => callback(payload)
  ipcRenderer.on(channel, listener as any)
  return () => ipcRenderer.removeListener(channel, listener as any)
}

const windowsDesktop: WindowsDesktop = {
  getWindowsSetupState: () => ipcRenderer.invoke('windows-setup:get-state'),
  onWindowsSetupState: listener => registerIpcListener('windows-setup:state', listener),
  chooseWindowsDrive: drive => ipcRenderer.invoke('windows-setup:choose-drive', { drive }),
  actWindowsSetup: action => ipcRenderer.invoke('windows-setup:act', { action }),
  getYourAutoByteusInfo: () => ipcRenderer.invoke('your-autobyteus:get-info'),
  restartWsl: () => ipcRenderer.invoke('your-autobyteus:restart-wsl'),
  getThisComputerAddresses: () => ipcRenderer.invoke('this-computer:addresses'),
  pickWindowsFolder: () => ipcRenderer.invoke('windows-shared-folders:pick', { purpose: 'add' }),
  listWindowsFolders: () => ipcRenderer.invoke('windows-shared-folders:list'),
  mountWindowsFolder: folder => ipcRenderer.invoke('windows-shared-folders:mount', folder),
  unmountWindowsFolder: windowsPath => ipcRenderer.invoke('windows-shared-folders:unmount', { windowsPath }),
  recordWindowsFolder: change => ipcRenderer.invoke('windows-shared-folders:record', change),
}

contextBridge.exposeInMainWorld('electronAPI', {
  ...windowsDesktop,
  sendPing: (message: string) => ipcRenderer.send('ping', message),
  onPong: (callback: (response: string) => void) =>
    ipcRenderer.on('pong', (event, response) => callback(response)),

  // Server-related methods
  getServerStatus: () => ipcRenderer.invoke('get-server-status'),
  restartServer: () => ipcRenderer.invoke('restart-server'),
  onServerStatus: (callback: (status: ServerStatusSnapshot) => void) => {
    return registerIpcListener('server-status', callback)
  },

  openNodeWindow: (entryId: string) => ipcRenderer.invoke('open-node-window', entryId),
  focusNodeWindow: (entryId: string) => ipcRenderer.invoke('focus-node-window', entryId),
  listNodeWindows: () => ipcRenderer.invoke('list-node-windows'),
  getWindowContext: () => ipcRenderer.invoke('get-window-context'),
  upsertNodeRegistry: (change: NodeRegistryChange) => ipcRenderer.invoke('upsert-node-registry', change),
  getNodeRegistrySnapshot: () => ipcRenderer.invoke('get-node-registry-snapshot'),
  onNodeRegistryUpdated: (callback: (snapshot: any) => void) => {
    return registerIpcListener('node-registry-updated', callback)
  },

  getBrowserShellSnapshot: () =>
    ipcRenderer.invoke('browser-shell:get-snapshot') as Promise<BrowserShellSnapshot>,
  openBrowserTab: (request: BrowserShellOpenTabRequest) =>
    ipcRenderer.invoke('browser-shell:open-tab', request) as Promise<BrowserShellSnapshot>,
  navigateBrowserTab: (request: BrowserShellNavigateTabRequest) =>
    ipcRenderer.invoke('browser-shell:navigate-tab', request) as Promise<BrowserShellSnapshot>,
  navigateBrowserHistory: (request: BrowserShellHistoryNavigationRequest) =>
    ipcRenderer.invoke('browser-shell:navigate-history', request) as Promise<BrowserShellSnapshot>,
  reloadBrowserTab: (request: BrowserShellReloadTabRequest) =>
    ipcRenderer.invoke('browser-shell:reload-tab', request) as Promise<BrowserShellSnapshot>,
  focusBrowserTab: (browserSessionId: string) =>
    ipcRenderer.invoke('browser-shell:focus-session', browserSessionId) as Promise<BrowserShellSnapshot>,
  setActiveBrowserTab: (browserSessionId: string) =>
    ipcRenderer.invoke('browser-shell:set-active-session', browserSessionId) as Promise<BrowserShellSnapshot>,
  updateBrowserHostBounds: (bounds: BrowserHostBounds | null) =>
    ipcRenderer.invoke('browser-shell:update-host-bounds', bounds) as Promise<BrowserShellSnapshot>,
  setBrowserDeviceEmulation: (request: BrowserShellSetDeviceEmulationRequest) =>
    ipcRenderer.invoke('browser-shell:set-device-emulation', request) as Promise<BrowserShellSnapshot>,
  closeBrowserShellSession: (browserSessionId: string) =>
    ipcRenderer.invoke('browser-shell:close-session', browserSessionId) as Promise<BrowserShellSnapshot>,
  onBrowserShellSnapshotUpdated: (callback: (snapshot: BrowserShellSnapshot) => void) => {
    return registerIpcListener('browser-shell:snapshot-updated', callback)
  },

  getAppUpdateState: () => ipcRenderer.invoke('app-update:get-state'),
  checkForAppUpdates: () => ipcRenderer.invoke('app-update:check'),
  downloadAppUpdate: () => ipcRenderer.invoke('app-update:download'),
  installAppUpdateAndRestart: () => ipcRenderer.invoke('app-update:install'),
  setAppUpdateChannel: (channel: string) => ipcRenderer.invoke('app-update:set-channel', channel),
  setAppUpdateAutomatic: (enabled: boolean) => ipcRenderer.invoke('app-update:set-automatic', enabled),
  markAppUpdateNotificationRead: () => ipcRenderer.invoke('app-update:mark-notification-read'),
  clearAppUpdateNotification: () => ipcRenderer.invoke('app-update:clear-notification'),
  setAppUpdateAutoCheck: (settings: { enabled: boolean; intervalMinutes: number }) =>
    ipcRenderer.invoke('app-update:set-auto-check', settings),
  onAppUpdateState: (callback: (updateState: any) => void) => {
    return registerIpcListener('app-update-state', callback)
  },
  getNodeAutoUpdateState: () => ipcRenderer.invoke('node-auto-update:get-state'),
  markNodeAutoUpdateRead: (entryId: string) => ipcRenderer.invoke('node-auto-update:mark-read', entryId),
  recheckNodeAutoUpdate: (entryId: string) => ipcRenderer.invoke('node-auto-update:recheck', entryId),
  onNodeAutoUpdateChanged: (callback: (entries: any) => void) => {
    return registerIpcListener('node-auto-update:changed', callback)
  },
  // autobyteus-437: this desktop's node credentials stay in the main process; windows see only states.
  getNodeAccessStates: () => ipcRenderer.invoke('node-access:states'),
  connectNode: (entryId: string, setupCode: string) => ipcRenderer.invoke('node-access:connect', entryId, setupCode),
  disconnectNode: (entryId: string) => ipcRenderer.invoke('node-access:disconnect', entryId),
  checkNodeAccess: (entryId: string) => ipcRenderer.invoke('node-access:check', entryId),
  onNodeAccessChanged: (callback: (states: any) => void) => {
    return registerIpcListener('node-access:changed', callback)
  },

  // Method for directly checking server health
  checkServerHealth: () => ipcRenderer.invoke('check-server-health'),

  // Method to get the log file path
  getLogFilePath: () => ipcRenderer.invoke('get-log-file-path'),

  // Method to open the log file
  openLogFile: (filePath: string) => ipcRenderer.invoke('open-log-file', filePath),

  // Method to open an external link
  openExternalLink: (url: string) => ipcRenderer.invoke('open-external-link', url),
  // Extension contract §5 `openUrl` (autobyteus-661): a link an extension page asked for; https only, checked in main.
  openExtensionPageUrl: (extensionId: string, url: string) => ipcRenderer.invoke('extension-page:open-url', { extensionId, url }),
  // autobyteus-749 (L-IPC): an application's link, after AutoByteus's Link Opening Rules; http/https, checked in main.
  openApplicationLink: (applicationId: string, url: string) => ipcRenderer.invoke('application-page:open-url', { applicationId, url }),

  // Method to read log file content
  readLogFile: (filePath: string) => ipcRenderer.invoke('read-log-file', filePath),

  // **NEW** Method to read local text file content
  readLocalTextFile: (filePath: string) => ipcRenderer.invoke('read-local-text-file', filePath),

  // Method to get OS platform
  getPlatform: () => ipcRenderer.invoke('get-platform'),
  getAppLocale: () => ipcRenderer.invoke('get-app-locale') as Promise<string>,

  // Shutdown communication
  onAppQuitting: (callback: () => void) => {
    const listener = () => callback()
    ipcRenderer.on('app-quitting', listener)
    return () => ipcRenderer.removeListener('app-quitting', listener)
  },
  startShutdown: () => ipcRenderer.send('start-shutdown'),

  // Advanced recovery options
  resetServerData: () => ipcRenderer.invoke('reset-server-data'),

  // Method for showing native folder picker dialog
  showFolderDialog: () => ipcRenderer.invoke('show-folder-dialog'),
  // autobyteus-808: open a folder in Finder / Files (Shared folders' Open)
  openFolder: (folderPath: string) => ipcRenderer.invoke('open-folder', folderPath),

  // Method for getting file path from a dropped file object
  // In sandboxed renderers, `file.path` is removed. This is the secure way to get the real path.
  getPathForFile: (file: File) => webUtils.getPathForFile(file),

})

// The previous global drop handler has been removed.
// The renderer process will now handle its own drop events on specific elements
// and use the exposed `electronAPI.getPathForFile` function to retrieve file paths.
// This aligns with the new documented pattern and gives components more control.
