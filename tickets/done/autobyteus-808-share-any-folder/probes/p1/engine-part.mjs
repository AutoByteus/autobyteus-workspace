// autobyteus-808 probe P-1: a copy of computer-engine/server/index.mjs (extensions main ac4ed3d) with mountPoint passed
// through from start's hostFolders. Not product code.
// The Computer Engine's server part (id `computer-engine`; AutoByteus extension contract, version 3, §4;
// `provides: "computer-engine"`, autobyteus-770 C-2).
//
// It runs agents' computers in a small Linux virtual machine on this computer: Lima (vz) with Docker Engine inside,
// rootful, from Docker's static files. Nothing is installed outside ctx.dir and ctx.shortDir; no administrator
// password is needed.
// Core calls its role actions: `start { hostFolders }` answers where its Docker listens, `stop {}` stops the machine
// (every container in it stops with it). A stop never waits behind a start: it cancels it (autobyteus-770 C-2, SR-008).
// One self-contained module: Node built-ins only.
//
// ctx.dir holds:
//   downloads/      the pinned files, each checked by SHA-256 (kept: a later install with the same pins reuses them)
//   lima/           Lima (limactl and its guest agent)
//   docker/docker   the Docker CLI core calls
//   docker-config/  the CLI's own config, so the user's ~/.docker (contexts, credential helpers) never applies
//   home/           HOME for limactl
//   engine.json     the stamp { pins }: written last, so its absence means the machine is not set up
// ctx.shortDir (core's short folder for this role, `<app data>/vm/<6 hex>`; created here) is LIMA_HOME: the machine `c`
// (its disk and sockets), whose socket paths must stay under macOS's 104 bytes (autobyteus-770 SR-007).
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { setTimeout as sleep } from 'node:timers/promises'

/** The pinned files: each upstream's own checksum (Lima's SHA256SUMS, Ubuntu's SHA256SUMS; Docker's static files hashed). */
export const PINS = Object.freeze({
  lima: Object.freeze({
    label: 'Lima 2.3.1', file: 'lima-2.3.1-Darwin-arm64.tar.gz',
    url: 'https://github.com/lima-vm/lima/releases/download/v2.3.1/lima-2.3.1-Darwin-arm64.tar.gz',
    sha256: '79d2b6c357cfd1c4a93ead440d7f545c5b5e159d1c2090c4a2b418cfa4198bc1',
  }),
  image: Object.freeze({
    label: 'Ubuntu 26.04', file: 'ubuntu-26.04-server-cloudimg-arm64-20261129.img',
    url: 'https://cloud-images.ubuntu.com/releases/resolute/release-20261129/ubuntu-26.04-server-cloudimg-arm64.img',
    sha256: 'acb311a9343b123eab094ffd2bc21ba29dea96a39d40f24f0aff3feef1492a89',
  }),
  engine: Object.freeze({
    label: 'Docker Engine 29.10.2', file: 'docker-29.10.2-linux-aarch64.tgz',
    url: 'https://download.docker.com/linux/static/stable/aarch64/docker-29.10.2.tgz',
    sha256: '99b00c61e432feedd1c723fb95c9d8b639e7d46948d527346764f467611d205f',
  }),
  cli: Object.freeze({
    label: 'Docker CLI 29.10.2', file: 'docker-29.10.2-darwin-aarch64.tgz',
    url: 'https://download.docker.com/mac/static/stable/aarch64/docker-29.10.2.tgz',
    sha256: 'd014808f55a299eb8f61c8c13c47fc673bf8092a92ff87c48b33dc975fe895f6',
  }),
})
/** A developer's folder of the pinned files (named as `PINS[].file`), read at each install; each is still SHA-checked. */
export const DOWNLOADS_ENV = 'AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS'
const PLATFORM = 'darwin-arm64'
const INSTANCE = 'c'
const TOOL_PATH = '/usr/bin:/bin:/usr/sbin:/sbin'

