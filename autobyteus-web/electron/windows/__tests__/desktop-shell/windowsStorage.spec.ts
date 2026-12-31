import { createHash } from 'node:crypto'
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { it, expect, vi, afterEach, beforeEach } from 'vitest'
import { WslArchive, parseArchive, ArchiveMismatch } from '../../wslArchive'
import { WindowsSharedFolders, refusal } from '../../windowsSharedFolders'
import { linuxPathOf, windowsPathOf, linuxPathFor } from '../../windowsPaths'

let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'storage-792-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

const version = '1.5.17-beta.5'
const digest = (s: string) => ({ bytes: Buffer.byteLength(s), sha256: createHash('sha256').update(s).digest('hex') })
const part = (n: number) => 'autobyteus-wsl-' + version + '-x64.tar.gz.00' + n
const item = {
  ...digest('firstsecond'), version, format: 'tar.gz' as const, unpackedBytes: 123,
  parts: [{ ...digest('first'), file: part(1) }, { ...digest('second'), file: part(2) }],
}
it('pins the version, part order, lengths, checksums and safe filenames of the C-W1 manifest', () => {
  expect(parseArchive(item, version)).toEqual(item)
  for (const bad of [{ version: '1.5.17' }, { sha256: 'bad' }, { bytes: 42 }, { unpackedBytes: 0 },
    { parts: item.parts.slice().reverse() }, { parts: [{ ...item.parts[0], file: '../other' }, item.parts[1]] }]) {
    expect(() => parseArchive({ ...item, ...bad }, version)).toThrow(ArchiveMismatch)
  }
})
// A stand-in for ReleaseFiles (releaseFiles.spec.ts): each request is answered with the next chunks,
// and an Error among them is a connection that fails there.
function sources(...answers: (string | Error)[][]) {
  return {
    json: async <T>(_name: string, parse: (raw: unknown) => T) => parse(item),
    wrongBytes: vi.fn(),
    bytes: vi.fn(async function* (_name: string, _start: number, _total: number) {
      for (const chunk of answers.shift()!) {
        if (chunk instanceof Error) throw chunk
        yield Buffer.from(chunk)
      }
    }),
  }
}
const archiveFile = () => join(dir, 'autobyteus-wsl-' + version + '-x64.tar.gz')

