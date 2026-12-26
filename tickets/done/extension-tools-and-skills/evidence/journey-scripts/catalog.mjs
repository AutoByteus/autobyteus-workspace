// A throwaway signed catalog: the published entries, with Desktop Control replaced by 2.0.0 packed from a clean clone.
import fs from 'node:fs'; import path from 'node:path'; import { createHash, generateKeyPairSync, sign } from 'node:crypto'
const [fresh, journey] = process.argv.slice(2)
const description = JSON.parse(fs.readFileSync(path.join(fresh, 'desktop-control', 'extension.json'), 'utf8'))
const name = `desktop-control-${description.version}.tar.gz`
const bytes = fs.readFileSync(path.join(fresh, 'dist', name))
const published = JSON.parse(fs.readFileSync(path.join(fresh, 'catalog.json'), 'utf8')).extensions
const extensions = published.map((entry) => entry.id !== 'desktop-control' ? entry
  : { ...description, packageUrl: `http://127.0.0.1:8781/${name}`, sha256: createHash('sha256').update(bytes).digest('hex') })
const keys = generateKeyPairSync('ed25519')
const catalog = Buffer.from(JSON.stringify({ extensions }))
for (const [file, content] of [[name, bytes], ['extensions-catalog.json', catalog], ['extensions-catalog.json.sig', sign(null, catalog, keys.privateKey).toString('base64')]]) {
  fs.writeFileSync(path.join(journey, 'catalog', file), content)
}
fs.writeFileSync(path.join(journey, 'in', 'catalog.pub.pem'), keys.publicKey.export({ type: 'spki', format: 'pem' }))
for (const e of extensions) if (e.id === 'desktop-control') console.log(e.id, e.version, 'contract', e.contractVersion, e.sha256.slice(0, 12), (e.agentTools ?? []).length, 'tools')
