import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { WindowsFolder, WindowsFolderChange, WindowsFolderRefusal, WindowsPick } from '../../shared/windows'
import type { WslHost } from './wslHost'
import { isDrivePath, linuxPathFor, linuxPathOf, same, sharedRoot, windowsPathOf, within } from './windowsPaths'

export type WindowsPlaces = { profile: string; testRoot?: string | null; roaming: string; local: string }
const credentials = /^(\.ssh|\.aws|\.docker|\.kube|\.gnupg|\.config|\.claude|\.codex|\.grok|\.netrc|\.autobyteus.*)$/i

/** `dataFolder` holds our distribution's disk. `null` only where it isn't looked up: reading a saved list. */
export function refusal(value: string, folders: WindowsFolder[], places: WindowsPlaces,
  dataFolder: string | null): WindowsFolderRefusal | null {
  if (/^[a-z]:\\?$/i.test(value)) return 'PROFILE_OR_ROOT'
  if (!isDrivePath(value)) return 'NOT_A_FOLDER'
  if (within(places.profile, value) || (places.testRoot && within(places.testRoot, value))) return 'PROFILE_OR_ROOT'
  if (/^c:\\(windows|program files[^\\]*|programdata)(\\|$)/i.test(value)) return 'SYSTEM_FOLDER'
  const overlaps = (p: string) => within(value, p) || within(p, value)
  if (dataFolder && overlaps(dataFolder)) return 'OURS'
  if (overlaps(places.roaming) || overlaps(places.local)) return 'APP_DATA'
  if (value.split('\\').some(part => credentials.test(part))) return 'CREDENTIALS'
  for (const p of [sharedRoot(places.testRoot ?? places.profile), ...folders.map(f => f.windowsPath)]) {
    if (same(value, p)) return 'ALREADY_SHARED'
    if (overlaps(p)) return 'OVERLAPS_SHARED'
  }
  return null
}

async function inspect(dir: string): Promise<WindowsFolderRefusal | null> {
  try {
    if (!(await stat(dir)).isDirectory() || !same(await realpath(dir), dir)) return 'NOT_A_FOLDER'
    if ((await readdir(dir)).some(name => credentials.test(name))) return 'CREDENTIALS'
    return null
  } catch {
    return 'NOT_A_FOLDER'
  }
}

async function ensureSharedRoot(windowsPath: string) {
  await mkdir(windowsPath, { recursive: true })
  if (!same(await realpath(windowsPath), windowsPath)) throw new Error('AutoByteus-Shared is not its own folder')
}

/** C-W2 grants Windows access. Core's Linux rows are never evidence that a Windows folder was picked. */
export class WindowsSharedFolders {
  private readonly file: string
  private picked: string | null = null
  private removed: WindowsFolder | null = null
  private writing = false

  constructor(userData: string, private readonly places: WindowsPlaces,
    private readonly host: Pick<WslHost, 'asRoot' | 'distribution'>,
    private readonly log: (message: string) => void, private readonly inspectFolder = inspect,
    private readonly ensureRoot = ensureSharedRoot) {
    this.file = path.join(userData, 'windows-shared-folders.json')
  }

  private get sharedHome() { return this.places.testRoot ?? this.places.profile }

  private async read(): Promise<WindowsFolder[]> {
    try {
      const { folders } = JSON.parse(await readFile(this.file, 'utf8'))
      if (!Array.isArray(folders)) throw new Error('Invalid folder list')
      const valid: WindowsFolder[] = []
      for (const item of folders) {
        if (!isDrivePath(item?.windowsPath) || typeof item.writable !== 'boolean'
          || refusal(item.windowsPath, valid, this.places, null)) throw new Error('Invalid Windows folder')
        valid.push({ windowsPath: item.windowsPath, writable: item.writable })
      }
      return valid
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      this.log('Cannot read Windows shared folders: ' + String(error))
      throw error
    }
  }

  async list() {
    const folders = await this.read()
    return folders.map(f => ({ ...f, linuxPath: linuxPathOf(f.windowsPath, this.sharedHome) }))
  }

