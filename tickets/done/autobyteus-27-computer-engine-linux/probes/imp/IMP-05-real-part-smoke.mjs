// autobyteus-27 IMP-05: the real Computer Engine part (the package's default export, real host probe, real pins) on this
// Linux machine: install, status, start with one read-only and one writable folder, the 9p mounts, a container, stop,
// then everything removed. Not the live suites (they wait for 808's folder mechanism); the folders here are below
// /home/ryan-ai/hdd_drive, which Lima accepts as their own mount points.
//
//   node IMP-05-real-part-smoke.mjs <path to computer-engine/server/index.mjs> <data root> <downloads folder>
//
// Data only under <data root> (the HDD); the host's Docker is never used (DOCKER_HOST is the machine's socket).
import { spawnSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const [partFile, rootArg, downloads] = process.argv.slice(2)
if (!partFile || !rootArg || !downloads) { console.error('usage: <index.mjs> <data root> <downloads>'); process.exit(2) }
process.env.AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS = downloads
const root = path.resolve(rootArg)
const { default: part, TEXT } = await import(path.resolve(partFile))

const results = []
const t0 = Date.now()
const say = (line) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} s] ${line}`)
const check = (id, ok, detail) => { results.push({ id, ok: !!ok, detail }); say(`${ok ? 'PASS' : 'FAIL'} ${id}: ${detail}`) }
const timed = async (fn) => { const start = Date.now(); const value = await fn(); return [value, Date.now() - start] }
const exists = (file) => fs.access(file).then(() => true, () => false)

const ctx = {
  dir: path.join(root, 'data'), shortDir: path.join(root, 'vm', 'a1b2c3'), platform: 'linux-x64',
  log: (line) => say(`part: ${line}`),
  progress: ({ message, percent }) => { if (percent === null || percent % 25 === 0) say(`progress: ${message} ${percent ?? ''}`) },
}
const limaEnv = { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME: path.join(ctx.dir, 'home'), LIMA_HOME: ctx.shortDir }
const limactl = (...args) => spawnSync(path.join(ctx.dir, 'lima', 'bin', 'limactl'), args, { env: limaEnv, encoding: 'utf8', timeout: 120_000 })
const inVm = (script) => limactl('shell', 'c', 'sh', '-c', script)
const ro = path.join(root, 'shared-ro')
const rw = path.join(root, 'computers')
/** The QEMU processes themselves (not a shell whose command line merely names the program and the folder). */
const qemuProcesses = () => spawnSync('/usr/bin/pgrep', ['-a', 'qemu-system-x86'], { encoding: 'utf8' }).stdout.split('\n')
  .filter((line) => /^\d+ \S*qemu-system-x86_64 /.test(line))
const userLima = [path.join(os.homedir(), '.lima'), path.join(os.homedir(), '.cache', 'lima')]
const userLimaBefore = await Promise.all(userLima.map(exists))

try {
  await fs.mkdir(ro, { recursive: true })
  await fs.mkdir(rw, { recursive: true })
  await fs.writeFile(path.join(ro, 'note.txt'), 'first\n')

  check('status-before', (await part.status(ctx)).message === TEXT.notSetUp, JSON.stringify(await part.status(ctx)))
  const [, installMs] = await timed(() => part.install(ctx))
  check('install', true, `installed in ${(installMs / 1000).toFixed(1)} s`)
  const yaml = await fs.readFile(path.join(ctx.shortDir, 'c', 'lima.yaml'), 'utf8')
  check('vm-description', /vmType: qemu/.test(yaml) && /legacyBIOS: true/.test(yaml) && /mountType: 9p/.test(yaml), 'qemu, legacyBIOS, 9p')
  check('cli-only', JSON.stringify(await fs.readdir(path.join(ctx.dir, 'docker'))) === '["docker"]', 'docker/ holds only the CLI')
  check('downloads', (await fs.readdir(path.join(ctx.dir, 'downloads'))).length === 3, (await fs.readdir(path.join(ctx.dir, 'downloads'))).join(', '))
  check('stamp', Object.keys(JSON.parse(await fs.readFile(path.join(ctx.dir, 'engine.json'), 'utf8')).pins).join(',') === 'lima,image,engine,cli', 'four names')
  check('status-stopped', (await part.status(ctx)).message === TEXT.stopped, JSON.stringify(await part.status(ctx)))

  const hostFolders = [{ path: ro, writable: false }, { path: rw, writable: true }]
  const [endpoint, startMs] = await timed(() => part.actions.start(ctx, { json: { hostFolders } }))
  check('start', endpoint.dockerHost.startsWith('unix://'), `endpoint in ${(startMs / 1000).toFixed(1)} s: ${endpoint.dockerHost}`)
  const qemu = qemuProcesses().find((line) => line.includes(ctx.shortDir)) ?? ''
  check('kvm', /-accel kvm|accel=kvm|-enable-kvm/.test(qemu), (qemu.match(/-accel \S+|accel=\S+|-enable-kvm/) ?? ['no accel flag'])[0])
  const mounts = inVm('findmnt -t 9p -n -o TARGET,OPTIONS')
  // The kernel shows v9fs's cache mode as flags: mmap is cache=0x5 (fscache, Lima's read-only default, is 0x8f; P-2c).
  check('9p-mmap', mounts.stdout.split('\n').filter((line) => /(^|,)cache=(0x5|mmap)(,|$)/.test(line.split(' ')[1] ?? '')).length === 2, mounts.stdout.trim().replace(/\n/g, ' | '))
  check('ro-read', inVm(`cat ${ro}/note.txt`).stdout === 'first\n', 'the read-only folder is readable')
  const write = inVm(`touch ${ro}/x 2>&1`)
  check('ro-enforced', write.status !== 0 && !(await exists(path.join(ro, 'x'))), write.stdout.trim() || write.stderr.trim())
  inVm(`echo from-vm > ${rw}/y`)
  const stat = await fs.stat(path.join(rw, 'y')).catch(() => null)
  check('rw-write', stat && stat.uid === process.getuid(), stat ? `written, uid ${stat.uid}` : 'not written')
  await fs.writeFile(path.join(ro, 'note.txt'), 'second\n')
  const seen = Date.now()
  let fresh = false
  while (Date.now() - seen < 5_000 && !fresh) fresh = inVm(`cat ${ro}/note.txt`).stdout === 'second\n'
  check('freshness', fresh, `a host change seen in the machine after ${Date.now() - seen} ms`)
  const dockerEnv = { PATH: '/usr/bin:/bin', DOCKER_HOST: endpoint.dockerHost, DOCKER_CONFIG: endpoint.dockerConfig }
  const container = spawnSync(endpoint.dockerCommand, ['run', '--rm', '-v', `${ro}:/ro:ro`, 'alpine:3', 'sh', '-c', 'uname -m; cat /ro/note.txt'],
    { env: dockerEnv, encoding: 'utf8', timeout: 180_000 })
  check('container', container.status === 0 && container.stdout === 'x86_64\nsecond\n', `${container.stdout.trim().replace(/\n/g, ' | ')} ${container.stderr.trim().slice(-200)}`)
  check('status-running', (await part.status(ctx)).message === TEXT.running, JSON.stringify(await part.status(ctx)))
  const [, stopMs] = await timed(() => part.actions.stop(ctx, { json: {} }))
  check('stop', (await part.status(ctx)).message === TEXT.stopped, `stopped in ${(stopMs / 1000).toFixed(1)} s`)
  const [, lifecycleMs] = await timed(() => part.stop(ctx))
  check('lifecycle-stop', lifecycleMs < 5_000, `${lifecycleMs} ms on a stopped machine`)
  const userLimaAfter = await Promise.all(userLima.map(exists))
  check('nothing-in-home', userLimaAfter.every((after, i) => after === userLimaBefore[i]), `~/.lima, ~/.cache/lima: before ${userLimaBefore}, after ${userLimaAfter}`)
} catch (error) {
  check('unexpected', false, error.stack)
} finally {
  if (await exists(path.join(ctx.dir, 'lima', 'bin', 'limactl'))) {
    limactl('stop', '--force', 'c')
    limactl('delete', '--force', 'c')
  }
  await fs.rm(root, { recursive: true, force: true })
  const left = qemuProcesses().filter((line) => line.includes(root))
  check('cleaned', !(await exists(root)) && left.length === 0, `${root} removed; machine processes left: ${left.length}`)
  console.log(JSON.stringify({ passed: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, results }, null, 2))
  process.exitCode = results.every((r) => r.ok) ? 0 : 1
}
