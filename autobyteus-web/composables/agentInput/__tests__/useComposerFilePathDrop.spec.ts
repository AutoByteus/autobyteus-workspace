import { afterEach, expect, it, vi } from 'vitest'
import { useComposerFilePathDrop } from '../useComposerFilePathDrop'

const node = vi.hoisted(() => ({ sharesThisComputersFiles: false, isWindowsOwnWindow: false }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => node }))
vi.mock('~/stores/workspace', () => ({ useWorkspaceStore: () => ({ activeWorkspace: { absolutePath: '/files' } }) }))

const original = window.electronAPI
afterEach(() => { window.electronAPI = original })

it.each(['Windows', 'native', 'remote'])('keeps internal explorer paths and routes OS drops in %s', async mode => {
  node.sharesThisComputersFiles = mode === 'native'
  node.isWindowsOwnWindow = mode === 'Windows'
  const getPathForFile = vi.fn().mockResolvedValue('/native/note.txt')
  window.electronAPI = { getPathForFile } as any
  const attachFiles = vi.fn()
  const { resolveDroppedFilePaths } = useComposerFilePathDrop(attachFiles)
  const files = [new File(['example'], 'note.txt')]
  const drop = (data: string) => resolveDroppedFilePaths({ dataTransfer: { files, getData: () => data } } as unknown as DragEvent)
  expect(await drop(JSON.stringify({ is_file: true, path: 'example.md' }))).toEqual(['/files/example.md'])
  expect(attachFiles).not.toHaveBeenCalled()
  expect(await drop('')).toEqual(mode === 'native' ? ['/native/note.txt'] : mode === 'remote' ? ['note.txt'] : [])
  expect(getPathForFile).toHaveBeenCalledTimes(mode === 'native' ? 1 : 0)
  expect(attachFiles).toHaveBeenCalledTimes(mode === 'Windows' ? 1 : 0)
  if (mode === 'Windows') expect(attachFiles).toHaveBeenCalledWith(files)
})
