import { execFile } from 'node:child_process'
import { PassThrough } from 'node:stream'
import { it, expect, vi } from 'vitest'
import { windowsDistribution, wslResumeEnvironment } from '../../../launch-profile/windowsDistribution'
import { WslHost } from '../../wslHost'

const { spawn } = vi.hoisted(() => ({ spawn: vi.fn() }))
vi.mock('node:child_process', () => ({ spawn, execFile: vi.fn() }))

const program = 'C:\\Programs\\AutoByteus'

it('crosses WSLENV by exact name, without parent secrets, Node mode, or bridge', () => {
  const host = new WslHost(windowsDistribution({ name: 'production' } as any, program))
  const args = ['--share', 'ro', 'D:\\a & b', '/mnt/d/a & b']
  host.hold(args, { AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_SERVER_HOST: 'http://localhost:54321', AUTOBYTEUS_SERVER_PORT: '54321' })
  const [file, argv, options] = spawn.mock.calls[0]
  expect(file).toMatch(/\\System32\\wsl.exe$/)
  expect(argv).toEqual(['-d', 'AutoByteus', '-u', 'root', '--exec', '/usr/local/bin/autobyteus-wsl-start', '--start', ...args])
  expect(options.env.WSLENV).toBe('AUTOBYTEUS_DESKTOP_EMBEDDED_NODE:AUTOBYTEUS_SERVER_HOST:AUTOBYTEUS_SERVER_PORT')
  expect(options.env).not.toHaveProperty('AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL')
  expect(options.env).not.toHaveProperty('ELECTRON_RUN_AS_NODE')
  expect(options.shell).toBeUndefined()
})

it('gives Windows programs the computer name, which shutdown.exe needs, and keeps it out of the Linux', async () => {
  const parent = process.env.COMPUTERNAME
  process.env.COMPUTERNAME = 'DESKTOP-FIXTURE'
  try {
    const host = new WslHost(windowsDistribution({ name: 'production' } as any, program))
    vi.mocked(execFile).mockImplementation(((...args: any[]) => args.at(-1)(null, { stdout: '' })) as any)
    await host.run('shutdown.exe', ['/r', '/t', '0'])
    host.hold([], { AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_SERVER_HOST: 'http://localhost:54321', AUTOBYTEUS_SERVER_PORT: '54321' })
    const ran = vi.mocked(execFile).mock.calls.at(-1)![2] as any
    const held = spawn.mock.calls.at(-1)![2]
    expect([ran.env.COMPUTERNAME, held.env.COMPUTERNAME]).toEqual(['DESKTOP-FIXTURE', 'DESKTOP-FIXTURE'])
    expect(held.env.WSLENV.split(':')).not.toContain('COMPUTERNAME')
    expect(ran.env.WSLENV).toBe('')
  } finally {
    if (parent === undefined) delete process.env.COMPUTERNAME
    else process.env.COMPUTERNAME = parent
  }
})

it('imports into the selected folder; a later opening is a disk registered in a Linux folder, wherever that is', async () => {
  const host = new WslHost(windowsDistribution({ name: 'production' } as any, program))
  const command = vi.spyOn(host, 'command').mockResolvedValue('')
  await host.import('D:\\AutoByteus\\Linux', 'D:\\checked file')
  expect(command.mock.calls[0][0]).toEqual(['--import', 'AutoByteus', 'D:\\AutoByteus\\Linux', 'D:\\checked file', '--version', '2'])
  const probe = vi.spyOn(host, 'powershell').mockResolvedValueOnce('')
  expect(await host.distribution()).toBeNull()
  probe.mockResolvedValueOnce(JSON.stringify({ base: '\\\\?\\D:\\AutoByteus\\Linux', diskBytes: 5 }))
  expect(await host.distribution()).toEqual({ drive: 'D', folder: 'D:\\AutoByteus', diskBytes: 5 })
  probe.mockResolvedValueOnce(JSON.stringify({ base: 'e:\\Apps\\AutoByteus\\Linux\\', diskBytes: 5 }))
  expect(await host.distribution()).toEqual({ drive: 'E', folder: 'e:\\Apps\\AutoByteus', diskBytes: 5 })
  for (const base of ['D:\\Other\\Stuff', 'D:\\Linux', '\\\\server\\share\\Linux', '\\\\?\\UNC\\server\\share\\Linux']) {
    probe.mockResolvedValueOnce(JSON.stringify({ base, diskBytes: 5 }))
    await expect(host.distribution()).rejects.toThrow(/outside/)
  }
  probe.mockResolvedValueOnce(JSON.stringify({ base: 'D:\\AutoByteus\\Linux', diskBytes: null }))
  await expect(host.distribution()).rejects.toThrow(/outside/)
})