  // The implicit share is always present for display but never persisted in C-W2.
  async visibleFolders() {
    const windowsPath = sharedRoot(this.sharedHome)
    return [{ implicit: true, windowsPath, linuxPath: linuxPathOf(windowsPath, this.sharedHome), writable: true }, ...await this.list()]
  }

  async mapPickedFolder(value: string) {
    const canonical = await realpath(value).catch(() => null)
    return canonical && linuxPathFor(canonical, await this.read().catch(() => []), this.sharedHome)
  }

  async pathForOpen(linuxPath: string) {
    const windows = windowsPathOf(linuxPath, this.sharedHome)
    return windows && await this.mapPickedFolder(windows) === linuxPath ? windows : null
  }

  // Read when a folder is picked or added. A failure to read fails those: no grant is made without the check.
  private async dataFolder() { return (await this.host.distribution())?.folder ?? null }

  async pick(windowsPath: string | null): Promise<WindowsPick> {
    this.picked = null
    if (!windowsPath) return { outcome: 'canceled' }
    const code = refusal(windowsPath, await this.read().catch(() => []), this.places, await this.dataFolder())
      ?? await this.inspectFolder(windowsPath)
    if (code) return { outcome: 'refused', code, windowsPath }
    this.picked = windowsPath
    return { outcome: 'picked', windowsPath, linuxPath: linuxPathOf(windowsPath, this.sharedHome) }
  }

  private args(folder: WindowsFolder) {
    return ['--share', folder.writable ? 'rw' : 'ro', folder.windowsPath, linuxPathOf(folder.windowsPath, this.sharedHome)]
  }

  async shareArguments(): Promise<string[]> {
    const windowsPath = sharedRoot(this.sharedHome)
    await this.ensureRoot(windowsPath)
    const args = this.args({ windowsPath, writable: true })
    for (const folder of await this.read().catch(() => [])) {
      const reason = await this.inspectFolder(folder.windowsPath)
      if (reason) this.log('Shared folder not mounted: ' + reason)
      else args.push(...this.args(folder))
    }
    return args
  }

  private async authorized(value: string) {
    if (value === this.picked || value === this.removed?.windowsPath) return
    if (!(await this.read()).some(f => f.windowsPath === value)) throw new Error('Folder was not picked')
  }

  async mount(folder: WindowsFolder) {
    await this.authorized(folder.windowsPath)
    const problem = await this.inspectFolder(folder.windowsPath)
    if (problem || typeof folder.writable !== 'boolean') throw new Error(problem ?? 'Invalid access')
    await this.host.asRoot(this.args(folder))
  }

  async unmount(windowsPath: string) {
    await this.authorized(windowsPath)
    const output = await this.host.asRoot(['--unshare', linuxPathOf(windowsPath, this.sharedHome)])
    if (this.removed?.windowsPath === windowsPath) this.removed = null
    return { lazy: JSON.parse(output).lazy === true }
  }

  async record(change: WindowsFolderChange) {
    if (this.writing) throw new Error('A folder change is in progress.')
    this.writing = true
    const temporary = this.file + '.' + randomUUID()
    try {
      const { windowsPath } = change
      await this.authorized(windowsPath)
      const current = await this.read().catch(() => [])
      const prior = current.find(f => f.windowsPath === windowsPath)
      const folders = current.filter(f => f !== prior)
      if (!('remove' in change)) {
        const problem = refusal(windowsPath, folders, this.places, await this.dataFolder())
        if (problem || typeof change.writable !== 'boolean') throw new Error(problem ?? 'Invalid access')
        folders.push({ windowsPath, writable: change.writable })
      }
      await writeFile(temporary, JSON.stringify({ folders }), { flag: 'wx' })
      await rename(temporary, this.file)
      this.removed = 'remove' in change ? prior ?? null : null
      if (this.picked === windowsPath) this.picked = null
    } finally {
      this.writing = false
      await rm(temporary, { force: true }).catch(() => {})
    }
  }
}
