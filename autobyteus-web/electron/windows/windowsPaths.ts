import { win32 as path } from 'node:path'
import type { WindowsFolder } from '../../shared/windows'

const root = '/home/vncuser/AutoByteus-Shared'
export const sharedRoot = (profile: string) => path.join(profile, 'AutoByteus-Shared')
export const same = (left: string, right: string) => left.toLowerCase() === right.toLowerCase()
export const within = (value: string, base: string) => same(value, base)
  || value.toLowerCase().startsWith(base.toLowerCase().replace(/\\$/, '') + '\\')

// Only ordinary absolute, local drive paths. UNC/device syntax and relative segments have no C-W3 mapping.
export function isDrivePath(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z]:\\/i.test(value)
    && value.slice(3).split('\\').every(part => !!part && !/[. ]$|[/:*?"<>|\x00-\x1f]/.test(part))
}

export function linuxPathOf(value: string, profile: string): string {
  if (!isDrivePath(value)) throw new Error('NOT_A_FOLDER')
  const shared = sharedRoot(profile)
  return within(value, shared)
    ? root + value.slice(shared.length).replaceAll('\\', '/')
    : '/mnt/' + value[0].toLowerCase() + value.slice(2).replaceAll('\\', '/')
}

export function windowsPathOf(value: string, profile: string): string | null {
  if (value.includes('\\')) return null
  const windows = value === root || value.startsWith(root + '/')
    ? sharedRoot(profile) + value.slice(root.length).replaceAll('/', '\\')
    : /^\/mnt\/[a-z]\/./.test(value) ? value[5].toUpperCase() + ':' + value.slice(6).replaceAll('/', '\\') : null
  return windows && isDrivePath(windows) && linuxPathOf(windows, profile) === value ? windows : null
}

export function linuxPathFor(value: string, folders: readonly WindowsFolder[], profile: string): string | null {
  if (!isDrivePath(value)) return null
  const base = [sharedRoot(profile), ...folders.map(folder => folder.windowsPath)].find(dir => within(value, dir))
  return base ? linuxPathOf(base + value.slice(base.length), profile) : null
}
