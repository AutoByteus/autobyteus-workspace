import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { win32 as path } from 'node:path'
import { promisify } from 'node:util'

import type { windowsDistribution } from '../launch-profile/windowsDistribution'

const runFile = promisify(execFile)
const wsl = 'wsl.exe'
const encodingPrefix = '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $ErrorActionPreference = "Stop"; '

export type WslLaunch = { AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1'; AUTOBYTEUS_SERVER_HOST: string; AUTOBYTEUS_SERVER_PORT: string }

function environment(launch?: WslLaunch): NodeJS.ProcessEnv {
  const { SystemRoot, USERPROFILE, LOCALAPPDATA, APPDATA, TEMP, TMP, SystemDrive, WINDIR, COMPUTERNAME } = process.env
  return {
    SystemRoot, USERPROFILE, LOCALAPPDATA, APPDATA, TEMP, TMP, SystemDrive, WINDIR,
    // shutdown.exe exits 203 without it. Not named in WSLENV, so the Linux does not get it.
    COMPUTERNAME,
    PATH: path.join(SystemRoot || 'C:\\Windows', 'System32'),
    WSL_UTF8: '1', WSLENV: Object.keys(launch ?? {}).join(':'), ...launch,
  }
}

/** Process mechanism only: no shell or interpolation of a user path. */
export class WslHost {
  private readonly rootArgs: string[]
  constructor(readonly target: ReturnType<typeof windowsDistribution>) {
    this.rootArgs = ['-d', target.name, '-u', 'root', '--exec', '/usr/local/bin/autobyteus-wsl-start']
  }
  async vmStartedAt() {
    // All distributions on this PC share the WSL kernel. Read from our own distribution only.
    const raw = await this.command(['-d', this.target.name, '-u', 'root', '--exec', '/usr/bin/cat', '/proc/uptime'])
    const seconds = Number.parseFloat(raw)
    if (!Number.isFinite(seconds) || seconds < 0) throw new Error('WSL did not report its uptime')
    return Date.now() - seconds * 1000
  }

  terminate() { return this.command(['--terminate', this.target.name]) }

  private executable(file: string) {
    return path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', file)
  }

  async run(file: string, args: string[], timeout = 30_000): Promise<string> {
    const { stdout } = await runFile(this.executable(file), args, {
      windowsHide: true, env: environment(), timeout, encoding: 'utf8',
    })
    return stdout.trim()
  }

  powershell(script: string, timeout?: number) {
    return this.run('WindowsPowerShell\\v1.0\\powershell.exe',
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(encodingPrefix + script, 'utf16le').toString('base64')], timeout)
  }

  command(args: string[], timeout?: number) { return this.run(wsl, args, timeout) }

  /** A root shell script with its input on stdin: the Linux has no view of the Windows disk. */
  rootWithInput(script: string, input: Buffer, timeout: number, signal?: AbortSignal): Promise<string> {
    const args = ['-d', this.target.name, '-u', 'root', '--exec', '/bin/bash', '-c', script]
    const options = { windowsHide: true, env: environment(), timeout, signal, encoding: 'utf8' as const }
    return new Promise((resolve, reject) => {
      const child = execFile(this.executable(wsl), args, options,
        (error, stdout, stderr) => error ? reject(Object.assign(error, { stderr })) : resolve(stdout.trim()))
      // The script can exit before it has read everything; its exit code carries the failure.
      child.stdin!.on('error', () => {})
      child.stdin!.end(input)
    })
  }

  asRoot(args: string[], timeout?: number) { return this.command([...this.rootArgs, ...args], timeout) }
  hold(args: string[], launch: WslLaunch): ChildProcessWithoutNullStreams {
    return spawn(this.executable(wsl), [...this.rootArgs, '--start', ...args], { windowsHide: true, env: environment(launch) })
  }

  /** Where Windows has our distribution registered decides where the data is: the `Linux` folder's parent. */
  async distribution(): Promise<{ drive: string; folder: string; diskBytes: number } | null> {
    const raw = await this.powershell(String.raw`
      $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Lxss'
      if (Test-Path $key) {
        Get-ChildItem $key | Get-ItemProperty | Where-Object DistributionName -eq '${this.target.name}' | ForEach-Object {
          $disk = Get-Item -LiteralPath (Join-Path $_.BasePath 'ext4.vhdx')
          @{ base = $_.BasePath; diskBytes = $disk.Length } | ConvertTo-Json -Compress
        }
      }`)
    if (!raw) return null
    const { base, diskBytes } = JSON.parse(raw)
    const actual = String(base).replace(/^\\\\\?\\/, '').replace(/\\$/, '')
    const folder = /^([a-z]:\\.+)\\linux$/i.exec(actual)?.[1]
    if (!folder || !Number.isSafeInteger(diskBytes)) throw new Error('AutoByteus is registered outside its setup folder.')
    return { drive: folder[0].toUpperCase(), folder, diskBytes }
  }

  import(dir: string, archive: string) {
    return this.command(['--import', this.target.name, dir, archive, '--version', '2'], 15 * 60_000)
  }
}
