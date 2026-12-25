// A throwaway signed catalog of the package packed from a fresh clone (the machine's, served inside it).
import fs from 'node:fs'; import path from 'node:path'; import { createHash, generateKeyPairSync, sign } from 'node:crypto'
const source = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../fresh-extensions')
const out = '/var/tmp/ab60-vm-round2/guest'
const name = 'desktop-control-1.0.0.tar.gz'
const bytes = fs.readFileSync(path.join(source, 'dist', name))
const description = JSON.parse(fs.readFileSync(path.join(source, 'desktop-control', 'extension.json'), 'utf8'))
const keys = generateKeyPairSync('ed25519')
const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `http://127.0.0.1:8781/${name}`, sha256: createHash('sha256').update(bytes).digest('hex') }] }))
fs.writeFileSync(path.join(out, 'catalog', name), bytes)
fs.writeFileSync(path.join(out, 'catalog', 'extensions-catalog.json'), catalog)
fs.writeFileSync(path.join(out, 'catalog', 'extensions-catalog.json.sig'), sign(null, catalog, keys.privateKey).toString('base64'))
const pem = keys.publicKey.export({ type: 'spki', format: 'pem' }).trim()
fs.writeFileSync(path.join(out, "ab60.conf"), "AUTOBYTEUS_EXTENSIONS_CATALOG_URL=http://127.0.0.1:8781/extensions-catalog.json\n")
fs.writeFileSync(path.join(out, "profile-key.sh"), `export AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY='${pem}'\n`)
console.log('package sha256', createHash('sha256').update(bytes).digest('hex'))
