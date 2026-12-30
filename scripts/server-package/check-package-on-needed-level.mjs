#!/usr/bin/env node
// Run the exact package about to be signed with the released image's own starter and level.
//   node scripts/server-package/check-package-on-needed-level.mjs --package-dir <dir> [--system-level <file>]
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseArgs } from 'node:util'

const container = `server-package-check-${randomUUID()}`
const serverLog = '/var/log/supervisor/autobyteus_server'
const readJson = file => JSON.parse(readFileSync(file, 'utf8'))

function docker(args, timeout) {
  return spawnSync('docker', args, { encoding: 'utf8', timeout })
}

function output(result) {
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(result.stderr.trim() || result.stdout.trim() || 'Docker command failed')
  return result.stdout.trim()
}

// A starter can report "running" before its server listens. Probe inside the container:
// no published port, credentials, data volume or override of the image's level.
function healthyPid(version, deadline) {
  const exec = (...args) => docker(['exec', container, ...args], Math.max(1, deadline - Date.now()))
  const reply = exec('node', '/opt/autobyteus/starter/cli.mjs', 'status')
  if (reply.error) throw reply.error
  if (reply.status !== 0) return null // The starter socket is not ready yet.
  const status = JSON.parse(reply.stdout)
  if (status.state === 'needsNewImage') throw new Error(`needsNewImage: ${status.message}`)
  if (status.state !== 'running') return null
  if (status.version !== version) throw new Error(`Starter runs ${status.version}, expected ${version}`)
  const pid = status.server?.pid
  if (!Number.isInteger(pid) || pid <= 0) throw new Error('Starter reported no server PID')
  const health = exec('curl', '-fsS', '--max-time', '2', 'http://127.0.0.1:8000/rest/health')
  return health.status === 0 ? pid : null
}

async function checkServer(version) {
  const deadline = Date.now() + 180_000
  while (Date.now() < deadline) {
    const pid = healthyPid(version, deadline)
    if (pid) {
      // supervisord restarts a crashing server. One successful request isn't enough.
      await sleep(10_000)
      if (healthyPid(version, Date.now() + 10_000) !== pid) {
        throw new Error(`Server ${version} (pid ${pid}) restarted or lost health within 10 s`)
      }
      console.log(`Server ${version} (pid ${pid}) healthy twice, 10 s apart`)
      return
    }
    const remaining = deadline - Date.now()
    if (remaining > 0) await sleep(Math.min(2000, remaining))
  }
  throw new Error(`Server ${version} did not become healthy within 180 s`)
}

async function main() {
  const { values } = parseArgs({ options: {
    'package-dir': { type: 'string' },
    'system-level': { type: 'string', default: path.resolve(import.meta.dirname, '../../autobyteus-server-ts/docker/system-level.json') },
  } })
  if (!values['package-dir']) throw new Error('--package-dir is required')
  const dir = path.resolve(values['package-dir'])
  const { needsLevel, checkedOn } = readJson(values['system-level']).serverPackage
  const { systemLevel, version } = readJson(path.join(dir, 'server-package.json'))
  if (!Number.isInteger(needsLevel) || systemLevel !== needsLevel) {
    throw new Error(`Package systemLevel ${systemLevel} does not match serverPackage.needsLevel ${needsLevel}`)
  }

  console.log(`Checking package ${version} on level ${needsLevel}: ${checkedOn}`)
  // Include interrupted checks and failed starts (Docker can leave a created container).
  process.once('exit', () => {
    const result = docker(['rm', '-f', '-v', container], 30_000)
    if (result.status !== 0) {
      console.error(`Could not remove ${container}: ${result.error?.message ?? result.stderr.trim()}`)
      process.exitCode = 1
    }
  })
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(1))
  output(docker(['run', '-d', '--name', container, '--mount',
    `type=bind,src=${dir},dst=/opt/autobyteus/server-package,readonly`, checkedOn]))
  try {
    const provided = output(docker(['exec', container, 'cat', '/opt/autobyteus/system-level'], 10_000))
    if (provided !== String(needsLevel)) throw new Error(`Image provides level ${provided}, expected exactly ${needsLevel}`)
    await checkServer(version)
  } catch (error) {
    const logs = docker(['exec', container, 'tail', '-n', '40', `${serverLog}.log`, `${serverLog}.err.log`], 10_000)
    console.error(logs.stdout || logs.stderr || logs.error?.message)
    throw error
  }
}

main().catch(error => {
  console.error(`check-package-on-needed-level: ${error.message}`)
  process.exitCode = 1
})
