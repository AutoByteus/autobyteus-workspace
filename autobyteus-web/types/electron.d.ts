import type {
  AppUpdateAutoCheck,
  AppUpdateAutomaticChangeResult,
  AppUpdateChannel,
  AppUpdateChannelChangeResult,
  AppUpdateState,
} from '../shared/appUpdateTypes';
import type { NodeAutoUpdateEntries } from '../shared/nodeAutoUpdateTypes';
import type { NodeAccessActionResult, NodeAccessStates } from '../shared/nodeAccessTypes';
import type { ServerHealthResult, ServerStatusSnapshot } from './serverStatus';
import type {
  NodeRegistryChange,
  NodeRegistryChangeResult,
  NodeRegistrySnapshot,
  WindowNodeContext,
} from './node';
import type {
  BrowserHostBounds,
  BrowserShellHistoryNavigationRequest,
  BrowserShellNavigateTabRequest,
  BrowserShellOpenTabRequest,
  BrowserShellReloadTabRequest,
  BrowserShellSetDeviceEmulationRequest,
  BrowserShellSnapshot,
} from './browserShell';

import type { FolderDialogResult, WindowsDesktop } from '../shared/windows';

type Cleanup = () => void;

export {};

declare global {
  interface Window {
    electronAPI: WindowsDesktop & {
      sendPing: (message: string) => void;
      onPong: (callback: (response: string) => void) => void;

      getServerStatus: () => Promise<ServerStatusSnapshot>;
      restartServer: () => Promise<ServerStatusSnapshot>;
      onServerStatus: (callback: (status: ServerStatusSnapshot) => void) => Cleanup;
      checkServerHealth: () => Promise<ServerHealthResult>;

      openNodeWindow: (entryId: string) => Promise<{ windowId: number; created: boolean }>;
      focusNodeWindow: (entryId: string) => Promise<{ focused: boolean; reason?: string }>;
      listNodeWindows: () => Promise<Array<{ windowId: number; entryId: string }>>;
      getWindowContext: () => Promise<WindowNodeContext>;
      upsertNodeRegistry: (change: NodeRegistryChange) => Promise<NodeRegistryChangeResult>;
      getNodeRegistrySnapshot: () => Promise<NodeRegistrySnapshot>;
      onNodeRegistryUpdated: (callback: (snapshot: NodeRegistrySnapshot) => void) => Cleanup;
      getBrowserShellSnapshot: () => Promise<BrowserShellSnapshot>;
      openBrowserTab: (request: BrowserShellOpenTabRequest) => Promise<BrowserShellSnapshot>;
      navigateBrowserTab: (request: BrowserShellNavigateTabRequest) => Promise<BrowserShellSnapshot>;
      navigateBrowserHistory: (request: BrowserShellHistoryNavigationRequest) => Promise<BrowserShellSnapshot>;
      reloadBrowserTab: (request: BrowserShellReloadTabRequest) => Promise<BrowserShellSnapshot>;
      focusBrowserTab: (browserSessionId: string) => Promise<BrowserShellSnapshot>;
      setActiveBrowserTab: (browserSessionId: string) => Promise<BrowserShellSnapshot>;
      updateBrowserHostBounds: (bounds: BrowserHostBounds | null) => Promise<BrowserShellSnapshot>;
      setBrowserDeviceEmulation: (
        request: BrowserShellSetDeviceEmulationRequest,
      ) => Promise<BrowserShellSnapshot>;
      closeBrowserShellSession: (browserSessionId: string) => Promise<BrowserShellSnapshot>;
      onBrowserShellSnapshotUpdated: (callback: (snapshot: BrowserShellSnapshot) => void) => Cleanup;
      getAppUpdateState: () => Promise<AppUpdateState>;
      checkForAppUpdates: () => Promise<AppUpdateState>;
      downloadAppUpdate: () => Promise<AppUpdateState>;
      installAppUpdateAndRestart: () => Promise<{ accepted: boolean }>;
      setAppUpdateChannel: (channel: AppUpdateChannel) => Promise<AppUpdateChannelChangeResult>;
      setAppUpdateAutomatic: (enabled: boolean) => Promise<AppUpdateAutomaticChangeResult>;
      markAppUpdateNotificationRead: () => Promise<AppUpdateState>;
      clearAppUpdateNotification: () => Promise<AppUpdateState>;
      setAppUpdateAutoCheck: (settings: AppUpdateAutoCheck) => Promise<AppUpdateState>;
      onAppUpdateState: (callback: (updateState: AppUpdateState) => void) => Cleanup;
      getNodeAutoUpdateState: () => Promise<NodeAutoUpdateEntries>;
      markNodeAutoUpdateRead: (entryId: string) => Promise<NodeAutoUpdateEntries>;
      recheckNodeAutoUpdate: (entryId: string) => Promise<void>;
      onNodeAutoUpdateChanged: (callback: (entries: NodeAutoUpdateEntries) => void) => Cleanup;
      getNodeAccessStates: () => Promise<NodeAccessStates>;
      connectNode: (entryId: string, setupCode: string) => Promise<NodeAccessActionResult>;
      disconnectNode: (entryId: string) => Promise<NodeAccessActionResult>;
      /** A request with this desktop's credential was refused: the main process checks it and forgets it when the node no longer accepts it. */
      checkNodeAccess: (entryId: string) => Promise<NodeAccessActionResult>;
      onNodeAccessChanged: (callback: (states: NodeAccessStates) => void) => Cleanup;

      getLogFilePath: () => Promise<string>;
      openLogFile: (filePath: string) => Promise<{ success: boolean; error?: string }>;
      openExternalLink: (url: string) => Promise<{ success: boolean; error?: string }>;
      openExtensionPageUrl: (extensionId: string, url: string) => Promise<{ opened: boolean }>;
      openApplicationLink: (applicationId: string, url: string) => Promise<{ opened: boolean }>;
      readLogFile: (
        filePath: string,
      ) => Promise<{ success: true; content: string; filePath: string } | { success: false; error: string }>;
      readLocalTextFile: (
        filePath: string,
      ) => Promise<{
        success: boolean;
        error?: string;
        errorCode?: 'invalid-path' | 'unavailable' | 'not-regular-file' | 'unreadable';
        content?: string;
      }>;

      getPlatform: () => Promise<'win32' | 'linux' | 'darwin'>;
      getAppLocale: () => Promise<string>;
      onAppQuitting: (callback: () => void) => Cleanup;
      startShutdown: () => void;
      resetServerData: () => Promise<{ success: boolean; error?: string }>;
      showFolderDialog: () => Promise<FolderDialogResult & { error?: string }>;
      openFolder: (folderPath: string) => Promise<{ success: boolean; error?: string }>;
      getPathForFile: (file: File) => Promise<string | null>;
    };
  }
}