/**
 * macOS's limit for a Unix socket's path, in bytes with its closing NUL (UNIX_PATH_MAX). Lima refuses an instance whose
 * longest socket path reaches it (instance.Create, with filenames.LongestSock: `ssh.sock` and a 16-digit suffix), and a
 * hostSocket that reaches it (limayaml validate). Lima measures the instance folder after resolving symlinks.
 */
export const UNIX_PATH_MAX = 104
const LONGEST_LIMA_SOCKET = 'ssh.sock.1234567890123456'

export const TEXT = Object.freeze({
  running: 'Running',
  stopped: 'Stopped: starts when an agent creates a computer',
  notSetUp: 'Not set up: update it again in Settings → Extensions.',
  cancelled: 'The Computer Engine was stopped while it started.',
  noBuild: (platform) => `The Computer Engine has no build for ${platform}.`,
  noShortDir: 'This AutoByteus gives the Computer Engine no short folder (ctx.shortDir): update AutoByteus.',
  pathTooLong: (dir, bytes) => `The Computer Engine cannot run from ${dir}: macOS allows a socket path of at most ${UNIX_PATH_MAX - 1} `
    + `characters, and the virtual machine's would have ${bytes}. Nothing was downloaded.`,
})

/** Bounds, in ms: core stops a server part within 5 s (graceful 3 s, then forced). */
export const LIMITS = Object.freeze({
  create: 600_000, boot: 180_000, docker: 60_000, list: 4_000, lifecycleList: 400,
  stopGraceful: 60_000, stopForced: 10_000, lifecycleGraceful: 3_000, lifecycleForced: 1_400,
})

/** Where everything is: the machine in ctx.shortDir, the rest in ctx.dir. */
const layout = (ctx) => {
  if (!ctx.shortDir) throw new Error(TEXT.noShortDir)
  return layoutIn(ctx.dir, ctx.shortDir)
}
const layoutIn = (dir, shortDir) => ({
  downloads: path.join(dir, 'downloads'),
  lima: path.join(dir, 'lima'),
  limactl: path.join(dir, 'lima', 'bin', 'limactl'),
  limaHome: shortDir,
  instance: path.join(shortDir, INSTANCE),
  home: path.join(dir, 'home'),
  cli: path.join(dir, 'docker'),
  docker: path.join(dir, 'docker', 'docker'),
  dockerConfig: path.join(dir, 'docker-config'),
  createYaml: path.join(dir, 'vm.yaml'),
  stamp: path.join(dir, 'engine.json'),
})

const dockerSocket = (l) => path.join(l.instance, 'sock', 'docker.sock')

/**
 * Refuses a ctx.shortDir whose machine's sockets would pass macOS's limit, before anything is downloaded or created
 * (CRR-001 F-1): the longest of Lima's own sockets and Docker's, measured on its real path as Lima measures it.
 */
const realPathOf = async (dir) => {
  const resolved = path.resolve(dir)
  const parent = path.dirname(resolved)
  return fs.realpath(resolved).catch(async () => (parent === resolved ? resolved : path.join(await realPathOf(parent), path.basename(resolved))))
}

const checkSocketPaths = async (ctx) => {
  const real = layoutIn(ctx.dir, await realPathOf(layout(ctx).limaHome))
  const bytes = Math.max(...[path.join(real.instance, LONGEST_LIMA_SOCKET), dockerSocket(real)].map((p) => Buffer.byteLength(p)))
  if (bytes >= UNIX_PATH_MAX) throw new Error(TEXT.pathTooLong(ctx.shortDir, bytes))
}

const exists = (file) => fs.access(file).then(() => true, () => false)
const lastLines = (text, count = 3) => String(text).trim().split('\n').slice(-count).join(' | ').slice(0, 400) || 'no message'

/**
 * One program run, never a shell, in its own process group. The group is killed at `timeoutMs`, or when `signal` aborts
 * (a stop cancelling the operation; then `cancelled`), and answered then (a child it left may hold its output open).
 */
