import { it, expect, vi } from 'vitest'
import { WslHost } from '../wslHost'

const { spawn } = vi.hoisted(() => ({ spawn: vi.fn() }))
vi.mock('node:child_process', () => ({ spawn, execFile: vi.fn() }))

it('crosses WSLENV by exact name, without parent secrets, Node mode, or bridge', () => {
  const host = new WslHost()
  const args = ['--share', 'ro', 'D:\\a & b', '/mnt/d/a & b']
  host.hold(args, { AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_SERVER_HOST: 'http://localhost:54321', AUTOBYTEUS_SERVER_PORT: '54321' })
  const [file, argv, options] = spawn.mock.calls[0]
  expect(file).toMatch(/\\System32\\wsl.exe$/)
  expect(argv).toEqual(['-d', 'AutoByteus', '-u', 'root', '--exec', '/usr/local/bin/autobyteus-wsl-start', ...args])
  expect(options.env.WSLENV).toBe('AUTOBYTEUS_DESKTOP_EMBEDDED_NODE:AUTOBYTEUS_SERVER_HOST:AUTOBYTEUS_SERVER_PORT')
  expect(options.env).not.toHaveProperty('AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL')
  expect(options.env).not.toHaveProperty('ELECTRON_RUN_AS_NODE')
  expect(options.shell).toBeUndefined()
})

it('imports into the selected folder; only the setup-owned registry location is a later opening', async () => {
  const host = new WslHost()
  const command = vi.spyOn(host, 'command').mockResolvedValue('')
  await host.import('D:\\AutoByteus\\Linux', 'D:\\checked file')
  expect(command.mock.calls[0][0]).toEqual(['--import', 'AutoByteus', 'D:\\AutoByteus\\Linux', 'D:\\checked file', '--version', '2'])
  const probe = vi.spyOn(host, 'powershell').mockResolvedValueOnce('')
  expect(await host.distribution()).toBeNull()
  probe.mockResolvedValueOnce(JSON.stringify({ base: '\\\\?\\D:\\AutoByteus\\Linux', diskBytes: 5 }))
  expect(await host.distribution()).toEqual({ drive: 'D', diskBytes: 5 })
  probe.mockResolvedValueOnce(JSON.stringify({ base: 'D:\\Other\\Linux', diskBytes: 5 }))
  await expect(host.distribution()).rejects.toThrow(/outside/)
})
