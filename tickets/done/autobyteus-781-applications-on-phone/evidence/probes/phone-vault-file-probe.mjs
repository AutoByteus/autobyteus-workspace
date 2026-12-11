// autobyteus-781 PROBE-03 (throwaway): can a paired phone's credential read the node's vault files through
// `GET /rest/node-files/content` (autobyteus-436, NAS-39)? Isolated test node (installed release's server package,
// own data root and HOME); records only HTTP status and byte counts, never file contents or credentials.
// Usage: node phone-vault-file-probe.mjs <evidence dir>
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'

const evidenceDir = path.resolve(process.argv[2] || '.')
const APP = '/Applications/AutoByteus.app'
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)) }) })
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'abt781-vault-')))
const home = path.join(root, 'home'); const data = path.join(root, 'data'); fs.mkdirSync(home); fs.mkdirSync(data)
const port = await freePort(); const node = `http://127.0.0.1:${port}`
fs.writeFileSync(path.join(data, '.env'), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${node}\n`)
const owner = { authorization: `Bearer own_${crypto.randomBytes(32).toString('base64url')}` }
let out = ''
const child = spawn(`${APP}/Contents/MacOS/AutoByteus`, [`${APP}/Contents/Resources/server/dist/app.js`, '--host', '127.0.0.1', '--port', String(port), '--data-dir', data], {
  cwd: `${APP}/Contents/Resources/server/dist`, stdio: 'pipe',
  env: { PATH: '/usr/bin:/bin', HOME: home, TMPDIR: os.tmpdir(), ELECTRON_RUN_AS_NODE: '1', NODE_ENV: 'test', OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9', AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: owner.authorization.slice(7) },
})
child.stdout.on('data', (c) => { out += c }); child.stderr.on('data', (c) => { out += c })
const result = { at: new Date().toISOString(), server: 'AutoByteus 1.5.16-beta.3 server package, isolated data root' }
try {
  const deadline = Date.now() + 180000
  while (!out.includes(`Server listening on 127.0.0.1:${port}`)) { if (child.exitCode !== null || Date.now() > deadline) throw new Error('node did not start'); await new Promise((r) => setTimeout(r, 250)) }
  const rest = async (method, route, body, headers = owner) => { const r = await fetch(`${node}/rest${route}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let j = null; try { j = JSON.parse(t) } catch {} return { status: r.status, body: j } }
  await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })
  const s = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'tailscale', serverBaseUrl: 'https://desktop.tailnet.ts.net/mobile', serverName: 'Probe Node' })
  const x = await rest('POST', '/remote-access/pairing-exchanges', { pairingCode: s.body?.payload?.pairingCode, serverBaseUrl: String(s.body?.mobileUrl).split('?', 1)[0], deviceName: 'Probe Phone' }, {})
  const phone = { authorization: `Bearer ${x.body?.credential}` }
  result.paired = x.status
  const files = fs.readdirSync(path.join(data, 'db')).filter((f) => /\.db$|secret\.key$/.test(f))
  result.files = {}
  for (const f of files) {
    const abs = path.join(data, 'db', f)
    const r = await fetch(`${node}/rest/node-files/content?path=${encodeURIComponent(abs)}`, { headers: phone })
    const bytes = (await r.arrayBuffer()).byteLength
    result.files[`<data>/db/${f}`] = { phoneStatus: r.status, bytesServed: bytes, sizeOnDisk: fs.statSync(abs).size }
  }
} catch (e) { result.error = String(e.message) } finally {
  if (child.exitCode === null) { child.kill('SIGTERM'); await new Promise((r) => { const t = setTimeout(() => { child.kill('SIGKILL'); r() }, 15000); child.once('close', () => { clearTimeout(t); r() }) }) }
  fs.rmSync(root, { recursive: true, force: true }); result.dataRootRemoved = !fs.existsSync(root)
  fs.writeFileSync(path.join(evidenceDir, 'probe03-results.json'), JSON.stringify(result, null, 2)); console.log(JSON.stringify(result, null, 1))
}
