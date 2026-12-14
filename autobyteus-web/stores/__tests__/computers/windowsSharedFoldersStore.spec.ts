import { stubWindowsLock } from '~/utils/__tests__/windowsOperationFixture'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWindowsSetupStore } from '../../windowsSetupStore'
import { useWindowsSharedFoldersStore } from '../../windowsSharedFoldersStore'
import type { AddedFolder } from '~/utils/computersClient'

const core = vi.hoisted(() => ({ list: vi.fn(), add: vi.fn(), remove: vi.fn(), setAccess: vi.fn() }))
vi.mock('~/utils/computersClient', () => ({ sharedFoldersClient: core }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({}) }) }))

let locks: ReturnType<typeof stubWindowsLock>
beforeEach(() => { locks = stubWindowsLock() })
afterEach(() => locks.mockRestore())
const original = window.electronAPI
beforeEach(() => { setActivePinia(createPinia()); vi.clearAllMocks() })
afterEach(() => { window.electronAPI = original })

type Access = 'read' | 'write' | 'absent'
const folder = { windowsPath: 'D:\\My Docs', linuxPath: '/mnt/d/My Docs' }
const row = (mode: Access): AddedFolder => ({
  path: folder.linuxPath, name: 'Docs', writable: mode === 'write', canBeWritable: true, missing: false, waiting: null,
})
const access = (writable: boolean): Access => writable ? 'write' : 'read'

// Each snapshot is the record a fresh start would read if the app ended here.
// windowsStorage.spec.ts exercises production shareArguments from those same record states.
async function fixture(initial: Access, fail = '', initialGrant: Access = initial) {
  let node: Access = initial
  let grant: Access = initialGrant
  const trace: string[] = []
  const snapshots: Array<{ grant: Access; node: Access }> = []
  function perform(action: string, commit: () => void) {
    trace.push(action)
    const failed = fail === action
    if (!failed) commit()
    snapshots.push({ node, grant })
    return !failed
  }
  const done = (ok: boolean, code: string) => ok ? { ok } : { ok, code, detail: 'scripted' }
  const listWindowsFolders = vi.fn(async () => ({
    ok: true, folders: grant === 'absent' ? [] : [{ ...folder, writable: grant === 'write' }],
  }))
  const api = {
    listWindowsFolders,
    pickWindowsFolder: vi.fn(async () => ({ outcome: 'picked', ...folder })),
    recordWindowsFolder: vi.fn(async change => {
      const mode = change.remove ? 'absent' : access(change.writable)
      return done(perform('record:' + mode, () => { grant = mode }), 'RECORD_FAILED')
    }),
    mountWindowsFolder: vi.fn(async change => done(perform('mount:' + access(change.writable), () => {}), 'MOUNT_FAILED')),
    unmountWindowsFolder: vi.fn(async () => ({ ...done(perform('unmount', () => {}), 'UNMOUNT_FAILED'), lazy: true })),
  }
  window.electronAPI = api as any
  core.list.mockImplementation(async () => ({ added: node === 'absent' ? [] : [row(node)] }))
  function coreChange(mode: Access) {
    if (!perform('core:' + mode, () => { node = mode })) throw new Error('core refused')
    return row(node)
  }
  core.add.mockImplementation(async () => coreChange('read'))
  core.remove.mockImplementation(async () => coreChange('absent'))
  core.setAccess.mockImplementation(async (_endpoints, _name, write) => coreChange(access(write)))
  const store = useWindowsSharedFoldersStore()
  await store.load()
  function verify(expected: string, final: Access) {
    expect(trace).toEqual(expected.split(' ').filter(Boolean))
    for (const snapshot of snapshots) {
      expect(snapshot.grant === 'absent' || snapshot.node !== 'absent').toBe(true)
      expect(snapshot.grant === 'write' && snapshot.node !== 'write').toBe(false)
    }
    expect({ node, grant }).toEqual({ node: final, grant: final })
  }
  return { store, verify, api, trace }
}

