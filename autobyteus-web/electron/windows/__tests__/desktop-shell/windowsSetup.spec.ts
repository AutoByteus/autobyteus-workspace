import { setImmediate } from 'node:timers/promises'
import { it, expect, vi } from 'vitest'
import { ArchiveMismatch } from '../../wslArchive'
import { windowsDistribution } from '../../../launch-profile/windowsDistribution'
import { WindowsSetup, setupDrives } from '../../windowsSetup'

const GB = 1e9
const disks = (c = 30, d = 14) => [{ letter: 'C', freeBytes: c * GB }, { letter: 'D', freeBytes: d * GB }]
const nothingHeld = (list: { letter: string; freeBytes: number }[]) =>
  list.map(d => ({ ...d, folder: d.letter + ':\\AutoByteus', missingBytes: GB }))
const description = { version: '1.5.17', format: 'tar.gz', bytes: GB, unpackedBytes: 5 * GB, sha256: '0'.repeat(64), parts: [] } as const
// A program that is not in an `App` folder names no install folder: every drive gets X:\AutoByteus.
const program = 'C:\\Programs\\AutoByteus'
function fixture() {
  const system = { machine: vi.fn(() => 'x86_64'), release: vi.fn(() => '10.0.22000') }
  const disk = { mkdir: vi.fn().mockResolvedValue('D:\\AutoByteus\\Linux'), rmdir: vi.fn().mockResolvedValue(undefined) }
  const host = {
    target: windowsDistribution({ name: 'production' } as any, program),
    distribution: vi.fn().mockResolvedValue(null),
    powershell: vi.fn(async (script: string) => script.includes('Win32_Computer') ? 'True' : JSON.stringify(disks())),
    command: vi.fn().mockResolvedValue(''),
    run: vi.fn(async (_exe: string, args: string[]) => { if (args[0] === 'query') throw new Error('not set'); return '' }),
    import: vi.fn().mockResolvedValue(''),
  }
  const archive = {
    describe: vi.fn().mockResolvedValue(description),
    missingBytes: vi.fn(async (_folder: string, _item: unknown) => GB),
    fetch: vi.fn(async (_dir, _item, progress) => { progress(GB); return 'checked' }),
    remove: vi.fn().mockResolvedValue(undefined),
  }
  const publish = vi.fn(), log = vi.fn()
  const setup = new WindowsSetup(host, archive, publish, log, system, disk)
  const open = async () => { void setup.ensureSetUp(); await setImmediate() }
  const proceed = async () => { await setup.act('turnOnWsl'); await setImmediate() }
  return { setup, disk, host, archive, system, publish, log, open, proceed }
}

it('prefers another drive and keeps 10 GB on C, counting the unpacked disk, 10% and the download', () => {
  expect(setupDrives(nothingHeld(disks(16.5, 6.5)), description as any))
    .toMatchObject([{ letter: 'D', fits: true }, { letter: 'C', fits: true }])
  expect(setupDrives(nothingHeld(disks(16.499, 6.499)), description as any)).toMatchObject([
    { reason: 'NOT_ENOUGH_SPACE' }, { reason: 'C_WOULD_KEEP_LESS_THAN_10_GB' },
  ])
})

// After a restart of the app no drive is chosen; what each drive still misses decides.
function held(missing: Record<string, number>, free: Record<string, number>) {
  const made = fixture()
  made.host.powershell.mockImplementation(async (script: string) => script.includes('Win32_Computer') ? 'True'
    : JSON.stringify(Object.entries(free).map(([letter, gb]) => ({ letter, freeBytes: gb * GB }))))
  made.archive.missingBytes.mockImplementation(async (folder: string) => (missing[folder[0]] ?? 1) * GB)
  return made
}