it('refuses a wrong part, cuts only that part and independently checks the complete archive', async () => {
  const files = sources(['first'], ['damage'], ['second'])
  const archive = new WslArchive(version, files)
  const manifest = await archive.describe()
  const progress = vi.fn()
  await expect(archive.fetch(dir, manifest, progress)).rejects.toThrow(ArchiveMismatch)
  expect(await readFile(archiveFile(), 'utf8')).toBe('first')
  expect(files.wrongBytes).toHaveBeenCalledExactlyOnceWith(part(2))
  const file = await archive.fetch(dir, manifest, progress)
  expect(files.bytes.mock.calls).toEqual([[part(1), 0, 5], [part(2), 0, 6], [part(2), 0, 6]])
  expect(await readFile(file, 'utf8')).toBe('firstsecond')
  expect(progress).toHaveBeenLastCalledWith(11)
  await expect(archive.fetch(dir, { ...manifest, sha256: 'a'.repeat(64) }, progress)).rejects.toThrow(/Joined/)
  await archive.remove(file)
  await expect(readFile(file)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('goes on inside a part and keeps what arrived when the connection fails', async () => {
  const files = sources(['first'], ['se', new Error('network')], ['con', 'd'])
  const archive = new WslArchive(version, files)
  expect(await archive.missingBytes(dir, item)).toBe(11)
  await expect(archive.fetch(dir, item, () => {})).rejects.toThrow('network')
  expect(await readFile(archiveFile(), 'utf8')).toBe('firstse')
  expect(await archive.missingBytes(dir, item)).toBe(4)
  const progress = vi.fn()
  expect(await readFile(await archive.fetch(dir, item, progress), 'utf8')).toBe('firstsecond')
  expect(files.bytes.mock.calls.at(-1)).toEqual([part(2), 2, 6])
  expect(progress.mock.calls.map(([bytes]) => bytes)).toEqual([5, 7, 10, 11])
  expect(files.wrongBytes).not.toHaveBeenCalled()
})

it('cuts a part from before once the rest proves it wrong', async () => {
  await writeFile(archiveFile(), 'firstBR')
  const files = sources(['cond'])
  await expect(new WslArchive(version, files).fetch(dir, item, () => {})).rejects.toThrow(ArchiveMismatch)
  expect(await readFile(archiveFile(), 'utf8')).toBe('first')
  expect(files.wrongBytes).toHaveBeenCalledExactlyOnceWith(part(2))
})

it('replaces a stale archive tail at the verified offset across multiple chunks', async () => {
  const file = archiveFile()
  await writeFile(file, 'firstBROKENstale')
  const files = sources(['se', 'cond'])
  const progress = vi.fn()
  const archive = new WslArchive(version, files)
  expect(await archive.missingBytes(dir, item)).toBe(0) // by size; the hashes decide
  expect(await archive.fetch(dir, item, progress)).toBe(file)
  expect(files.bytes).toHaveBeenCalledExactlyOnceWith(part(2), 0, 6)
  expect(progress.mock.calls.map(([bytes]) => bytes)).toEqual([5, 5, 7, 11])
  expect(await readFile(file, 'utf8')).toBe('firstsecond')
})

const profile = 'C:\\Users\\Owner'
const places = { profile, local: profile + '\\AppData\\Local', roaming: profile + '\\AppData\\Roaming' }
const root = profile + '\\AutoByteus-Shared'
const rootArgs = ['--share', 'rw', root, '/home/vncuser/AutoByteus-Shared']
const folder = { windowsPath: 'D:\\Tax 2025 & 财务', writable: false }
const linuxPath = '/mnt/d/Tax 2025 & 财务'

it.each([
  ['C:\\', 'PROFILE_OR_ROOT'], [profile, 'PROFILE_OR_ROOT'], ['C:\\Users', 'PROFILE_OR_ROOT'],
  ['C:\\Windows\\System32', 'SYSTEM_FOLDER'], ['c:\\PROGRAM FILES (x86)', 'SYSTEM_FOLDER'],
  ['C:\\ProgramData', 'SYSTEM_FOLDER'], [places.local, 'APP_DATA'], [places.roaming + '\\Code', 'APP_DATA'],
  ['D:\\AutoByteus\\Linux', 'OURS'], [root, 'ALREADY_SHARED'], [root + '\\sub', 'OVERLAPS_SHARED'],
  ['D:\\.ssh\\keys', 'CREDENTIALS'], ['D:\\Some\\.AutoByteus-test', 'CREDENTIALS'], ['D:\\.aws', 'CREDENTIALS'],
  ['D:\\code\\..\\Windows', 'NOT_A_FOLDER'], ['\\\\other\\c$', 'NOT_A_FOLDER'], ['D:\\code ', 'NOT_A_FOLDER'],
  [folder.windowsPath.toLowerCase(), 'ALREADY_SHARED'], ['D:\\Code', 'OVERLAPS_SHARED'],
])('refuses %s', (value, code) => {
  expect(refusal(value, [folder, { ...folder, windowsPath: 'D:\\Code\\one' }], places, 'D:\\AutoByteus')).toBe(code)
})

it('round trips drive paths and the fixed home share; the picker only returns granted descendants', () => {
  expect(linuxPathOf(folder.windowsPath, profile)).toBe(linuxPath)
  expect(windowsPathOf(linuxPath, profile)).toBe(folder.windowsPath)
  expect(linuxPathFor(root + '\\sub', [], profile)).toBe(rootArgs[3] + '/sub')
  expect(windowsPathOf(rootArgs[3], profile)).toBe(root)
  expect(linuxPathFor(folder.windowsPath.toLowerCase() + '\\One', [folder], profile)).toBe(linuxPath + '/One')
  expect(linuxPathFor(folder.windowsPath + ' extra', [folder], profile)).toBeNull()
  expect(linuxPathFor(folder.windowsPath + '\\..\\private', [folder], profile)).toBeNull()
  for (const path of ['/etc/passwd', '/mnt/d/../secret', '/mnt/wsl', '/mnt/c/Users/Owner/AutoByteus-Shared']) {
    expect(windowsPathOf(path, profile)).toBeNull()
  }
})
const data = 'D:\\Apps\\AutoByteus'
function service() {
  const asRoot = vi.fn().mockResolvedValue('{"lazy":true}')
  const distribution = vi.fn().mockResolvedValue({ drive: 'D', folder: data, diskBytes: 1 })
  const log = vi.fn(), inspect = vi.fn().mockResolvedValue(null)
  const folders = new WindowsSharedFolders(dir, places, { asRoot, distribution }, log, inspect, vi.fn())
  return { folders, asRoot, distribution, log, inspect }
}

it('refuses the folder with the data, everything in it and everything around it (AC-012)', async () => {
  const { folders } = service()
  for (const windowsPath of ['D:\\Apps', 'd:\\apps\\autobyteus', data + '\\Linux']) {
    expect(await folders.pick(windowsPath)).toEqual({ outcome: 'refused', code: 'OURS', windowsPath })
  }
  for (const windowsPath of ['D:\\Work', data + ' copy', 'E:\\Apps']) {
    expect(await folders.pick(windowsPath)).toMatchObject({ outcome: 'picked' })
  }
})
it('grants nothing when it cannot read where the data is; removing and starting do not depend on it', async () => {
  const { folders, distribution } = service()
  await folders.pick(folder.windowsPath)
  await folders.record(folder)
  await folders.pick('D:\\Work')
  distribution.mockRejectedValue(new Error('registration unreadable'))
  await expect(folders.record({ windowsPath: 'D:\\Work', writable: true })).rejects.toThrow('registration unreadable')
  await expect(folders.pick('D:\\Other')).rejects.toThrow('registration unreadable')
  expect(await folders.shareArguments()).toEqual([...rootArgs, '--share', 'ro', folder.windowsPath, linuxPath])
  await folders.record({ windowsPath: folder.windowsPath, remove: true })
  expect(await folders.list()).toEqual([])
})
it('missing and unreadable mean only AutoByteus-Shared; opening never rewrites an unreadable record', async () => {
  const { folders, log } = service()
  const path = join(dir, 'windows-shared-folders.json')
  expect(await folders.shareArguments()).toEqual(rootArgs)
  expect(log).not.toHaveBeenCalled()
  for (const bytes of ['{', '{"folders":[{"windowsPath":"C:\\\\Windows","writable":true}]}']) {
    await writeFile(path, bytes)
    expect(await folders.shareArguments()).toEqual(rootArgs)
    expect(await readFile(path, 'utf8')).toBe(bytes)
    await expect(folders.list()).rejects.toThrow()
  }
  expect(log).toHaveBeenCalled()
})
it('never mounts an unsolicited path, uses separate argv and only restores recorded access at the next start', async () => {
  const { folders, asRoot, inspect } = service()
  await expect(folders.mount(folder)).rejects.toThrow(/not picked/)
  await expect(folders.record(folder)).rejects.toThrow(/not picked/)
  expect(await folders.pick(folder.windowsPath)).toMatchObject({ outcome: 'picked', linuxPath })
  await folders.mount(folder)
  const args = ['--share', 'ro', folder.windowsPath, linuxPath]
  expect(asRoot).toHaveBeenCalledWith(args)
  expect(await service().folders.shareArguments()).toEqual(rootArgs)
  await folders.record(folder)
  expect(await service().folders.shareArguments()).toEqual([...rootArgs, ...args])
  expect(await folders.list()).toEqual([{ ...folder, linuxPath }])
  expect(await folders.visibleFolders()).toEqual([
    { implicit: true, windowsPath: root, linuxPath: rootArgs[3], writable: true }, { ...folder, linuxPath },
  ])
  inspect.mockResolvedValueOnce('NOT_A_FOLDER')
  expect(await folders.shareArguments()).toEqual(rootArgs)
  await folders.record({ windowsPath: folder.windowsPath, remove: true })
  expect(await service().folders.shareArguments()).toEqual(rootArgs)
  await folders.record(folder)
  expect(await service().folders.shareArguments()).toEqual([...rootArgs, ...args])
  await folders.record({ windowsPath: folder.windowsPath, remove: true })
  expect(await folders.unmount(folder.windowsPath)).toEqual({ lazy: true })
  expect(asRoot).toHaveBeenLastCalledWith(['--unshare', linuxPath])
  await expect(folders.record(folder)).rejects.toThrow('not picked')
})