it.each([
  ['', 'mount:read core:read record:read'],
  ['mount:read', 'mount:read'],
  ['core:read', 'mount:read core:read unmount'],
  ['record:read', 'mount:read core:read record:read core:absent unmount'],
])('add, failure at "%s"', async (fail, trace) => {
  const { store, verify } = await fixture('absent', fail)
  const path = await store.pick()
  const operation = store.add(path!)
  if (fail) await expect(operation).rejects.toThrow()
  else expect((await operation).name).toBe('Docs')
  verify(trace, fail ? 'absent' : 'read')
})

it.each([
  ['read', '', 'core:write mount:write record:write'],
  ['read', 'core:write', 'core:write'],
  ['read', 'mount:write', 'core:write mount:write core:read'],
  ['read', 'record:write', 'core:write mount:write record:write mount:read core:read'],
  ['write', '', 'record:read mount:read core:read'],
  ['write', 'record:read', 'record:read'],
  ['write', 'mount:read', 'record:read mount:read mount:write record:write'],
  ['write', 'core:read', 'record:read mount:read core:read mount:write record:write'],
] as const)('access from %s with failure at "%s"', async (initial, fail, trace) => {
  const { store, verify } = await fixture(initial, fail)
  const write = initial === 'read'
  const operation = store.setAccess(row(initial), write)
  if (fail) await expect(operation).rejects.toThrow()
  else expect((await operation).writable).toBe(write)
  verify(trace, fail ? initial : access(write))
})

it.each([
  ['', 'record:absent core:absent unmount'],
  ['record:absent', 'record:absent'],
  ['core:absent', 'record:absent core:absent record:write'],
  ['unmount', 'record:absent core:absent unmount'],
])('remove, failure at "%s"', async (fail, trace) => {
  const { store, verify } = await fixture('write', fail)
  const operation = store.remove(row('write'))
  const removed = !fail || fail === 'unmount'
  if (removed) await operation
  else await expect(operation).rejects.toThrow()
  expect(store.stillSeen).toEqual(!fail ? [folder.windowsPath] : [])
  if (fail === 'unmount') expect(store.issue?.code).toBe('UNMOUNT_FAILED')
  verify(trace, removed ? 'absent' : 'write')
})

it('only narrows during load, once; shows Windows paths', async () => {
  const { store, verify, api } = await fixture('write', '', 'read')
  await store.load()
  expect(api.listWindowsFolders).toHaveBeenCalledOnce()
  expect(store.display(folder.linuxPath)).toBe(folder.windowsPath)
  verify('core:read', 'read')
})

it('a core-only missing row confers no Windows grant, even when removing it', async () => {
  const { store, verify } = await fixture('write', '', 'absent')
  await store.remove(row('write'))
  verify('core:absent', 'absent')
})

it('a refusal changes nothing and retains the reason', async () => {
  const { api, store, verify } = await fixture('absent')
  api.pickWindowsFolder.mockResolvedValueOnce({ outcome: 'refused', code: 'OURS', windowsPath: 'D:\\AutoByteus' } as any)
  expect(await store.pick()).toBeUndefined()
  expect(store.issue).toEqual({ code: 'OURS', detail: 'D:\\AutoByteus' })
  verify('', 'absent')
})

it('a second window cannot restart WSL mid-grant, including while core is handling Add', async () => {
  const { store } = await fixture('absent', '')
  const restart = vi.fn().mockResolvedValue({ ok: true })
  window.electronAPI.restartWsl = restart
  const other = useWindowsSetupStore(createPinia())
  core.add.mockImplementationOnce(async () => {
    await other.restartWsl()
    expect(other.restartError).toContain('busy')
    expect(restart).not.toHaveBeenCalled()
    return row('read')
  })
  await store.add((await store.pick())!)
  await other.restartWsl()
  expect(restart).toHaveBeenCalledOnce()
  expect(other.restartError).toBe('')
})
