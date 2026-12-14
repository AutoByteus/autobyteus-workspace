import { describe, expect, it, vi } from 'vitest'
import { listeningPids, readWindowsPortHolders } from '../../windowsPortHolder'

const netstat = (...rows: string[]) => ['', 'Active Connections', '', '  Proto  Local Address          Foreign Address        State           PID', ...rows].join('\r\n')
const row = (local: string, foreign: string, state: string, pid: number) => `  TCP    ${local}        ${foreign}              ${state}       ${pid}`
const listen4 = (pid: number, port = 42817, state = 'LISTENING') => row(`127.0.0.1:${port}`, '0.0.0.0:0', state, pid)
const listen6 = (pid: number, port = 42817, state = 'LISTENING') => row(`[::]:${port}`, '[::]:0', state, pid)
const csv = (image: string, pid: number) => `"${image}","${pid}","Console","1","48,000 K"`

describe('listeningPids', () => {
  it('finds IPv4 and IPv6 listeners', () => {
    expect(listeningPids(netstat(listen4(4160), listen6(912), row('0.0.0.0:42817', '0.0.0.0:0', 'LISTENING', 4)), 42817))
      .toEqual([4160, 912, 4])
  })

  it.each(['ABHÖREN', 'ESCUCHANDO', 'À L\'ÉCOUTE', '正在侦听'])('reads a listener whatever Windows calls its state: %s', state => {
    expect(listeningPids(netstat(listen4(912, 42817, state), listen6(913, 42817, state)), 42817)).toEqual([912, 913])
  })

  it('ignores the closing and open connections the PC showed on the node\'s port (B-NET-009-repeat)', () => {
    expect(listeningPids(netstat(
      'TCP    127.0.0.1:50460        127.0.0.1:42817        TIME_WAIT       0',
      'TCP    127.0.0.1:51659        127.0.0.1:42817        TIME_WAIT       0',
      row('127.0.0.1:42817', '127.0.0.1:50460', 'TIME_WAIT', 0),
      row('127.0.0.1:42817', '127.0.0.1:64303', 'ESTABLISHED', 4160),
      row('[::1]:42817', '[::1]:49518', 'FIN_WAIT_2', 4160),
    ), 42817)).toEqual([])
  })

  it('matches the port exactly, TCP rows only, and needs a process', () => {
    expect(listeningPids(netstat(
      listen4(1, 4281), listen4(2, 2817), listen4(3, 52817),
      '  UDP    0.0.0.0:42817          *:*                                    4',
      listen4(0),
    ), 42817)).toEqual([])
    expect(listeningPids(netstat(listen4(5)), 2817)).toEqual([])
  })
})

/** Windows' own two programs, scripted: netstat by address family, tasklist by process id. */
function windows(tcp4: string | Error, tcp6: string | Error, images: Record<number, string | Error> = {}) {
  const run = vi.fn(async (file: string, args: string[], _timeout?: number) => {
    const answer = file === 'netstat.exe' ? (args[2] === 'TCP' ? tcp4 : tcp6) : images[Number(args[1].split(' ').at(-1))]
    if (answer instanceof Error) throw answer
    return answer
  })
  return { run }
}

describe('readWindowsPortHolders', () => {
  it('asks netstat for both families and tasklist once for each process, each within 5 s', async () => {
    const host = windows(netstat(listen4(912)), netstat(listen6(912)), { 912: csv('node.exe', 912) })
    expect(await readWindowsPortHolders(host, 42817)).toEqual({ owners: [{ pid: 912, executable: 'node.exe' }] })
    expect(host.run.mock.calls).toEqual([
      ['netstat.exe', ['-ano', '-p', 'TCP'], 5000],
      ['netstat.exe', ['-ano', '-p', 'TCPv6'], 5000],
      ['tasklist.exe', ['/FI', 'PID eq 912', '/FO', 'CSV', '/NH'], 5000],
    ])
  })

  it.each(['wslrelay.exe', 'WSLSERVICE.EXE', 'WslHost.exe'])('does not count WSL\'s own process %s', async image => {
    const host = windows(netstat(listen4(4160)), netstat(), { 4160: csv(image, 4160) })
    expect(await readWindowsPortHolders(host, 42817)).toEqual({ owners: [] })
  })

  it('names the foreign program beside the relay, and Windows\' own System process', async () => {
    const host = windows(netstat(listen4(4160), listen4(4)), netstat(listen6(912)),
      { 4160: csv('wslrelay.exe', 4160), 4: '"System","4","Services","0","8 K"', 912: csv('My Server.exe', 912) })
    expect((await readWindowsPortHolders(host, 42817)).owners)
      .toEqual([{ pid: 4, executable: 'System' }, { pid: 912, executable: 'My Server.exe' }])
  })

  it.each([
    ['no matching process', 'INFORMATION: Es werden keine Aufgaben mit den angegebenen Kriterien ausgeführt.'],
    ['an empty answer', ''],
    ['a failed tasklist', new Error('timed out')],
  ])('counts a listener whose name cannot be read, by its process id: %s', async (_case, answer) => {
    const host = windows(netstat(listen4(912)), netstat(), { 912: answer })
    expect(await readWindowsPortHolders(host, 42817)).toEqual({ owners: [{ pid: 912, executable: undefined }] })
  })

  it('finds nothing when netstat fails or times out, and says so', async () => {
    const failed = new Error('Command failed: netstat.exe -ano -p TCP\nmore output')
    const host = windows(failed, new Error('timed out'))
    expect(await readWindowsPortHolders(host, 42817)).toEqual({
      owners: [], readFailure: 'netstat read failed: Error: Command failed: netstat.exe -ano -p TCP',
    })
    expect(host.run).toHaveBeenCalledTimes(2)
  })

  it('keeps what the other family showed when one read fails', async () => {
    const host = windows(new Error('timed out'), netstat(listen6(912)), { 912: csv('node.exe', 912) })
    expect(await readWindowsPortHolders(host, 42817)).toEqual({
      owners: [{ pid: 912, executable: 'node.exe' }], readFailure: 'netstat read failed: Error: timed out',
    })
  })

  it('reads at most eight processes', async () => {
    const host = windows(netstat(...Array.from({ length: 12 }, (_, index) => listen4(100 + index))), netstat())
    expect((await readWindowsPortHolders(host, 42817)).owners).toHaveLength(8)
    expect(host.run).toHaveBeenCalledTimes(10)
  })
})
