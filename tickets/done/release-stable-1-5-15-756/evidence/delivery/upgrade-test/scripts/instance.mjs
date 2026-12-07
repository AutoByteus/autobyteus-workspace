// Upgrade-test launcher (autobyteus-756): starts one AutoByteus desktop build as an isolated (e2e) instance,
// as `pnpm isolated-app start` does, plus --use-mock-keychain, which builds before autobyteus-623 do not set
// themselves. Usage: node instance.mjs start <name> <app> <dataRoot> <serverPort> <controlPort>
//                    node instance.mjs stop <name>
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const WEB = '<WORKTREE>/autobyteus-web'
const { buildIsolatedLaunchEnvironment } = await import(`${WEB}/scripts/electron-launch/launchEnvironment.mjs`)
const SCRATCH = '/private/tmp/dlv756'
const HOME = `${SCRATCH}/home`
const TMP = `${SCRATCH}/tmp`
const [action, name, ...rest] = process.argv.slice(2)
const record = `${SCRATCH}/logs/instance-${name}.json`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const alive = (pid) => { try { process.kill(pid, 0); return true } catch { return false } }

if (action === 'start') {
  const [app, dataRoot, serverPort, controlPort] = rest
  fs.mkdirSync(HOME, { recursive: true }); fs.mkdirSync(TMP, { recursive: true }); fs.mkdirSync(dataRoot, { recursive: true })
  const executable = path.join(app, 'Contents', 'MacOS', 'AutoByteus')
  const env = buildIsolatedLaunchEnvironment({
    sourceEnv: { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME, TMPDIR: TMP, USER: process.env.USER, LOGNAME: process.env.LOGNAME, LANG: 'en_US.UTF-8' },
    launch: { port: Number(serverPort), dataRoot },
  })
  const logPath = `${SCRATCH}/logs/app-${name}.log`
  const fd = fs.openSync(logPath, 'a', 0o600)
  const args = [`--remote-debugging-port=${controlPort}`, '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding', '--use-mock-keychain', `--autobyteus-isolated-instance=dlv756-${name}`]
  const child = spawn(executable, args, { env, detached: true, stdio: ['ignore', fd, fd] })
  await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject) })
  child.unref()
  fs.writeFileSync(record, JSON.stringify({ pid: child.pid, app, dataRoot, serverPort, controlPort, logPath }))
  for (let i = 0; i < 360; i += 1) {
    await sleep(500)
    if (!alive(child.pid)) { console.log('APP EXITED'); process.exit(1) }
    try {
      const health = await fetch(`http://127.0.0.1:${serverPort}/rest/health`)
      const targets = await (await fetch(`http://127.0.0.1:${controlPort}/json/list`)).json()
      if (health.ok && targets.some((t) => t.type === 'page' && t.url.includes('renderer'))) {
        console.log(JSON.stringify({ started: name, pid: child.pid, seconds: i / 2 })); process.exit(0)
      }
    } catch { /* not up yet */ }
  }
  console.log('READINESS TIMEOUT'); process.exit(1)
} else if (action === 'stop') {
  const info = JSON.parse(fs.readFileSync(record, 'utf8'))
  const group = () => execFileSync('/bin/ps', ['-Ao', 'pid=,pgid=']).toString().split('\n')
    .map((l) => l.trim().split(/\s+/).map(Number)).filter(([, pgid]) => pgid === info.pid).map(([pid]) => pid)
  if (alive(info.pid)) process.kill(info.pid, 'SIGTERM')
  for (let i = 0; i < 90 && group().length > 0; i += 1) await sleep(500)
  const left = group()
  if (left.length > 0) { process.kill(-info.pid, 'SIGKILL'); await sleep(1500) }
  console.log(JSON.stringify({ stopped: name, forced: left.length > 0, remaining: group().length }))
} else {
  console.log('usage'); process.exit(2)
}
