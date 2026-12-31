import { win32 as path } from 'node:path'
import { machine, release } from 'node:os'
import { mkdir, rmdir } from 'node:fs/promises'
import type { WindowsDrive, WindowsSetupAction, WindowsSetupFailure, WindowsSetupState, WindowsSetupStep } from '../../shared/windows'
import { ArchiveMismatch, type ArchiveDescription, type WslArchive } from './wslArchive'
import type { WslHost } from './wslHost'

type Disk = Pick<WindowsDrive, 'letter' | 'freeBytes'>
type Host = Pick<WslHost, 'target' | 'distribution' | 'powershell' | 'command' | 'run' | 'import'>
function failureDetail(error: unknown) {
  const { stdout, stderr } = (error ?? {}) as { stdout?: string; stderr?: string }
  return [stdout, stderr].filter(Boolean).join('\n').trim() || String(error)
}

const GB = 1_000_000_000
const runOnce = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce'
const sequence: WindowsSetupStep[] = ['wsl', 'download', 'setUp', 'start']
const diskSpace = (description: ArchiveDescription) => description.unpackedBytes + Math.ceil(description.unpackedBytes / 10)
const initial = (): WindowsSetupState => ({
  step: 'check', status: 'running', failure: null, drive: null, drives: [], freshlySetUp: false,
  steps: { wsl: 'waiting', download: 'waiting', setUp: 'waiting', start: 'waiting' },
  progress: { doneBytes: 0, totalBytes: 0 },
})

// `folder`: where the data would go on this drive. `missingBytes`: what of the archive the drive doesn't hold yet;
// what it holds needs no more space.
export function setupDrives(disks: (Disk & { folder: string; missingBytes: number })[], description: ArchiveDescription): WindowsDrive[] {
  return disks.map(({ letter, folder, freeBytes, missingBytes }): WindowsDrive => {
    const left = freeBytes - diskSpace(description) - missingBytes
    const reason = left < 0 ? 'NOT_ENOUGH_SPACE' : letter === 'C' && left < 10 * GB ? 'C_WOULD_KEEP_LESS_THAN_10_GB' : undefined
    return { letter, folder, freeBytes, fits: !reason, ...(reason && { reason }) }
  }).sort((a, b) => Number(a.letter === 'C') - Number(b.letter === 'C') || b.freeBytes - a.freeBytes)
}

/** The first-start state machine ends at import. Only the composition starts the server. */
export class WindowsSetup {
  private state = initial()
  private description?: ArchiveDescription
  private pending?: Promise<void>
  private finish!: () => void
  private readonly installed = new Promise<void>(resolve => { this.finish = resolve })
  private readonly resumed = process.argv.find(arg => /^--resume-wsl=[A-Z]$/.test(arg))?.slice(-1)

  constructor(private readonly host: Host, private readonly archive: Pick<WslArchive, 'describe' | 'missingBytes' | 'fetch' | 'remove'>,
    private readonly publish: (state: WindowsSetupState) => void, private readonly log: (message: string) => void,
    private readonly system = { machine, release }, private readonly disk = { mkdir, rmdir }) {}

  snapshot() { return this.state }

  private send(patch: Partial<WindowsSetupState>) {
    this.state = { ...this.state, ...patch }
    this.publish(this.state)
    return this.state
  }

  private enter(step: WindowsSetupStep) {
    const steps = { ...this.state.steps }
    for (const id of sequence) steps[id] = id === step ? 'running' : sequence.indexOf(id) < sequence.indexOf(step) ? 'done' : 'waiting'
    this.send({ step, steps, status: 'running', failure: null })
  }

  private fail(code: WindowsSetupFailure, detail = '') {
    this.send({ status: code === 'RESTART_PENDING' || code === 'NO_DRIVE_FITS' ? 'needsUser' : 'failed', failure: { code, detail } })
  }

  private schedule(work: () => Promise<void>) {
    if (this.pending) return
    this.pending = work().catch(error => {
      const code = error instanceof ArchiveMismatch ? 'ARCHIVE_MISMATCH'
        : this.state.step === 'wsl' ? 'WSL_PROMPT_REFUSED' : this.state.step === 'setUp' ? 'IMPORT_FAILED' : 'DOWNLOAD_FAILED'
      if (this.state.step === 'check') this.enter('download')
      this.fail(code, failureDetail(error))
    }).finally(() => { this.pending = undefined })
  }

