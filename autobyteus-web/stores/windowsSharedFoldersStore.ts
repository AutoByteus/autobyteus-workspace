import { windowsOperation } from '~/utils/windowsOperation'
import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { sharedFoldersClient, type AddedFolder } from '~/utils/computersClient'
import type { MountedFolder, WindowsFolder, WindowsFolderChange, WindowsPick } from '~/shared/windows'

type Issue = { code: string; detail: string }
type Picked = Extract<WindowsPick, { outcome: 'picked' }>
class ShareError extends Error {
  constructor(readonly code: string, detail: string) { super(detail) }
}

async function undo(operation: () => Promise<unknown>) {
  try { await operation() }
  catch (error) { console.warn('[Windows shared folders] undo incomplete', error) }
}

/**
 * DS-B3. Core owns computer access; the Windows record owns what the Linux can mount.
 * Narrow Windows first, widen it last. No compensation may grant access absent from core.
 */
export const useWindowsSharedFoldersStore = defineStore('windowsSharedFolders', () => {
  const node = useWindowNodeContextStore()
  const endpoints = () => node.getBoundEndpoints()
  const api = () => window.electronAPI
  const grants = shallowRef<MountedFolder[]>([])
  const issue = ref<Issue | null>(null)
  const stillSeen = ref<string[]>([])
  const changing = ref(false)
  const selected = shallowRef<Picked | null>(null)
  let loading: Promise<void> | undefined

  const grantFor = (path: string) => grants.value.find(f => f.linuxPath === path)
  function display(path: string) {
    const known = grantFor(path)?.windowsPath
    if (known) return known
    if (selected.value?.linuxPath === path) return selected.value.windowsPath
    // A missing entry no longer has a grant. Its spelling is for display, never authority.
    if (/^\/mnt\/[a-z]\/./.test(path)) return path[5].toUpperCase() + ':' + path.slice(6).replaceAll('/', '\\')
    return path === '/home/vncuser/AutoByteus-Shared' ? 'AutoByteus-Shared' : path
  }

  async function reconcile() {
    const answer = await api().listWindowsFolders()
    if (!answer.ok) throw new Error(answer.detail)
    grants.value = answer.folders
    const list = await sharedFoldersClient.list(endpoints())
    for (const row of list.added) {
      const grant = grantFor(row.path)
      if (row.writable && grant && !grant.implicit && !grant.writable) {
        await sharedFoldersClient.setAccess(endpoints(), row.name, false)
      }
    }
  }

  function load() {
    return loading ??= windowsOperation(reconcile, busy).catch(error => {
      console.warn('[Windows shared folders] load check failed; retry at next launch', error)
    })
  }

  function report(error: unknown) {
    issue.value = { code: error instanceof ShareError ? error.code : 'CHANGE_FAILED',
      detail: error instanceof Error ? error.message : String(error) }
  }

  async function pick() {
    const result = await api().pickWindowsFolder()
    selected.value = result.outcome === 'picked' ? result : null
    if (result.outcome === 'refused') issue.value = { code: result.code, detail: result.windowsPath }
    return selected.value?.linuxPath
  }

  async function mount(folder: WindowsFolder) {
    const answer = await api().mountWindowsFolder(folder)
    if (!answer.ok) throw new ShareError(answer.code, answer.detail)
  }

  async function unmount(windowsPath: string) {
    const answer = await api().unmountWindowsFolder(windowsPath)
    if (!answer.ok) throw new ShareError(answer.code, answer.detail)
    if (answer.lazy) stillSeen.value = [...stillSeen.value, windowsPath]
  }

  async function record(change: WindowsFolderChange, linuxPath: string) {
    const answer = await api().recordWindowsFolder(change)
    if (!answer.ok) throw new ShareError(answer.code, answer.detail)
    const rest = grants.value.filter(f => f.linuxPath !== linuxPath)
    grants.value = 'remove' in change ? rest : [...rest, { ...change, linuxPath }]
  }

  function busy(): never { throw new Error('AutoByteus is busy.') }

  async function change<T>(work: () => Promise<T>): Promise<T> {
    if (changing.value) throw new Error('A folder change is in progress.')
    changing.value = true
    try { await load(); return await windowsOperation(work, busy) }
    finally { changing.value = false }
  }

  function add(path: string, name?: string) {
    return change(async () => {
      if (!selected.value || selected.value.linuxPath !== path) throw new Error('No Windows folder selected')
      const folder = { windowsPath: selected.value.windowsPath, writable: false }
      await mount(folder)
      let added: AddedFolder | undefined
      try {
        added = await sharedFoldersClient.add(endpoints(), path, name)
        await record(folder, path)
        selected.value = null
        return added
      } catch (error) {
        if (added) await undo(() => sharedFoldersClient.remove(endpoints(), added!.name))
        await undo(() => unmount(folder.windowsPath))
        throw error
      }
    })
  }

  function setAccess(row: AddedFolder, writable: boolean) {
    return change(async () => {
      const prior = grantFor(row.path)
      if (!prior || prior.implicit) throw new Error('Folder is not shared')
      const folder = { windowsPath: prior.windowsPath, writable }
      const core = (write: boolean) => sharedFoldersClient.setAccess(endpoints(), row.name, write)
      if (!writable) {
        await record(folder, row.path)
        try {
          await mount(folder)
          return await core(false)
        } catch (error) {
          if (prior.writable) await undo(async () => {
            await mount(prior)
            try { await record(prior, row.path) }
            catch (reason) { await undo(() => mount(folder)); throw reason }
          })
          throw error
        }
      }
      const changed = await core(true)
      try {
        await mount(folder)
        try { await record(folder, row.path) }
        catch (error) { await undo(() => mount({ ...folder, writable: false })); throw error }
        return changed
      } catch (error) {
        await undo(() => core(false))
        throw error
      }
    })
  }

  function remove(row: AddedFolder) {
    return change(async () => {
      const prior = grantFor(row.path)
      const core = () => sharedFoldersClient.remove(endpoints(), row.name)
      if (!prior || prior.implicit) return core() // A core-only row never authorized a mount.
      await record({ windowsPath: prior.windowsPath, remove: true }, row.path)
      try { await core() }
      catch (error) {
        await undo(() => record(prior, row.path))
        throw error
      }
      try { await unmount(prior.windowsPath) }
      catch (error) { report(error) } // The grant is already gone. Do not put it back.
    })
  }
  return { changing, issue, stillSeen, grantFor, display, load, report, pick, add, setAccess, remove }
})