it('isolates every distribution-specific action and re-enters the test profile on RunOnce', async () => {
  const root = 'D:\\autobyteus-test\\run 1'
  const profile = { name: 'e2e', paths: { root }, clientEndpoint: { port: 34000 } } as const
  const target = windowsDistribution(profile as any, program)
  expect(target.name).toMatch(/^AutoByteus-E2E-[a-f0-9]{20}$/)
  expect(windowsDistribution({ ...profile, paths: { root: root.toLowerCase() } } as any, program).name).toBe(target.name)
  const host = new WslHost(target)
  const linux = root + '\\' + target.name + '\\Linux'
  const command = vi.spyOn(host, 'command').mockResolvedValue('')
  const probe = vi.spyOn(host, 'powershell').mockResolvedValue(JSON.stringify({ base: linux, diskBytes: 123 }))
  expect(await host.distribution()).toEqual({ drive: 'D', folder: root + '\\' + target.name, diskBytes: 123 })
  expect(probe.mock.calls[0][0]).toContain("-eq '" + target.name + "'")
  await host.import(linux, 'part')
  spawn.mockClear()
  host.hold([], { AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_SERVER_HOST: 'http://localhost:34000', AUTOBYTEUS_SERVER_PORT: '34000' })
  await host.asRoot(['--stop'])
  expect(command.mock.calls.at(-1)?.[0]).toEqual(['-d', target.name, '-u', 'root', '--exec', '/usr/local/bin/autobyteus-wsl-start', '--stop'])
  expect(spawn.mock.calls[0][1].at(-1)).toBe('--start')
  await host.terminate()
  command.mockResolvedValueOnce('75.50 332.01')
  const before = Date.now()
  const started = await host.vmStartedAt()
  expect(started).toBeGreaterThanOrEqual(before - 75500)
  expect(started).toBeLessThanOrEqual(Date.now() - 75500)
  expect(command).toHaveBeenLastCalledWith(['-d', target.name, '-u', 'root', '--exec', '/usr/bin/cat', '/proc/uptime'])
  await expect(host.vmStartedAt()).rejects.toThrow('uptime')
  for (const argv of [spawn.mock.calls[0][1], ...command.mock.calls.map(args => args[0])]) {
    expect(argv).toContain(target.name)
    expect(argv).not.toContain('AutoByteus')
  }
  expect(wslResumeEnvironment({}, [target.resume.trim()])).toEqual({
    AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e', AUTOBYTEUS_ELECTRON_DATA_ROOT: root, AUTOBYTEUS_ELECTRON_SERVER_PORT: '34000',
  })
  expect(() => target.directory('C')).toThrow()
})

it('feeds a root script its input on stdin and reports a failure with its exit code and output', async () => {
  const host = new WslHost(windowsDistribution({ name: 'production' } as any, program))
  const sent: Buffer[] = []
  let stdin = new PassThrough()
  let done: (error: Error | null, stdout: string, stderr: string) => void = () => {}
  vi.mocked(execFile).mockImplementation(((...args: any[]) => {
    done = args.at(-1)
    stdin = new PassThrough().on('data', chunk => sent.push(chunk)) as PassThrough
    return { stdin }
  }) as any)
  const signal = new AbortController().signal
  const result = host.rootWithInput('echo ok', Buffer.from([0, 13, 10, 255]), 120_000, signal)
  done(null, 'LAYER unchanged\n', '')
  await expect(result).resolves.toBe('LAYER unchanged')
  const [file, argv, options] = vi.mocked(execFile).mock.calls.at(-1) as any
  expect(file).toMatch(/\\System32\\wsl.exe$/)
  expect(argv).toEqual(['-d', 'AutoByteus', '-u', 'root', '--exec', '/bin/bash', '-c', 'echo ok'])
  expect(options).toMatchObject({ timeout: 120_000, signal, windowsHide: true })
  expect(options.env.WSLENV).toBe('')
  expect(options.shell).toBeUndefined()
  expect(Buffer.concat(sent)).toEqual(Buffer.from([0, 13, 10, 255]))

  const failed = host.rootWithInput('exit 2', Buffer.from('x'), 120_000)
  // The script can exit before it has read its input; that must not surface as an uncaught error.
  stdin.emit('error', Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }))
  done(Object.assign(new Error('Command failed'), { code: 2 }), '', 'tar: broken')
  await expect(failed).rejects.toMatchObject({ code: 2, stderr: 'tar: broken' })
})
