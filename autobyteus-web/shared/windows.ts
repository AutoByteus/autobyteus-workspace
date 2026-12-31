/** 792 C-W5. Main is the only writer of these records; windows receive copies. */
export type WindowsFolder = { windowsPath: string; writable: boolean }
export type MountedFolder = WindowsFolder & { linuxPath: string; implicit?: boolean }
export type WindowsFolderRefusal = 'PROFILE_OR_ROOT' | 'SYSTEM_FOLDER' | 'APP_DATA' | 'CREDENTIALS'
  | 'OURS' | 'ALREADY_SHARED' | 'OVERLAPS_SHARED' | 'NOT_A_FOLDER'
export type WindowsPick =
  | { outcome: 'picked'; windowsPath: string; linuxPath: string }
  | { outcome: 'canceled' }
  | { outcome: 'refused'; code: WindowsFolderRefusal; windowsPath: string }
export type WindowsResult<C extends string, T extends object = object> =
  | ({ ok: true } & T) | { ok: false; code: C; detail: string }
export type WindowsFolderChange = WindowsFolder | { windowsPath: string; remove: true }
export type WindowsSetupAction = 'turnOnWsl' | 'checkAgain' | 'tryAgain' | 'restartNow' | 'later'
export type WindowsSetupStep = 'wsl' | 'download' | 'setUp' | 'start'
export type WindowsSetupFailure = 'WINDOWS_TOO_OLD' | 'NOT_X64' | 'VIRTUALIZATION_OFF' | 'WSL_PROMPT_REFUSED'
  | 'RESTART_PENDING' | 'NO_DRIVE_FITS' | 'DOWNLOAD_FAILED' | 'ARCHIVE_MISMATCH' | 'IMPORT_FAILED'
  | 'C_BELOW_5_GB' | 'START_FAILED'
/** `folder` is where setup on this drive puts the data. */
export type WindowsDrive = { letter: string; folder: string; freeBytes: number; fits: boolean; reason?: 'C_WOULD_KEEP_LESS_THAN_10_GB' | 'NOT_ENOUGH_SPACE' }
export type WindowsSetupState = {
  step: WindowsSetupStep | 'check' | 'ready'
  status: 'running' | 'needsUser' | 'failed' | 'done'
  steps: Record<WindowsSetupStep, 'waiting' | 'running' | 'done'>
  progress: { doneBytes: number; totalBytes: number }
  drives: WindowsDrive[]
  drive: string | null
  failure: { code: WindowsSetupFailure; detail: string } | null
  resumed?: boolean
  freshlySetUp: boolean
}
export type WindowsNodeInfo = { version: string; drive: string; diskBytes: number; wslNetworkingRequested: 'mirrored' | 'nat'; wslConfigNewerThanVm: boolean }
export type WslRestartResult = WindowsResult<'STOP_FAILED' | 'SHUTDOWN_FAILED' | 'START_FAILED'>
export type WindowsDesktop = {
  getWindowsSetupState(): Promise<WindowsSetupState>
  onWindowsSetupState(listener: (state: WindowsSetupState) => void): () => void
  chooseWindowsDrive(drive: string): Promise<WindowsSetupState>
  actWindowsSetup(action: WindowsSetupAction): Promise<WindowsSetupState>
  getYourAutoByteusInfo(): Promise<WindowsNodeInfo>
  restartWsl(): Promise<WslRestartResult>
  getThisComputerAddresses(): Promise<{ addresses: string[] | null }>
  pickWindowsFolder(): Promise<WindowsPick>
  listWindowsFolders(): Promise<WindowsResult<'RECORD_UNREADABLE', { folders: MountedFolder[] }>>
  mountWindowsFolder(folder: WindowsFolder): Promise<WindowsResult<'MOUNT_FAILED'>>
  unmountWindowsFolder(windowsPath: string): Promise<WindowsResult<'UNMOUNT_FAILED', { lazy: boolean }>>
  recordWindowsFolder(change: WindowsFolderChange): Promise<WindowsResult<'RECORD_FAILED'>>
}
export type FolderDialogResult = { canceled: false; path: string }
  | { canceled: true; path: null; refused?: undefined }
  | { canceled: true; path: null; refused: 'NOT_SHARED'; windowsPath: string }
