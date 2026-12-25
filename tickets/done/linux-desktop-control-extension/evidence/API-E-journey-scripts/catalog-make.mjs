// Scratch (API-REV-001): a signed development catalog of the unmodified package packed from a fresh clone of b1a03e4.
import fs from 'node:fs'; import path from 'node:path'; import { createHash, generateKeyPairSync, sign } from 'node:crypto'
const J = path.dirname(new URL(import.meta.url).pathname)
const source = path.resolve(J, '../fresh-extensions')
const name = 'desktop-control-1.0.0.tar.gz'
const bytes = fs.readFileSync(path.join(source, 'dist', name))
const description = JSON.parse(fs.readFileSync(path.join(source, 'desktop-control', 'extension.json'), 'utf8'))
const keys = generateKeyPairSync('ed25519')
const sha256 = createHash('sha256').update(bytes).digest('hex')
const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `http://127.0.0.1:8781/${name}`, sha256 }] }))
fs.writeFileSync(path.join(J, 'catalog', name), bytes)
fs.writeFileSync(path.join(J, 'catalog', 'extensions-catalog.json'), catalog)
fs.writeFileSync(path.join(J, 'catalog', 'extensions-catalog.json.sig'), sign(null, catalog, keys.privateKey).toString('base64'))
fs.writeFileSync(path.join(J, 'in', 'catalog.pub.pem'), keys.publicKey.export({ type: 'spki', format: 'pem' }))
console.log('package sha256', sha256)
