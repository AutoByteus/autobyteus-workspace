import type { WslHost } from './wslHost'

export type WindowsPortOwner = { pid: number; executable?: string }
export type WindowsPortHolders = { owners: WindowsPortOwner[]; readFailure?: string }

/** WSL's own Windows processes, such as the NAT `localhost` relay: they stand for the node itself. */
const WSL_PROCESSES = new Set(['wslrelay.exe', 'wslservice.exe', 'wslhost.exe'])
const NO_PEER = new Set(['0.0.0.0:0', '[::]:0'])
const READ_LIMIT_MS = 5000

/** A listening row is told by its addresses, not by its state word, which Windows translates. */
export function listeningPids(netstat: string, port: number): number[] {
  return netstat.split('\n').flatMap(row => {
    const [protocol, local, foreign, ...rest] = row.trim().split(/\s+/)
    const pid = rest.at(-1) ?? ''
    const listening = protocol === 'TCP' && local.endsWith(':' + port) && NO_PEER.has(foreign)
    return listening && /^[1-9]\d*$/.test(pid) ? [Number(pid)] : []
  })
}

async function imageName(host: Pick<WslHost, 'run'>, pid: number) {
  const csv = await host.run('tasklist.exe', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], READ_LIMIT_MS).catch(() => '')
  // With no matching process it prints a translated sentence instead of a CSV row.
  return /^"([^"]+)"/.exec(csv)?.[1]
}

/** The Windows programs, other than WSL's, that listen on the port. A failed read finds nothing. */
export async function readWindowsPortHolders(host: Pick<WslHost, 'run'>, port: number): Promise<WindowsPortHolders> {
  const reads = await Promise.allSettled(['TCP', 'TCPv6'].map(protocol =>
    host.run('netstat.exe', ['-ano', '-p', protocol], READ_LIMIT_MS)))
  const pids = new Set(reads.flatMap(read => read.status === 'fulfilled' ? listeningPids(read.value, port) : []))
  const holders = await Promise.all([...pids].slice(0, 8).map(async pid => ({ pid, executable: await imageName(host, pid) })))
  const failed = reads.find(read => read.status === 'rejected')
  return {
    owners: holders.filter(({ executable }) => !WSL_PROCESSES.has(executable?.toLowerCase() ?? '')),
    ...(failed && { readFailure: 'netstat read failed: ' + String(failed.reason).split('\n')[0] }),
  }
}
