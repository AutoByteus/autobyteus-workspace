// IMP-15 • autobyteus-792 IR-004 • 2026-12-13 • fd2d8482e5 • Node 22 on macOS, isolated HOME
// From the ticket: env -i PATH="$PATH" HOME=<empty scratch> node --experimental-transform-types evidence/IMP-15-contracts.mjs
// Design premises, not a WSL run. No Windows, Electron, real mounts, network, keys or system settings.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { mkdir, mkdtemp, rm, writeFile, readFile, realpath } from 'node:fs/promises'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const root = new URL('../../../../', import.meta.url)
const core = new URL('autobyteus-server-ts/src/', root)
const moduleAt = (name) => import(new URL(name, core))
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(core.href) && specifier.endsWith('.js')) {
      if (specifier === '../logging/server-app-logger.js') {
        return { shortCircuit: true, url: 'data:text/javascript,export const createServerLogger=()=>({warn:console.warn})' }
      }
      return next(specifier.slice(0, -3) + '.ts', context)
    }
    return next(specifier, context)
  },
})

// F1: model C-W1's stated environment inheritance. Only the server imports the real intake.
// The variable holds a literal non-secret marker, never an actual credential.
const variable = 'AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL'
const intake = new URL('node-access/launch-credential-intake.ts', core)
const launched = { [variable]: 'test-marker' }
function inherited(source) {
  const child = spawnSync(process.execPath, ['--experimental-transform-types', '--input-type=module', '-e',
    source + '; console.log(Object.hasOwn(process.env, "' + variable + '"))'], { env: launched, encoding: 'utf8' })
  assert.equal(child.status, 0, child.stderr)
  return JSON.parse(child.stdout)
}
const inServer = inherited('await import(' + JSON.stringify(intake.href) + ')')
const inSibling = inherited('')
console.log('F1 inherited marker after server intake:', inServer, '; separate desktop child:', inSibling)
assert.equal(inServer, false)
assert.equal(inSibling, true)

// F2: real 808 mutations with an in-memory core store and no running VM. Model a C-W2 record
// write failing or an interruption immediately after the core mutation. A missing mount is
// represented by the empty directory DS-B2 creates before mount, under our scratch folder.
const { SharedFolders } = await moduleAt('computers/shared-folders.ts')
const home = await realpath(await mkdtemp(path.join(process.env.HOME, 'imp15-')))
try {
  const folder = path.join(home, 'Tax 2025')
  const record = path.join(home, 'windows-shared-folders.json')
  await mkdir(folder)
  await writeFile(record, JSON.stringify({ folders: [{ windowsPath: 'D:\\Tax 2025', writable: true }] }))
  const atRestart = async () => JSON.parse(await readFile(record, 'utf8')).folders[0]
  let state = { sharedRoot: { writable: false }, added: [{ name: 'Tax', path: folder, writable: true }] }
  const removed = []
  const folders = new SharedFolders({
    store: { read: async () => state, write: async next => { state = next } },
    engine: { applied: () => null },
    places: { home, platform: 'linux', appDataDir: path.join(home, 'data'), testVault: null },
  })
  folders.onRemoved(name => removed.push(name))
  const empty = (await folders.view()).added[0]
  console.log('F2 empty directory without mount: core missing =', empty.missing)
  assert.equal(empty.missing, false)
  const original = state
  const changed = await folders.setAccess('Tax', false)
  console.log('F2 before record on downgrade: core writable =', changed.writable, '; C-W2 writable =', (await atRestart()).writable)
  assert.equal(changed.writable, false)
  assert.equal((await atRestart()).writable, true)
  state = original  // A separate Remove starting with both records writable.
  await folders.remove('Tax')
  const after = await folders.view()
  console.log('F2 before record on Remove: core entries =', after.added.length, '; onRemoved =', removed.join(), '; C-W2 =', await atRestart())
  assert.equal(after.added.length, 0)
  assert.deepEqual(removed, ['Tax'])
  assert.equal((await atRestart()).writable, true)
} finally {
  await rm(home, { recursive: true })
}

// F3: default "With AutoByteus" image selection with the DS-B2 environment and no advanced override.
const { computerNodeImage, plainComputerImage } = await moduleAt('computers/computer-images.ts')
const settings = { AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1', AUTOBYTEUS_SERVER_HOST: 'http://localhost:29695',
  AUTOBYTEUS_SERVER_PORT: '29695', AUTOBYTEUS_WSL_NETWORKING: 'nat', AUTOBYTEUS_BIND_HOST: '127.0.0.1' }
const pick = () => computerNodeImage(key => settings[key])
console.log('F3 DS-B2 plain image known =', Boolean(plainComputerImage()), '; With AutoByteus image =', pick())
assert.ok(plainComputerImage())
assert.equal(pick(), null)
settings.AUTOBYTEUS_RELEASE_VERSION = '1.5.17'
console.log('F3 with release setting:', pick())
assert.equal(pick(), 'autobyteus/autobyteus-server:1.5.17')

// F4: DS-B12's NAT report vs the existing autobyteus-22 D.2 access code cases.
const { thisComputerAddressesOf, recognizeNodeKind } =
  await import(new URL('autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts', root))
const nat = { runsInContainer: false, wslNetworking: 'nat', localNetwork: null, vpnAddresses: [], tailscale: null }
const mirrored = { ...nat, wslNetworking: 'mirrored', localNetwork: { addresses: ['192.168.1.20'] },
  tailscale: { address: '100.101.102.103' } }
const kind = (host, facts) => recognizeNodeKind({
  isEmbeddedEntry: false, targetNetwork: { runsInContainer: true, wslNetworking: null },
  targetBaseUrl: 'http://' + host + ':8001', thisComputerAddresses: thisComputerAddressesOf(facts),
})
for (const host of ['127.0.0.1', '192.168.1.20', '100.101.102.103', '192.168.1.50']) {
  console.log('F4 docker', host, 'nat:', kind(host, nat), 'mirrored:', kind(host, mirrored))
}
assert.equal(kind('127.0.0.1', nat), 'local_container')
assert.equal(kind('192.168.1.50', nat), 'remote')
for (const host of ['192.168.1.20', '100.101.102.103']) {
  assert.equal(kind(host, nat), 'remote')
  assert.equal(kind(host, mirrored), 'local_container')
}
