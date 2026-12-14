import { promises as fs } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { PRODUCTION_EMBEDDED_SERVER_CLIENT_ENDPOINT } from '../../../../shared/embeddedServerClientEndpoint'
import { EMBEDDED_ENTRY_ID } from '../../../nodeRegistryTypes'
import { registerFolderDialogs } from '../../../windows/windowsIpc'
import { composeWindowsServices } from '../../composeWindowsServices'

const { handlers, show, open } = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, argument?: unknown) => unknown>(),
  show: vi.fn(), open: vi.fn(),
}))
vi.mock('electron', () => ({
  app: { getVersion: () => '1.0.0', getPath: () => 'D:\\Fixture' },
  ipcMain: { handle: (name: string, handler: () => unknown) => handlers.set(name, handler) },
  dialog: { showOpenDialog: show },
  shell: { openPath: open },
}))
vi.mock('../../../logger', () => ({ logger: { warn: vi.fn() } }))

afterEach(() => {
  handlers.clear()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

function fixture() {
  const registry = {
    getEntryIdForShell: (id: number) => id === 1 ? EMBEDDED_ENTRY_ID : 'another-node',
    isOwnedMainFrame: (id: number) => id === 1 || id === 2,
    broadcast: vi.fn(),
  }
  const { setup, services, ipc } = composeWindowsServices(registry, {
    name: 'production', updaterEnabled: true, baseDataRoot: 'D:\\Fixture',
    clientEndpoint: PRODUCTION_EMBEDDED_SERVER_CLIENT_ENDPOINT,
  })
  const retryStart = vi.fn(async () => setup.retryStart())
  const info = vi.fn()
  ipc.install({ retryStart, info, restartWsl: vi.fn() })
  registerFolderDialogs(registry, services.folders)
  const invoke = async (name: string, arg?: unknown, id = 1) =>
    handlers.get(name)!({ sender: { id }, senderFrame: {} }, arg)
  return { invoke, setup, services, registry, retryStart, info }
}

it('routes only START_FAILED Try again to the application, not to the setup machine', async () => {
  const { invoke, setup, registry, retryStart } = fixture()
  const act = vi.spyOn(setup, 'act').mockResolvedValue(setup.snapshot())
  const retry = () => invoke('windows-setup:act', { action: 'tryAgain' })
  setup.startFailed('failed')
  expect(registry.broadcast).toHaveBeenLastCalledWith('windows-setup:state', setup.snapshot())
  expect(await retry()).toMatchObject({ step: 'start', failure: null })
  expect(retryStart).toHaveBeenCalledOnce()
  expect(act).not.toHaveBeenCalled()
  await retry()
  expect(act).toHaveBeenCalledWith('tryAgain')
  expect(retryStart).toHaveBeenCalledOnce()
})

it('rejects other windows for setup and shares and rejects foreign frames even for shared actions', async () => {
  const { invoke, setup, retryStart, info } = fixture()
  setup.startFailed('failed')
  await expect(invoke('windows-setup:act', { action: 'tryAgain' }, 2)).rejects.toThrow('Not the embedded window')
  await expect(invoke('windows-shared-folders:pick', undefined, 2)).rejects.toThrow('Not the embedded window')
  expect(retryStart).not.toHaveBeenCalled()
  expect(show).not.toHaveBeenCalled()
  await expect(invoke('your-autobyteus:get-info', undefined, 3)).rejects.toThrow('Not an app window')
  await invoke('your-autobyteus:get-info', undefined, 2)
  expect(info).toHaveBeenCalledOnce()
})

const windowsPath = 'D:\\Tax 2025'
const linuxPath = '/mnt/d/Tax 2025'

it('maps embedded picks, keeps NOT_SHARED distinct from cancel and leaves other windows native', async () => {
  const { invoke, services } = fixture()
  show.mockResolvedValue({ canceled: false, filePaths: [windowsPath] })
  const map = vi.spyOn(services.folders, 'mapPickedFolder').mockResolvedValueOnce(linuxPath).mockResolvedValue(null)
  expect(await invoke('show-folder-dialog')).toEqual({ canceled: false, path: linuxPath })
  expect(map).toHaveBeenCalledWith(windowsPath)
  expect(await invoke('show-folder-dialog')).toEqual({ canceled: true, path: null, refused: 'NOT_SHARED', windowsPath })
  expect(await invoke('show-folder-dialog', undefined, 2)).toEqual({ canceled: false, path: windowsPath })
  show.mockResolvedValueOnce({ canceled: true, filePaths: [] })
  expect(await invoke('show-folder-dialog')).toEqual({ canceled: true, path: null })
  expect(map).toHaveBeenCalledTimes(2)
})

it('opens only mapped embedded folders and does not translate other windows’ paths', async () => {
  const { invoke, services } = fixture()
  const dir = await fs.stat(tmpdir())
  vi.spyOn(fs, 'stat').mockResolvedValue(dir)
  vi.spyOn(path, 'isAbsolute').mockImplementation(path.win32.isAbsolute)
  const map = vi.spyOn(services.folders, 'pathForOpen').mockResolvedValueOnce(windowsPath).mockResolvedValue(null)
  open.mockResolvedValue('')
  expect(await invoke('open-folder', linuxPath)).toEqual({ success: true })
  expect(map).toHaveBeenCalledWith(linuxPath)
  expect(open).toHaveBeenCalledWith(windowsPath)
  expect(await invoke('open-folder', '/not/granted')).toEqual({ success: false, error: 'Not a folder' })
  expect(open).toHaveBeenCalledOnce()
  expect(await invoke('open-folder', 'C:\\Native', 2)).toEqual({ success: true })
  expect(open).toHaveBeenLastCalledWith('C:\\Native')
  expect(map).toHaveBeenCalledTimes(2)
})

it('shares the in-flight change guard with the manager and clears it after a failed mount', async () => {
  const { invoke, services } = fixture()
  let fail!: (error: Error) => void
  vi.spyOn(services.folders, 'mount').mockImplementation(() => new Promise<void>((_, reject) => { fail = reject }))
  const pending = invoke('windows-shared-folders:mount', { windowsPath, writable: true })
  expect(services.busy()).toBe(true)
  expect(await invoke('windows-shared-folders:unmount', { windowsPath })).toMatchObject({ ok: false, code: 'UNMOUNT_FAILED' })
  fail(new Error('mount failed'))
  expect(await pending).toMatchObject({ ok: false, code: 'MOUNT_FAILED' })
  expect(services.busy()).toBe(false)
})
