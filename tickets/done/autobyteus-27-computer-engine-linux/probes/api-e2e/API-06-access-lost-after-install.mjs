// autobyteus-27 API/E2E probe API-06 (REQ-003, AC-006 "access lost after Install", UC-003; R-L1), temporary: the REAL
// Computer Engine part (default export, real host probe, real pins) on this machine, installed with KVM access. Then the
// seat ACL "is lost": steps run inside host-state-ns.sh kvm-denied, where only /dev/kvm differs.
//
//   node API-06-access-lost-after-install.mjs <computer-engine dir> <data root on the HDD> <downloads folder>
//
// Steps (A = this host as it is; D = inside the kvm-denied namespace):
//  A install → A status Stopped (ready)
//  D status → ready:false with the step; D start → rejects with the step; no limactl start, no QEMU, still Stopped
//  A start → endpoint, QEMU with accel=kvm (access back: the next start boots)
//  D status of the RUNNING machine → Running, ready; D start → the endpoint at once (a running VM is not affected)
//  A actions.stop; lifecycle stop; limactl delete; the data root removed by its exact path.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const [engineDir, rootArg, downloads, stepArg] = process.argv.slice(2)
const root = path.resolve(rootArg)
const partFile = path.join(engineDir, 'server', 'index.mjs')
process.env.AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS = downloads
const ctxOf = (say) => ({ dir: path.join(root, 'd'), shortDir: path.join(root, 's'), platform: 'linux-x64', log: (l) => say(`part: ${l}`),
  progress: ({ message, percent }) => { if (percent === null || percent % 50 === 0) say(`progress: ${message} ${percent ?? ''}`) } })
const DENIED = 'The Computer Engine needs access to /dev/kvm. Run: sudo usermod -aG kvm $USER, then log out and back in, and Install again.'

// One step inside the namespace: prints one JSON line.
if (stepArg) {
  const { default: part } = await import(partFile)
  const ctx = ctxOf(() => {})
  const started = Date.now()
  let out
  try {
    out = stepArg === 'status' ? { ok: true, value: await part.status(ctx) }
      : { ok: true, value: await part.actions.start(ctx, { json: { hostFolders: [] }, bytes: null }) }
  } catch (error) { out = { ok: false, error: error.message } }
  console.log(JSON.stringify({ step: stepArg, ms: Date.now() - started, ...out }))
  process.exit(0)
}

const t0 = Date.now()
const results = []
const say = (line) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} s] ${line}`)
const check = (id, ok, detail) => { results.push({ id, ok: !!ok, detail }); say(`${ok ? 'PASS' : 'FAIL'} ${id}: ${detail}`) }
const { default: part, TEXT } = await import(partFile)
const ctx = ctxOf(say)
const limaEnv = { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME: path.join(ctx.dir, 'home'), LIMA_HOME: ctx.shortDir }
const limactl = (...args) => spawnSync(path.join(ctx.dir, 'lima', 'bin', 'limactl'), args, { env: limaEnv, encoding: 'utf8', timeout: 120_000 })
const limaState = () => (limactl('list', '--json').stdout.trim().split('\n').map((l) => { try { return JSON.parse(l) } catch { return {} } })
  .find((i) => i.name === 'c') ?? {}).status ?? 'Absent'
const qemu = () => spawnSync('/usr/bin/pgrep', ['-a', 'qemu-system-x86'], { encoding: 'utf8' }).stdout.split('\n')
  .filter((l) => /^\d+ \S*qemu-system-x86_64 /.test(l) && l.includes(ctx.shortDir))
const limaStarts = () => spawnSync('/usr/bin/ps', ['-axww', '-o', 'args='], { encoding: 'utf8' }).stdout.split('\n')
  .filter((l) => l.includes(`${ctx.dir}/lima/bin/limactl start`))
const inNamespace = (step) => {
  const r = spawnSync(path.join(here, 'host-state-ns.sh'), ['kvm-denied', '--', process.execPath, fileURLToPath(import.meta.url), engineDir, root, downloads, step],
    { encoding: 'utf8', timeout: 600_000 })
  const facts = (r.stderr.match(/ns-facts:.*/) ?? [''])[0]
  const line = r.stdout.trim().split('\n').at(-1) ?? ''
  try { return { facts, ...JSON.parse(line) } } catch { return { facts, ok: false, error: `no answer: ${r.stdout.slice(-300)} ${r.stderr.slice(-300)}` } }
}

fs.mkdirSync(root, { recursive: true })
try {
  const installStarted = Date.now()
  await part.install(ctx)
  check('A-install', true, `installed with KVM access in ${((Date.now() - installStarted) / 1000).toFixed(1)} s`)
  const s0 = await part.status(ctx)
  check('A-status-stopped', s0.ready === true && s0.message === TEXT.stopped, JSON.stringify(s0))

  const d1 = inNamespace('status')
  check('D-facts', /kvm=denied/.test(d1.facts), d1.facts)
  check('D-status-stopped', d1.ok && d1.value.ready === false && d1.value.message === DENIED, `${JSON.stringify(d1.value ?? d1.error)} in ${d1.ms} ms`)
  const d2 = inNamespace('start')
  check('D-start-refused', !d2.ok && d2.error === DENIED, `${d2.error} (${d2.ms} ms)`)
  check('D-no-boot', qemu().length === 0 && limaStarts().length === 0 && limaState() === 'Stopped', `qemu ${qemu().length}, limactl start ${limaStarts().length}, lima ${limaState()}`)

  const a1Started = Date.now()
  const endpoint = await part.actions.start(ctx, { json: { hostFolders: [] }, bytes: null })
  const q = qemu()[0] ?? ''
  check('A-start-boots', endpoint.dockerHost.startsWith('unix://') && /accel=kvm|-enable-kvm/.test(q),
    `endpoint in ${((Date.now() - a1Started) / 1000).toFixed(1)} s; ${(q.match(/accel=\S+|-enable-kvm/) ?? ['no accel'])[0]}`)

  const d3 = inNamespace('status')
  check('D-status-running', d3.ok && d3.value.ready === true && d3.value.message === TEXT.running, `${JSON.stringify(d3.value ?? d3.error)} in ${d3.ms} ms; ${d3.facts}`)
  const d4 = inNamespace('start')
  check('D-start-running', d4.ok && d4.value.dockerHost === endpoint.dockerHost, `${JSON.stringify(d4.value ?? d4.error)} in ${d4.ms} ms`)
  check('A-still-one-vm', qemu().length === 1 && limaState() === 'Running', `qemu ${qemu().length}, lima ${limaState()}`)

  await part.actions.stop(ctx, { json: {}, bytes: null })
  check('A-stop', qemu().length === 0 && limaState() === 'Stopped', `qemu ${qemu().length}, lima ${limaState()}`)
} catch (error) {
  check('unexpected', false, error.stack ?? String(error))
} finally {
  await part.stop(ctx).catch(() => undefined)
  if (fs.existsSync(path.join(ctx.dir, 'lima', 'bin', 'limactl'))) limactl('delete', '--force', 'c')
  fs.rmSync(root, { recursive: true, force: true })
  check('cleaned', !fs.existsSync(root) && qemu().length === 0, `data root removed; QEMU of this machine left: ${qemu().length}`)
}
const failed = results.filter((r) => !r.ok)
say(`${results.length - failed.length}/${results.length} PASS`)
process.exit(failed.length ? 1 : 0)