const run = (command, args, { env, timeoutMs, signal }) => new Promise((resolve) => {
  if (signal?.aborted) {
    resolve({ code: null, stdout: '', stderr: 'cancelled', cancelled: true })
    return
  }
  const child = spawn(command, args, { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true })
  let stdout = ''
  let stderr = ''
  let settled = false
  const killGroup = () => {
    try {
      process.kill(-child.pid, 'SIGKILL')
    } catch {
      child.kill('SIGKILL')
    }
  }
  const onAbort = () => { killGroup(); settle({ code: null, stdout, stderr: `${stderr}\ncancelled`, cancelled: true }) }
  const settle = (result) => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
    resolve(result)
  }
  child.stdout.on('data', (chunk) => { stdout += chunk })
  child.stderr.on('data', (chunk) => { stderr += chunk })
  const timer = setTimeout(() => { killGroup(); settle({ code: null, stdout, stderr: `${stderr}\ntimed out after ${timeoutMs} ms` }) }, timeoutMs)
  signal?.addEventListener('abort', onAbort, { once: true })
  child.on('close', (code) => settle({ code, stdout, stderr }))
  child.on('error', (error) => settle({ code: null, stdout, stderr: String(error.message) }))
})

const sha256Of = (file) => new Promise((resolve, reject) => {
  const hash = createHash('sha256')
  createReadStream(file).on('data', (chunk) => hash.update(chunk)).on('end', () => resolve(hash.digest('hex'))).on('error', reject)
})

/** The machine's description: our own, no Lima template, nothing downloaded by Lima; the host folders it shares. */
const vmYaml = (ctx, pins, hostFolders) => {
  const memoryGiB = Math.max(4, Math.floor(os.totalmem() / 2 ** 30 / 2))
  // autobyteus-808 P-1 (probe copy, not product code): each folder at the mountPoint core gives.
  const mounts = hostFolders.map((folder) => `- location: ${JSON.stringify(folder.path)}\n${folder.mountPoint ? `  mountPoint: ${JSON.stringify(folder.mountPoint)}\n` : ''}  writable: ${folder.writable}`).join('\n')
  return `vmType: vz
os: Linux
arch: aarch64
cpus: ${os.cpus().length}
memory: ${memoryGiB}GiB
disk: 100GiB
images:
- location: ${JSON.stringify(path.join(layout(ctx).downloads, pins.image.file))}
  arch: aarch64
  digest: "sha256:${pins.image.sha256}"
mountType: virtiofs
mounts:${hostFolders.length ? `\n${mounts}` : ' []'}
containerd:
  system: false
  user: false
ssh:
  loadDotSSHPubKeys: false
hostResolver:
  hosts:
    host.docker.internal: host.lima.internal
portForwards:
- guestSocket: /var/run/docker.sock
  hostSocket: "{{.Dir}}/sock/docker.sock"
`
}

/** Docker in the machine, from the static files: rootful, started at boot, containers stopped within 1 s at shutdown. */
const provisionScript = () => [
  'set -eu',
  'tar -xzf /tmp/docker-linux.tgz -C /usr/local/bin --strip-components=1',
  'rm /tmp/docker-linux.tgz',
  'mkdir -p /etc/docker',
  `printf '%s\\n' '{"shutdown-timeout": 1}' > /etc/docker/daemon.json`,
  "cat > /etc/systemd/system/docker.service <<'UNIT'",
  '[Unit]',
  'Description=Docker Engine (AutoByteus Computer Engine)',
  'After=network-online.target',
  'Wants=network-online.target',
  '[Service]',
  'ExecStart=/usr/local/bin/dockerd',
  'Delegate=yes',
  'KillMode=process',
  'LimitNOFILE=infinity',
  '[Install]',
  'WantedBy=multi-user.target',
  'UNIT',
  'systemctl daemon-reload',
  'systemctl enable --now docker.service',
].join('\n')