  ensureSetUp() {
    this.schedule(() => this.check())
    return this.installed
  }

  private async disks(): Promise<Disk[]> {
    const raw = await this.host.powershell(
      "ConvertTo-Json -Compress -InputObject @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | ForEach-Object { @{ letter=$_.DeviceID.Substring(0,1); freeBytes=$_.FreeSpace } })")
    return (JSON.parse(raw) as Disk[]).filter(d => /^[A-Z]$/.test(d.letter) && Number.isSafeInteger(d.freeBytes))
  }

  private downloads(drive: string) {
    return path.join(this.host.target.directory(drive), 'downloads')
  }

  // The drives setup may use, each with what of the archive it still misses.
  private async candidates(disks: Disk[], description: ArchiveDescription) {
    const only = this.host.target.drive
    return Promise.all(disks.filter(d => !only || d.letter === only).map(async d => ({
      ...d, folder: this.host.target.directory(d.letter),
      missingBytes: await this.archive.missingBytes(this.downloads(d.letter), description),
    })))
  }

  private query(read: () => string): string {
    try { return read()?.trim() ?? '' } catch { return '' }
  }

  private async check() {
    const chosen = this.state.drive ?? this.resumed
    this.send({ ...initial(), resumed: Boolean(this.resumed) })
    if (await this.host.distribution()) {
      this.enter('start')
      this.finish()
      return
    }
    const build = this.query(this.system.release).split('.')[2]
    if (build && Number(build) < 22000) return this.fail('WINDOWS_TOO_OLD')
    const cpu = this.query(this.system.machine)
    if (cpu && cpu !== 'x86_64') return this.fail('NOT_X64')
    const virtual = await this.host.powershell(
      'if ((Get-CimInstance Win32_ComputerSystem).HypervisorPresent) { $true } else { (Get-CimInstance Win32_Processor | Select-Object -First 1).VirtualizationFirmwareEnabled }'
    ).catch(() => '')
    if (virtual === 'False') return this.fail('VIRTUALIZATION_OFF')
    this.description = await this.archive.describe()
    const disks = await this.disks()
    const candidates = await this.candidates(disks, this.description)
    const drives = setupDrives(candidates, this.description)
    const drive = this.preselect(drives, candidates, chosen, this.description.bytes)
    this.send({ drive, drives, progress: { totalBytes: this.description.bytes, doneBytes: 0 } })
    if (!drive) return this.fail('NO_DRIVE_FITS')
    if (!this.safeSystemDisk(disks, 0)) { this.enter('setUp'); return this.fail('C_BELOW_5_GB') }
    this.enter('wsl')
    const on = await this.host.command(['--status']).then(() => true, () => false)
    if (!on && await this.host.run('reg.exe', ['query', runOnce, '/v', this.host.target.name + 'Setup']).then(() => true, () => false)) {
      return this.fail('RESTART_PENDING')
    }
    this.send({ status: 'needsUser', steps: { ...this.state.steps, wsl: on ? 'done' : 'running' } })
  }

  // The drive already chosen; else the one that holds most of an unfinished download; else the drive the person
  // installed onto; else the first that fits. Each only if it fits.
  private preselect(drives: WindowsDrive[], candidates: { letter: string; missingBytes: number }[],
    chosen: string | undefined, total: number) {
    const fitting = drives.filter(d => d.fits)
    const fit = (letter: string | null | undefined) => fitting.find(d => d.letter === letter)
    const missing = (drive: WindowsDrive) => candidates.find(c => c.letter === drive.letter)!.missingBytes
    const holding = fitting.filter(d => missing(d) < total).sort((a, b) => missing(a) - missing(b))[0]
    return (fit(chosen) ?? holding ?? fit(this.host.target.installDrive) ?? fitting[0])?.letter ?? null
  }

  private safeSystemDisk(disks: Disk[], growth: number) {
    return (disks.find(d => d.letter === 'C')?.freeBytes ?? 0) - growth >= 5 * GB
  }