it.each([
  ['C: holds the download although D: fits', { C: 0.2 }, { C: 30, D: 14 }, 'C'],
  ['the smaller of two data drives holds it', { D: 0.2 }, { C: 30, D: 14, E: 14.1 }, 'D'],
  ['one drive holds more of it than another', { D: 0.8, E: 0.3 }, { C: 30, D: 14, E: 12 }, 'E'],
  ['the rest just fits where the whole would not', { D: 0.1 }, { C: 30, D: 5.6, E: 14 }, 'D'],
  ['the drive that holds it no longer fits', { D: 0.2 }, { C: 30, D: 5, E: 14 }, 'E'],
])('preselects the right drive when %s', async (_name, missing, free, drive) => {
  const { setup, open, proceed, archive } = held(missing, free)
  await open()
  expect(setup.snapshot()).toMatchObject({ drive, failure: null })
  await proceed()
  expect(archive.fetch.mock.calls[0][0]).toBe(drive + ':\\AutoByteus\\downloads')
  expect(setup.snapshot()).toMatchObject({ step: 'start', drive })
})

// 1049: the program is in `App` inside the folder the person chose.
it.each([
  ['it fits, although another data drive has more room', 'D:\\Apps\\AutoByteus', {}, { C: 30, D: 14, E: 20 }, 'D', 'D:\\Apps\\AutoByteus'],
  ['it is C:, although a data drive fits', 'C:\\Users\\me\\AutoByteus', {}, { C: 30, D: 14 }, 'C', 'C:\\Users\\me\\AutoByteus'],
  ['it has no room, so another drive takes it', 'D:\\Apps\\AutoByteus', {}, { C: 30, D: 5, E: 14 }, 'E', 'E:\\AutoByteus'],
  ['another drive holds an unfinished download', 'D:\\Apps\\AutoByteus', { E: 0.2 }, { C: 30, D: 14, E: 14 }, 'E', 'E:\\AutoByteus'],
])('proposes the drive the person installed onto when %s', async (_name, installed, missing, free, drive, folder) => {
  const { setup, host, archive, open, proceed } = held(missing, free)
  host.target = windowsDistribution({ name: 'production' } as any, installed + '\\App')
  await open()
  expect(setup.snapshot()).toMatchObject({ drive, failure: null })
  expect(setup.snapshot().drives.find(d => d.letter === drive)?.folder).toBe(folder)
  await proceed()
  expect(archive.fetch.mock.calls[0][0]).toBe(folder + '\\downloads')
  expect(host.import.mock.calls[0][0]).toBe(folder + '\\Linux')
})

it('names the folder of every drive: the install folder on its own drive, X:\\AutoByteus on the others', async () => {
  const { setup, host, open } = fixture()
  host.target = windowsDistribution({ name: 'production' } as any, 'D:\\Apps\\AutoByteus\\App')
  await open()
  expect(setup.snapshot().drives.map(d => d.folder)).toEqual(['D:\\Apps\\AutoByteus', 'C:\\AutoByteus'])
})

it('lists no drive as fitting when none has room for what is missing', async () => {
  const { setup, open, archive } = held({ D: 0.2 }, { C: 14, D: 5 })
  await open()
  expect(setup.snapshot()).toMatchObject({ drive: null, failure: { code: 'NO_DRIVE_FITS' } })
  expect(archive.fetch).not.toHaveBeenCalled()
})

it('keeps the chosen drive for Try again although another drive holds bytes', async () => {
  const { setup, open, proceed, archive } = held({ D: 0.2 }, { C: 30, D: 14 })
  await open()
  await setup.chooseDrive('C')
  archive.fetch.mockRejectedValueOnce(new Error('network'))
  await proceed()
  await setup.act('tryAgain'); await setImmediate()
  expect(setup.snapshot()).toMatchObject({ step: 'wsl', drive: 'C' })
})

it('existing disk bypasses the whole first-start sequence', async () => {
  const { setup, host, archive } = fixture()
  host.distribution.mockResolvedValue({ drive: 'D', diskBytes: GB })
  await setup.ensureSetUp()
  expect(setup.snapshot()).toMatchObject({ step: 'start', freshlySetUp: false, drives: [] })
  expect(host.powershell).not.toHaveBeenCalled()
  expect(archive.describe).not.toHaveBeenCalled()
})

