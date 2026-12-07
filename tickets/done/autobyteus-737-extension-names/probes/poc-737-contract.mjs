// autobyteus-737 data-contract proof (throwaway files only; never the founder's data).
// Usage: node poc-737-contract.mjs <released-server-pkg-dir> <private-network-1.0.0.tar.gz> <work-dir>
// 1. Builds a released-shape node data folder: <data>/extensions/{state.json, private-network/{package,data,extension.log}}
//    from the REAL released 1.0.0 package, plus <data>/remote-collaboration/peers.json with every released row shape.
// 2. Applies the proposed migrations (prototype): extension id private-network -> tailscale; peers.json rows with a
//    machine get provider "tailscale".
// 3. Validates with the RELEASED readers (v1.5.15-beta.10 dist) and by loading the released 1.0.0 server part from the
//    moved folder and calling its status().
import fs from 'node:fs/promises'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const [pkgDir, tarball, work] = process.argv.slice(2)
const NEW = 'private-network-tailscale'
const data = path.join(work, 'data')
const ext = path.join(data, 'extensions')
const out = []
const say = (line) => { out.push(line); console.log(line) }

await fs.rm(work, { recursive: true, force: true })
await fs.mkdir(path.join(ext, 'private-network', 'package'), { recursive: true })
execFileSync('tar', ['-xzf', tarball, '-C', path.join(ext, 'private-network', 'package')])
// What install() leaves in ctx.dir (server/index.mjs header): installation.json, last-machine.json, state/ (membership).
const dir = path.join(ext, 'private-network', 'data')
await fs.mkdir(path.join(dir, 'state'), { recursive: true })
await fs.writeFile(path.join(dir, 'state', 'tailscaled.state'), 'synthetic-membership\n')
await fs.mkdir(path.join(dir, 'program'), { recursive: true }); await fs.writeFile(path.join(dir, 'program', 'autobyteus-network'), '#!/bin/sh\nexit 1\n', { mode: 0o755 })
await fs.writeFile(path.join(dir, 'installation.json'), JSON.stringify({ programVersion: '0.1.0', binary: 'autobyteus-network' }, null, 2) + '\n')
await fs.writeFile(path.join(dir, 'last-machine.json'), JSON.stringify({ name: 'mac-mini', ip: '100.64.0.7', account: 'alex@example.com' }) + '\n')
await fs.writeFile(path.join(ext, 'private-network', 'extension.log'), 'install: network program 0.1.0 ready\n')
await fs.writeFile(path.join(ext, 'state.json'), JSON.stringify({ 'private-network': { enabled: true }, 'voice-input': { enabled: false } }) + '\n')
await fs.mkdir(path.join(data, 'remote-collaboration'), { recursive: true })
const peers = { peers: [
  // pair made before node keys (the peers-to-node-keys migration's rows): no publicKey/machine/account/relation
  { nodeId: 'srv_aaaaaaaaaaaaaaaa', name: 'old-peer', address: 'http://192.168.2.20:29695', addedAt: '2026-10-01T10:00:00.000Z' },
  // paired by plain address with a node key
  { nodeId: 'srv_bbbbbbbbbbbbbbbb', name: 'lan-peer', publicKey: 'pk-b', address: 'http://192.168.2.21:29695', machine: null, account: null, relation: 'teammate', addedAt: '2026-11-30T10:00:00.000Z' },
  // paired over the private network (Tailscale): machine + account
  { nodeId: 'srv_cccccccccccccccc', name: 'ts-peer', publicKey: 'pk-c', address: 'http://100.64.0.9:8000', machine: 'nXyZ123CNTRL', account: 'alex@example.com', relation: 'own', sandbox: true, addedAt: '2026-12-01T10:00:00.000Z' },
] }
await fs.writeFile(path.join(data, 'remote-collaboration', 'peers.json'), JSON.stringify(peers, null, 2) + '\n')
say(`fixture: ${ext}/private-network (released 1.0.0 package), state.json, peers.json with 3 row shapes`)