  private async rememberRestart() {
    await this.host.run('reg.exe', ['add', runOnce, '/v', this.host.target.name + 'Setup', '/t', 'REG_SZ',
      '/d', '"' + process.execPath + '" --resume-wsl=' + this.state.drive + this.host.target.resume, '/f'])
  }

  async chooseDrive(letter: string) {
    if (this.state.step !== 'wsl' || this.state.status !== 'needsUser' || !this.state.drives.some(d => d.letter === letter && d.fits)) return this.state
    this.send({ drive: letter })
    if (this.state.failure?.code === 'RESTART_PENDING') await this.rememberRestart()
    return this.state
  }

  // A refused restart keeps the restart pending: the screen says so, and Restart now tries again.
  private async restartWindows() {
    try { await this.host.run('shutdown.exe', ['/r', '/t', '0']) }
    catch (error) {
      const detail = failureDetail(error)
      this.log(`Windows did not restart: ${detail}`)
      this.fail('RESTART_PENDING', detail)
    }
  }

  async act(action: WindowsSetupAction) {
    const { step, status, failure } = this.state
    if (action === 'restartNow') {
      if (failure?.code !== 'RESTART_PENDING') this.log('Ignored restartNow: no pending Windows restart')
      else await this.restartWindows()
    } else if (action === 'turnOnWsl' && step === 'wsl' && status === 'needsUser' && !failure) {
      this.schedule(() => this.proceed())
    } else if ((action === 'checkAgain' && failure && ['NO_DRIVE_FITS', 'WINDOWS_TOO_OLD', 'VIRTUALIZATION_OFF'].includes(failure.code))
      || (action === 'tryAgain' && status === 'failed' && failure?.code !== 'NOT_X64')) {
      this.schedule(() => this.check())
    }
    return this.state
  }

  private async proceed() {
    this.send({ status: 'running' })
    if (this.state.steps.wsl !== 'done') {
      await this.host.powershell(String.raw`
        $result = Start-Process -FilePath "$env:SystemRoot\System32\wsl.exe" -Verb RunAs -ArgumentList '--install','--no-distribution' -Wait -PassThru
        if ($result.ExitCode -notin 0,3010) { throw "WSL install: $($result.ExitCode)" }`, 15 * 60_000)
      await this.rememberRestart()
      return this.fail('RESTART_PENDING')
    }
    const drive = this.state.drive!
    const description = this.description!
    const dir = this.host.target.directory(drive)
    const before = await this.disks()
    if (!this.safeSystemDisk(before, 0)) { this.enter('setUp'); return this.fail('C_BELOW_5_GB') }
    const drives = setupDrives(await this.candidates(before, description), description)
    if (!drives.some(d => d.letter === drive && d.fits)) {
      this.send({ drives })
      return this.fail('NO_DRIVE_FITS')
    }
    this.enter('download')
    const file = await this.archive.fetch(this.downloads(drive), description, doneBytes => {
      if (doneBytes === description.bytes || doneBytes - this.state.progress.doneBytes >= 1_000_000) {
        this.send({ progress: { doneBytes, totalBytes: description.bytes } })
      }
    })
    this.enter('setUp')
    const disks = await this.disks()
    if (!this.safeSystemDisk(disks, drive === 'C' ? diskSpace(description) : 0)) return this.fail('C_BELOW_5_GB')
    if ((disks.find(d => d.letter === drive)?.freeBytes ?? 0) < diskSpace(description) + (drive === 'C' ? 10 * GB : 0)) return this.fail('NO_DRIVE_FITS')
    const target = path.join(dir, 'Linux')
    const created = await this.disk.mkdir(target, { recursive: true })
    try { await this.host.import(target, file) }
    catch (error) {
      if (created) await this.disk.rmdir(target).catch(() => {})
      throw error
    }
    await this.archive.remove(file).catch(error => this.log(String(error)))
    this.send({ freshlySetUp: true })
    this.enter('start')
    this.finish()
  }

  retryStart() { this.enter('start') }
  started() { this.send({ step: 'ready', status: 'done', failure: null, steps: { ...this.state.steps, start: 'done' } }) }
  startFailed(error: unknown) { this.fail('START_FAILED', failureDetail(error)) }
}