it.each(['WINDOWS_TOO_OLD', 'NOT_X64', 'VIRTUALIZATION_OFF'])('blocks %s before any download or change', async code => {
  const { system, setup, host, archive, open, proceed, disk } = fixture()
  if (code === 'NOT_X64') system.machine.mockReturnValueOnce('arm64')
  if (code === 'WINDOWS_TOO_OLD') system.release.mockReturnValueOnce('10.0.21999')
  if (code === 'VIRTUALIZATION_OFF') host.powershell.mockResolvedValueOnce('False')
  await open()
  await proceed()
  expect(setup.snapshot()).toMatchObject({ step: 'check', failure: { code } })
  expect(archive.describe).not.toHaveBeenCalled()
  expect(host.command).not.toHaveBeenCalled()
  expect(host.run).not.toHaveBeenCalled()
  expect(disk.mkdir).not.toHaveBeenCalled()
  if (code !== 'NOT_X64') {
    await setup.act('checkAgain'); await setImmediate()
    expect(setup.snapshot().step).toBe('wsl')
  }
})

it('permits unanswered queries, locks the drive, imports once and removes the checked bytes before starting', async () => {
  const { setup, system, host, archive, open, proceed } = fixture()
  system.machine.mockReturnValueOnce('')
  system.release.mockReturnValueOnce('unknown')
  host.powershell.mockRejectedValueOnce(new Error('CIM unavailable'))
  await open()
  expect(setup.snapshot()).toMatchObject({ step: 'wsl', drive: 'D', steps: { wsl: 'done' } })
  await setup.chooseDrive('C')
  await Promise.all([proceed(), proceed()])
  await setup.chooseDrive('D')
  expect(host.import).toHaveBeenCalledExactlyOnceWith('C:\\AutoByteus\\Linux', 'checked')
  expect(archive.remove).toHaveBeenCalledExactlyOnceWith('checked')
  expect(setup.snapshot()).toMatchObject({ drive: 'C', step: 'start', freshlySetUp: true, progress: { doneBytes: GB } })
  setup.startFailed(new Error('startup reason'))
  expect(setup.snapshot().failure).toMatchObject({ code: 'START_FAILED', detail: expect.stringContaining('startup reason') })
  setup.retryStart()
  setup.started()
  expect(setup.snapshot()).toMatchObject({ step: 'ready', status: 'done', failure: null, freshlySetUp: true })
})

it('WSL off: only the install is elevated, Later keeps RunOnce; only Restart now while pending invokes shutdown', async () => {
  const { setup, host, archive, log, open, proceed } = fixture()
  host.command.mockRejectedValueOnce(new Error('WSL off'))
  await open()
  await setup.act('restartNow')
  expect(log).toHaveBeenCalledOnce()
  await proceed()
  expect(host.powershell).toHaveBeenCalledWith(expect.stringMatching(/RunAs.*--install.*--no-distribution/), expect.any(Number))
  expect(setup.snapshot().failure?.code).toBe('RESTART_PENDING')
  expect(host.run.mock.calls.at(-1)?.[1]).toContainEqual(expect.stringContaining('--resume-wsl=D'))
  await setup.act('later')
  expect(host.run.mock.calls.map(([name, args]) => [name, args[0]])).toEqual([['reg.exe', 'query'], ['reg.exe', 'add']])
  expect(archive.fetch).not.toHaveBeenCalled()
  await setup.act('restartNow')
  expect(host.run.mock.calls.at(-1)).toEqual(['shutdown.exe', ['/r', '/t', '0']])
})