const hostFoldersOf = (json) => {
  const folders = json?.hostFolders
  const valid = Array.isArray(folders) && folders.every((folder) =>
    typeof folder?.path === 'string' && path.isAbsolute(folder.path) && typeof folder.writable === 'boolean')
  if (!valid) throw new Error('start needs hostFolders: a list of { path, writable } with absolute paths.')
  return folders.map((folder) => ({ path: folder.path, writable: folder.writable, mountPoint: folder.mountPoint }))
}

/**
 * The server part for `pins` (tests give their own files and a scripted `limactl` and `docker`; the default export uses
 * the released pins). `env` is the environment its developer setting is read from.
 */
export function createComputerEngine({ pins = PINS, env = process.env } = {}) {
  const ownPins = Object.fromEntries(Object.entries(pins).map(([name, pin]) => [name, pin.sha256]))
  const samePins = (stamped) => !!stamped && Object.keys(ownPins).length === Object.keys(stamped).length
    && Object.entries(ownPins).every(([name, sha256]) => stamped[name] === sha256)
  // The actions run one at a time, in call order, except that a stop never waits behind a start: it cancels it
  // (C-2, SR-008). The lifecycle stop waits behind nothing: it cancels every action, and a stop action it cancelled
  // answers with it (AR-010). Later actions wait for it.
  let queue = Promise.resolve()
  const active = new Set()
  let lifecycleStop = Promise.resolve()
  const enqueue = (kind, operation) => {
    const entry = { kind, controller: new AbortController() }
    active.add(entry)
    const next = queue.then(() => operation(entry.controller.signal))
    queue = next.then(() => undefined, () => undefined).finally(() => active.delete(entry))
    return next
  }
  /** Cancels the actions of `kinds` in flight or queued: each one's program killed, its wait ended. Whether there were any. */
  const cancel = (kinds) => {
    const cancelled = [...active].filter((entry) => kinds.includes(entry.kind))
    for (const entry of cancelled) entry.controller.abort()
    return cancelled.length > 0
  }

  const limactl = (ctx, args, timeoutMs, signal) => {
    const l = layout(ctx)
    // Only what limactl needs; HOME in ctx.dir and LIMA_HOME in ctx.shortDir, so nothing lands in ~/.lima or
    // ~/Library/Caches/lima.
    return run(l.limactl, args, { env: { PATH: TOOL_PATH, HOME: l.home, LIMA_HOME: l.limaHome }, timeoutMs, signal })
  }

  const isSetUp = async (ctx) => {
    try {
      return samePins(JSON.parse(await fs.readFile(layout(ctx).stamp, 'utf8'))?.pins)
    } catch {
      return false
    }
  }

  /** The machine's status from `limactl list --json` (one JSON object a line): Running, Stopped, Broken, or Absent. */
  const vmState = async (ctx, timeoutMs = LIMITS.list) => {
    if (!(await exists(layout(ctx).limactl))) return 'Absent'
    const listed = await limactl(ctx, ['list', '--json'], timeoutMs)
    if (listed.code !== 0) throw new Error(`limactl list failed: ${lastLines(listed.stderr)}`)
    for (const line of listed.stdout.split('\n')) {
      try {
        const instance = JSON.parse(line)
        if (instance?.name === INSTANCE) return String(instance.status ?? 'Broken')
      } catch { /* not an instance line */ }
    }
    return 'Absent'
  }

  const endpointOf = (ctx) => ({
    dockerCommand: layout(ctx).docker,
    dockerHost: `unix://${dockerSocket(layout(ctx))}`,
    dockerConfig: layout(ctx).dockerConfig,
  })

  const waitForDocker = async (ctx, deadlineMs, signal) => {
    const endpoint = endpointOf(ctx)
    const dockerEnv = { PATH: TOOL_PATH, DOCKER_HOST: endpoint.dockerHost, DOCKER_CONFIG: endpoint.dockerConfig }
    const until = Date.now() + deadlineMs
    for (;;) {
      const info = await run(endpoint.dockerCommand, ['info', '--format', '{{.ServerVersion}}'], { env: dockerEnv, timeoutMs: 10_000, signal })
      if (info.code === 0) return info.stdout.trim()
      if (signal?.aborted) throw new Error(TEXT.cancelled)
      if (Date.now() > until) throw new Error(`Docker in the virtual machine did not answer: ${lastLines(info.stderr, 1)}`)
      await sleep(500, undefined, { signal }).catch(() => undefined)
    }
  }

  /**
   * Stops the machine: graceful, then forced; a stopped or absent machine answers at once. `forced` (a start or a stop
   * was cancelled): by force at once, also when listed stopped (a cancelled `limactl start` may have left its host
   * agent). A listing that does not answer in `listMs` (a bounded stop) counts as running. Cancelled through `signal`:
   * returns, and the stop that cancelled it stops the machine.
   */
  const stopVm = async (ctx, { gracefulMs, forcedMs, listMs = LIMITS.list, forced = false, signal }) => {
    const state = await vmState(ctx, listMs).catch(() => 'Running')
    if (state === 'Absent' || (state === 'Stopped' && !forced)) return
    if (!forced) {
      const graceful = await limactl(ctx, ['stop', INSTANCE], gracefulMs, signal)
      if (graceful.code === 0 || graceful.cancelled) return
      ctx.log(`stop: not stopped in time (${lastLines(graceful.stderr, 1)}); stopping it by force`)
    }
    const stopped = await limactl(ctx, ['stop', '--force', INSTANCE], forcedMs, signal)
    if (stopped.code !== 0 && !stopped.cancelled) throw new Error(`The virtual machine did not stop: ${lastLines(stopped.stderr)}`)
  }

  /** Deletes the machine, stopped by force first; nothing of it is left in ctx.shortDir. */
  const deleteVm = async (ctx) => {
    const l = layout(ctx)
    if (!(await exists(l.instance))) return
    if (await exists(l.limactl)) {
      await limactl(ctx, ['stop', '--force', INSTANCE], 30_000)
      await limactl(ctx, ['delete', '--force', INSTANCE], 60_000)
    }
    await fs.rm(l.instance, { recursive: true, force: true })
  }

  /** (1) An earlier run of its own that did not finish (no stamp): its machine, its unpacked files, partial downloads. */
  const clearUnfinished = async (ctx) => {
    const l = layout(ctx)
    const left = await Promise.all([l.instance, l.lima, l.cli, l.home, l.dockerConfig, l.createYaml].map(exists))
    if (left.some(Boolean)) ctx.log('install: clearing an earlier install that did not finish')
    await deleteVm(ctx)
    for (const folder of [l.limaHome, l.lima, l.cli, l.home, l.dockerConfig, l.createYaml]) await fs.rm(folder, { recursive: true, force: true })
    await removePartials(l)
  }

  const removePartials = async (l) => {
    for (const name of await fs.readdir(l.downloads).catch(() => [])) {
      if (name.endsWith('.part')) await fs.rm(path.join(l.downloads, name), { force: true })
    }
  }

  /** One pinned file into downloads/, streamed and hashed; a kept file that matches its pin is not fetched again. */
  const download = async (ctx, pin, index, count) => {
    const l = layout(ctx)
    const target = path.join(l.downloads, pin.file)
    if ((await exists(target)) && (await sha256Of(target)) === pin.sha256) {
      ctx.log(`install: ${pin.label} already downloaded`)
      return
    }
    await fs.rm(target, { force: true })
    const part = `${target}.part`
    const folder = env[DOWNLOADS_ENV]?.trim()
    const source = folder ? path.join(folder, pin.file) : pin.url
    const message = `Downloading ${pin.label} (${index + 1} of ${count})`
    ctx.progress({ message, percent: null })
    ctx.log(`install: downloading ${pin.label} from ${source}`)
    const hash = createHash('sha256')
    let lastPercent = -1
    try {
      let body
      let total
      if (folder) {
        total = (await fs.stat(source)).size
        body = createReadStream(source)
      } else {
        const response = await fetch(source, { redirect: 'follow' })
        if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
        total = Number(response.headers.get('content-length')) || 0
        body = Readable.fromWeb(response.body)
      }
      let received = 0
      const meter = new Transform({
        transform(chunk, _encoding, callback) {
          hash.update(chunk)
          received += chunk.length
          const percent = total ? Math.floor((received / total) * 100) : null
          if (percent !== null && percent !== lastPercent) { lastPercent = percent; ctx.progress({ message, percent }) }
          callback(null, chunk)
        },
      })
      await pipeline(body, meter, createWriteStream(part))
    } catch (error) {
      await fs.rm(part, { force: true })
      throw new Error(`Could not download ${pin.label}: ${error.message}`)
    }
    if (hash.digest('hex') !== pin.sha256) {
      await fs.rm(part, { force: true })
      throw new Error(`${pin.label}: the download does not match its SHA-256 pin; nothing was changed.`)
    }
    await fs.rename(part, target)
  }

  const unpack = async (archive, into) => {
    await fs.mkdir(into, { recursive: true })
    const unpacked = await run('/usr/bin/tar', ['-xzf', archive, '-C', into], { env: { PATH: TOOL_PATH }, timeoutMs: 120_000 })
    if (unpacked.code !== 0) throw new Error(`${path.basename(archive)} could not be unpacked: ${lastLines(unpacked.stderr)}`)
  }

  /** (3) A new machine: created and provisioned offline, stopped, then the stamp. On failure no machine is left. */
  const setUp = async (ctx) => {
    const l = layout(ctx)
    await fs.rm(l.stamp, { force: true })
    await deleteVm(ctx)
    try {
      for (const folder of [l.lima, l.cli, l.home, l.dockerConfig]) await fs.rm(folder, { recursive: true, force: true })
      await unpack(path.join(l.downloads, pins.lima.file), l.lima)
      await unpack(path.join(l.downloads, pins.cli.file), ctx.dir)
      await fs.mkdir(l.home, { recursive: true })
      await fs.mkdir(l.dockerConfig, { recursive: true })
      await fs.writeFile(path.join(l.dockerConfig, 'config.json'), '{}\n')
      await fs.mkdir(l.limaHome, { recursive: true })
      await fs.writeFile(l.createYaml, vmYaml(ctx, pins, []))
      ctx.progress({ message: 'Creating the virtual machine', percent: null })
      ctx.log('install: creating the virtual machine')
      let step = await limactl(ctx, ['start', '--name', INSTANCE, '--tty=false', l.createYaml], LIMITS.create)
      if (step.code !== 0) throw new Error(`The virtual machine could not be created: ${lastLines(step.stderr)}`)
      ctx.progress({ message: 'Installing Docker in the virtual machine', percent: null })
      ctx.log('install: installing Docker in the virtual machine')
      step = await limactl(ctx, ['copy', path.join(l.downloads, pins.engine.file), `${INSTANCE}:/tmp/docker-linux.tgz`], LIMITS.docker)
      if (step.code !== 0) throw new Error(`Docker could not be copied into the virtual machine: ${lastLines(step.stderr)}`)
      step = await limactl(ctx, ['shell', INSTANCE, 'sudo', 'sh', '-c', provisionScript()], LIMITS.create)
      if (step.code !== 0) throw new Error(`Docker could not be installed in the virtual machine: ${lastLines(step.stderr)}`)
      ctx.log(`install: Docker ${await waitForDocker(ctx, LIMITS.docker)} answers in the virtual machine`)
      await stopVm(ctx, { gracefulMs: LIMITS.stopGraceful, forcedMs: LIMITS.stopForced })
      await fs.writeFile(l.stamp, `${JSON.stringify({ pins: ownPins }, null, 2)}\n`)
      ctx.log('install: the virtual machine is set up and stopped')
    } catch (error) {
      await deleteVm(ctx).catch(() => undefined)
      throw error
    }
  }

  return {
    async install(ctx) {
      if (ctx.platform !== PLATFORM) throw new Error(TEXT.noBuild(ctx.platform))
      await checkSocketPaths(ctx)
      const l = layout(ctx)
      const stamped = await exists(l.stamp)
      if (!stamped) await clearUnfinished(ctx)
      await fs.mkdir(l.downloads, { recursive: true })
      const list = Object.values(pins)
      try {
        for (const [index, pin] of list.entries()) await download(ctx, pin, index, list.length)
      } finally {
        await removePartials(l)
      }
      if (await isSetUp(ctx)) ctx.log('install: the virtual machine is kept: its pinned files did not change')
      else await setUp(ctx)
      const keep = new Set(list.map((pin) => pin.file))
      for (const name of await fs.readdir(l.downloads)) {
        if (!keep.has(name)) await fs.rm(path.join(l.downloads, name), { recursive: true, force: true })
      }
    },

    async status(ctx) {
      if (!(await isSetUp(ctx))) return { ready: false, message: TEXT.notSetUp }
      const state = await vmState(ctx)
      if (state === 'Absent') return { ready: false, message: TEXT.notSetUp }
      return { ready: true, message: state === 'Running' ? TEXT.running : TEXT.stopped }
    },

    /**
     * The node stops, or the extension is turned off, updated or removed: bounded, inside core's 5 s, behind no action.
     * Every action in flight is cancelled (a start, or a stop action, which then answers with this one), and the machine
     * stopped by force; with nothing in flight, graceful for 3 s first.
     */
    stop(ctx) {
      const forced = cancel(['start', 'stop'])
      const listMs = LIMITS.lifecycleList
      const stopping = stopVm(ctx, forced
        ? { forced, forcedMs: LIMITS.lifecycleGraceful + LIMITS.lifecycleForced, listMs }
        : { gracefulMs: LIMITS.lifecycleGraceful, forcedMs: LIMITS.lifecycleForced, listMs })
      lifecycleStop = stopping
      queue = Promise.all([queue, stopping.catch(() => undefined)]).then(() => undefined)
      return stopping
    },

    actions: {
      start(ctx, input) {
        return enqueue('start', async (signal) => {
          const goOn = () => { if (signal.aborted) throw new Error(TEXT.cancelled) }
          goOn()
          const hostFolders = hostFoldersOf(input?.json)
          await checkSocketPaths(ctx)
          if (!(await isSetUp(ctx))) throw new Error(TEXT.notSetUp)
          const state = await vmState(ctx)
          goOn()
          if (state === 'Absent') throw new Error(TEXT.notSetUp)
          if (state !== 'Running') {
            if (state !== 'Stopped') await limactl(ctx, ['stop', '--force', INSTANCE], LIMITS.stopForced, signal)
            goOn()
            // The folders apply at each start: the machine's own lima.yaml is rewritten while it is stopped.
            await fs.writeFile(path.join(layout(ctx).instance, 'lima.yaml'), vmYaml(ctx, pins, hostFolders))
            ctx.log(`start: starting the virtual machine with ${hostFolders.length} shared folder(s)`)
            const started = await limactl(ctx, ['start', INSTANCE, '--tty=false'], LIMITS.boot, signal)
            goOn()
            if (started.code !== 0) throw new Error(`the virtual machine did not start: ${lastLines(started.stderr)}`)
          }
          await waitForDocker(ctx, LIMITS.docker, signal)
          return endpointOf(ctx)
        })
      },
      stop(ctx) {
        // A start in flight or queued is cancelled; the machine it began is then stopped by force.
        const forced = cancel(['start'])
        return enqueue('stop', async (signal) => {
          if (!signal.aborted) await stopVm(ctx, { gracefulMs: LIMITS.stopGraceful, forcedMs: LIMITS.stopForced, forced, signal })
          // Joined by the lifecycle stop: it stops the machine, and this stop answers with it.
          if (signal.aborted) await lifecycleStop
          return {}
        })
      },
    },
  }
}

export default createComputerEngine()
