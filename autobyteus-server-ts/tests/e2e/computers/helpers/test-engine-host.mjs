#!/usr/bin/env node
/**
 * Runs a test engine for the computers' live suites (autobyteus-770; `test-engine.ts`): it loads a Computer Engine
 * package's server part (`<package>/server/index.mjs`) as a node would, installs it into `--dir` (its `ctx.dir`) and
 * `--short-dir` (its `ctx.shortDir`; resolved socket paths must be under 104 bytes on Apple silicon Macs or 108 bytes
 * on Linux x86_64; Linux also needs QEMU, access to KVM and an SSH client), and
 * starts the engine with the shared folders given: `--share-ro <folder>` (read-only) and `--share-rw <folder>` (writable),
 * each at the mount point a node gives it (autobyteus-808 C-2, `vmPathOf`): `/host/r<real path>` or `/host/w<real path>`.
 * A node binds a computer's folders from there: its computers folder (in its data root) and AutoByteus-Shared (in its
 * HOME) from `/host/w`, an added "Read" folder from `/host/r`. Use dedicated, disposable test directories only. Never
 * export the host's temporary directory, user home, worktree, private app data or vault. These stand-ins do not
 * prove the real provider's exact grants. It prints the three settings the suites read, then keeps the engine
 * running until it gets SIGINT or SIGTERM, when it stops the engine (the part's own bounded stop). With `--remove` it
 * also deletes the machine and both folders then (by their exact paths).
 *
 *   AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=<folder of the pinned files, optional> \
 *     node test-engine-host.mjs --package <extensions repo>/computer-engine --dir <dir> --short-dir <short dir> \
 *       --share-rw <test computers folder> --share-rw <test AutoByteus-Shared> [--share-ro <test input>]… [--remove]
 *
 * It runs nothing on the host's Docker. Everything it creates is in the two folders.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const args = process.argv.slice(2)
const one = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const all = (name) => args.flatMap((value, i) => (args[i - 1] === name ? [value] : []))
const packageDir = one('--package')
const dir = one('--dir')
const shortDir = one('--short-dir')
if (!packageDir || !dir || !shortDir) {
  console.error('usage: test-engine-host.mjs --package <dir> --dir <dir> --short-dir <dir> [--share-ro <dir>]… [--share-rw <dir>]… [--remove]')
  process.exit(2)
}
const shared = (folder, writable) => {
  const real = fs.realpathSync(folder)
  return { path: real, writable, mountPoint: `${writable ? '/host/w' : '/host/r'}${real}` }
}
const hostFolders = [
  ...all('--share-ro').map((folder) => shared(folder, false)),
  ...all('--share-rw').map((folder) => shared(folder, true)),
]
const stamp = () => new Date().toISOString()
const ctx = {
  dir: path.resolve(dir),
  shortDir: path.resolve(shortDir),
  platform: `${process.platform}-${process.arch}`,
  log: (line) => console.log(`${stamp()} [engine] ${line}`),
  progress: ({ message, percent }) => console.log(`${stamp()} [progress] ${message}${percent === null ? '' : ` ${percent}%`}`),
}
fs.mkdirSync(ctx.dir, { recursive: true })

const part = (await import(pathToFileURL(path.join(packageDir, 'server', 'index.mjs')).href)).default
let stopping = false
const stopAndExit = async (signal) => {
  if (stopping) return
  stopping = true
  console.log(`${stamp()} ${signal}: stopping the engine`)
  try { await part.actions.stop(ctx, { json: {}, bytes: null }) } catch (error) { console.log(`${stamp()} stop failed: ${error.message}`) }
  if (args.includes('--remove')) {
    const limactl = path.join(ctx.dir, 'lima', 'bin', 'limactl')
    if (fs.existsSync(limactl)) {
      try {
        execFileSync(limactl, ['delete', '--force', 'c'], { env: { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME: path.join(ctx.dir, 'home'), LIMA_HOME: ctx.shortDir }, stdio: 'inherit' })
      } catch (error) { console.log(`${stamp()} delete failed: ${error.message}`) }
    }
    fs.rmSync(ctx.shortDir, { recursive: true, force: true })
    fs.rmSync(ctx.dir, { recursive: true, force: true })
    console.log(`${stamp()} removed ${ctx.shortDir} and ${ctx.dir}`)
  }
  process.exit(0)
}
process.on('SIGINT', () => void stopAndExit('SIGINT'))
process.on('SIGTERM', () => void stopAndExit('SIGTERM'))

const installStarted = Date.now()
await part.install(ctx)
console.log(`${stamp()} installed in ${Date.now() - installStarted} ms`)
const startStarted = Date.now()
const endpoint = await part.actions.start(ctx, { json: { hostFolders }, bytes: null })
console.log(`${stamp()} started in ${Date.now() - startStarted} ms with ${hostFolders.length} shared folder(s)`)
console.log(`COMPUTER_LIVE_E2E_DOCKER_HOST=${endpoint.dockerHost}`)
console.log(`COMPUTER_LIVE_E2E_DOCKER_COMMAND=${endpoint.dockerCommand}`)
console.log(`COMPUTER_LIVE_E2E_DOCKER_CONFIG=${endpoint.dockerConfig}`)
console.log(`${stamp()} running; SIGINT or SIGTERM stops it`)
setInterval(() => {}, 60_000)