it('a refused restart stays pending with the error text, and Restart now tries again (FU-792-14)', async () => {
  const { setup, host, log, publish, open, proceed } = fixture()
  host.command.mockRejectedValueOnce(new Error('WSL off'))
  await open()
  await proceed()
  const refused = 'The system could not find the environment option that was entered.(203)'
  host.run.mockRejectedValueOnce(Object.assign(new Error('Command failed'), { stdout: '', stderr: refused + '\r\n' }))
  await expect(setup.act('restartNow')).resolves.toMatchObject({
    step: 'wsl', status: 'needsUser', failure: { code: 'RESTART_PENDING', detail: refused },
  })
  expect(publish.mock.calls.at(-1)?.[0].failure).toEqual({ code: 'RESTART_PENDING', detail: refused })
  expect(log).toHaveBeenCalledWith(expect.stringContaining(refused))
  await setup.act('restartNow')
  expect(host.run.mock.calls.filter(([name]) => name === 'shutdown.exe')).toHaveLength(2)
})

it('resumes on the saved drive if it still fits', async () => {
  process.argv.push('--resume-wsl=C')
  try {
    const { setup, open, proceed } = fixture()
    await open(); await proceed()
    expect(setup.snapshot()).toMatchObject({ step: 'start', drive: 'C' })
  } finally { process.argv.pop() }
})

it('turn-on refused never registers RunOnce or downloads', async () => {
  const { setup, host, archive, open, proceed } = fixture()
  host.command.mockRejectedValueOnce(new Error('WSL off'))
  await open()
  host.powershell.mockRejectedValueOnce(new Error('declined'))
  await proceed()
  expect(setup.snapshot().failure?.code).toBe('WSL_PROMPT_REFUSED')
  expect(host.run).toHaveBeenCalledTimes(1)
  expect(archive.fetch).not.toHaveBeenCalled()
})

it.each(['NO_DRIVE_FITS', 'C_BELOW_5_GB', 'ARCHIVE_MISMATCH', 'DOWNLOAD_FAILED', 'IMPORT_FAILED'])('stops at %s and permits retry', async code => {
  const { setup, host, archive, open, proceed, disk } = fixture()
  if (code === 'NO_DRIVE_FITS') host.powershell.mockResolvedValueOnce('True').mockResolvedValueOnce(JSON.stringify(disks(12, 4)))
  await open()
  if (code === 'C_BELOW_5_GB') host.powershell.mockResolvedValueOnce(JSON.stringify(disks())).mockResolvedValueOnce(JSON.stringify(disks(4)))
  if (code === 'ARCHIVE_MISMATCH') archive.fetch.mockRejectedValueOnce(new ArchiveMismatch('checksum'))
  if (code === 'DOWNLOAD_FAILED') archive.fetch.mockRejectedValueOnce(new Error('network'))
  if (code === 'IMPORT_FAILED') host.import.mockRejectedValueOnce({ stdout: 'HCS_E_HYPERV_NOT_INSTALLED 0x80370102' })
  await proceed()
  expect(setup.snapshot().failure?.code).toBe(code)
  if (code === 'IMPORT_FAILED') {
    expect(setup.snapshot().failure?.detail).toContain('0x80370102')
    expect(disk.rmdir).toHaveBeenCalledWith('D:\\AutoByteus\\Linux')
  } else expect(host.import).not.toHaveBeenCalled()
  await setup.act(code === 'NO_DRIVE_FITS' ? 'checkAgain' : 'tryAgain')
  await setImmediate()
  await proceed()
  expect(setup.snapshot().freshlySetUp).toBe(true)
})

it('limits the test profile to its root drive and keeps the archive and import under that root', async () => {
  const { setup, host, open, proceed, archive } = fixture()
  const root = 'D:\\autobyteus-test\\run'
  host.target = windowsDistribution({ name: 'e2e', paths: { root }, clientEndpoint: { port: 34567 } } as any, program)
  await open()
  expect(setup.snapshot().drives.map(d => d.letter)).toEqual(['D'])
  await setup.chooseDrive('C')
  await proceed()
  const base = root + '\\' + host.target.name
  expect(archive.fetch.mock.calls[0][0]).toBe(base + '\\downloads')
  expect(new Set(archive.missingBytes.mock.calls.map(([folder]) => folder))).toEqual(new Set([base + '\\downloads']))
  expect(host.import.mock.calls[0][0]).toBe(base + '\\Linux')
})
