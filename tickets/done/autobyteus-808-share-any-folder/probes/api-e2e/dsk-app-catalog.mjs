#!/usr/bin/env node
// API/E2E (autobyteus-808 DSK-APP) temporary probe (from autobyteus-770 ui01-catalog.mjs): a development extension catalog on loopback HTTP for an isolated
// packaged AutoByteus, with the real Computer Engine package packed by the extensions repository's own `pack.mjs`.
// It is signed with a throwaway Ed25519 key that exists only in memory (the documented developer override
// AUTOBYTEUS_EXTENSIONS_CATALOG_URL / _PUBLIC_KEY, as autobyteus-516's UI journey used).
//
//   node dsk-app-catalog.mjs --extensions-repo=<autobyteus-extensions checkout> --state-dir=<new folder>
//
// Writes <state-dir>/catalog.json (URL, public key PEM, package SHA-256; no secret) and serves until killed.
import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { generateKeyPairSync, sign } from 'node:crypto'
import { pathToFileURL } from 'node:url'

const arg = (name) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3)
const repo = arg('extensions-repo')
const stateDir = arg('state-dir')
if (!repo || !stateDir) { console.error('usage: dsk-app-catalog.mjs --extensions-repo=<dir> --state-dir=<dir>'); process.exit(2) }
await fs.mkdir(stateDir, { recursive: true })
const { packExtension } = await import(pathToFileURL(path.join(repo, 'scripts', 'pack.mjs')).href)
const packed = await packExtension('computer-engine', { outDir: path.join(stateDir, 'packages') })
const name = path.basename(packed.file)
const files = new Map([[name, await fs.readFile(packed.file)]])
const keys = generateKeyPairSync('ed25519')
const server = http.createServer()
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
const bytes = Buffer.from(JSON.stringify({ extensions: [{ ...packed.description, packageUrl: `${base}/pkg/${name}`, sha256: packed.sha256 }] }))
files.set('extensions-catalog.json', bytes)
files.set('extensions-catalog.json.sig', Buffer.from(sign(null, bytes, keys.privateKey).toString('base64')))
const requests = []
server.on('request', (request, response) => {
  const url = new URL(request.url, base)
  requests.push(`${new Date().toISOString()} ${request.method} ${url.pathname}`)
  if (url.pathname === '/control/requests') { response.end(requests.join('\n')); return }
  const body = files.get(url.pathname.startsWith('/pkg/') ? url.pathname.slice(5) : url.pathname.slice(1))
  if (!body) { response.statusCode = 404; response.end(); return }
  response.end(body)
})
const info = { pid: process.pid, catalogUrl: `${base}/extensions-catalog.json`, publicKeyPem: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
  package: { name, sha256: packed.sha256, version: packed.description.version } }
await fs.writeFile(path.join(stateDir, 'catalog.json'), JSON.stringify(info, null, 2))
console.log(JSON.stringify({ ready: true, catalogUrl: info.catalogUrl, package: info.package }))