// ---- prototype migrations
const renameExtension = async () => {
  const from = path.join(ext, 'private-network'); const to = path.join(ext, NEW)
  const exists = async (p) => fs.access(p).then(() => true, () => false)
  if (!(await exists(from))) return 'nothing to move'
  if (await exists(to)) return 'both present: left as they are (warning)'
  await fs.rename(from, to)                                   // same filesystem: atomic folder move keeps data/state
  const manifest = path.join(to, 'package', 'extension.json')
  const description = JSON.parse(await fs.readFile(manifest, 'utf8'))
  description.id = NEW                                // only the id; the 1.1.0 update brings name/texts
  await fs.writeFile(`${manifest}.tmp`, JSON.stringify(description, null, 2) + '\n'); await fs.rename(`${manifest}.tmp`, manifest)
  const stateFile = path.join(ext, 'state.json')
  const states = JSON.parse(await fs.readFile(stateFile, 'utf8'))
  if (states['private-network'] && !states[NEW]) { states[NEW] = states['private-network']; delete states['private-network'] }
  await fs.writeFile(`${stateFile}.tmp`, JSON.stringify(states) + '\n'); await fs.rename(`${stateFile}.tmp`, stateFile)
  return 'moved'
}
const providerOnPeers = async () => {
  const file = path.join(data, 'remote-collaboration', 'peers.json')
  const doc = JSON.parse(await fs.readFile(file, 'utf8'))
  let changed = 0
  for (const row of doc.peers) if (typeof row.machine === 'string' && row.provider === undefined) { row.provider = NEW; changed++ }
  await fs.writeFile(`${file}.tmp`, JSON.stringify(doc, null, 2) + '\n'); await fs.rename(`${file}.tmp`, file)
  return changed
}
say(`migration extension id: ${await renameExtension()}`)
say(`migration again (idempotent): ${await renameExtension()}`)
say(`migration peers provider: ${await providerOnPeers()} row(s) changed; again: ${await providerOnPeers()}`)

// ---- validate with the released readers
const dist = (rel) => import(pathToFileURL(path.join(pkgDir, 'dist', rel)).href)
const { readExtensionDescription } = await dist('extensions/domain/extension-description.js')
const { ExtensionStateStore } = await dist('extensions/storage/extension-state-store.js')
const described = readExtensionDescription(JSON.parse(await fs.readFile(path.join(ext, NEW, 'package', 'extension.json'), 'utf8')))
say(`released reader: id=${described.id} name="${described.name}" version=${described.version} provides=${described.provides} (folder ${NEW}: ${described.id === NEW ? 'matches' : 'MISMATCH'})`)
const store = new ExtensionStateStore(ext)
say(`released state store: packagedIds=${JSON.stringify(await store.packagedIds())} states=${JSON.stringify(await store.read())}`)
say(`membership kept: ${await fs.readFile(path.join(ext, NEW, 'data', 'state', 'tailscaled.state'), 'utf8').then((s) => s.trim())}`)

// the released 1.0.0 server part, loaded from the moved folder, with ctx.dir = the moved data folder
const part = (await import(pathToFileURL(path.join(ext, NEW, 'package', 'server', 'index.mjs')).href)).default
const ctx = { dir: path.join(ext, NEW, 'data'), platform: `${process.platform}-${process.arch}`, log: () => {}, privateNetwork: { callerSocketPath: null, nodePort: null } }
const status = await part.status(ctx)
say(`released 1.0.0 server part from ${NEW}/: status ready=${status.ready} message="${status.message}" actions=${Object.keys(part.actions).join(',')}`)

const peersDoc = JSON.parse(await fs.readFile(path.join(data, 'remote-collaboration', 'peers.json'), 'utf8'))
say(`peers after: ${peersDoc.peers.map((p) => `${p.name}:${p.machine ?? '-'}/${p.provider ?? '-'}`).join(' ')}`)
await fs.writeFile(path.join(work, 'poc-result.txt'), out.join('\n') + '\n')
