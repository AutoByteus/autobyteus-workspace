// Round 4's throwaway signed catalog: the two packages packed from a fresh clone of 72e6baf, and the four published
// packages byte for byte (their catalog entries unchanged but for the address). Served inside the test machine.
import fs from 'node:fs'; import path from 'node:path'; import { createHash, generateKeyPairSync, sign } from 'node:crypto'
const [published, fresh, publishedCatalog, out] = process.argv.slice(2)
const base = 'http://127.0.0.1:8781'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
fs.mkdirSync(path.join(out, 'catalog'), { recursive: true })
const put = (file) => { const bytes = fs.readFileSync(file); fs.writeFileSync(path.join(out, 'catalog', path.basename(file)), bytes); return sha(bytes) }
const extensions = []
for (const entry of JSON.parse(fs.readFileSync(publishedCatalog, 'utf8')).extensions) {
  const name = entry.packageUrl.split('/').pop()
  if (put(path.join(published, name)) !== entry.sha256) throw new Error(`hash of ${name}`)
  extensions.push({ ...entry, packageUrl: `${base}/${name}` })
}
for (const id of ['shared-file-system', 'desktop-control']) {
  const description = JSON.parse(fs.readFileSync(path.join(fresh, id, 'extension.json'), 'utf8'))
  const name = `${id}-${description.version}.tar.gz`
  extensions.push({ ...description, packageUrl: `${base}/${name}`, sha256: put(path.join(fresh, 'dist', name)) })
}
const keys = generateKeyPairSync('ed25519')
const catalog = Buffer.from(JSON.stringify({ extensions }))
fs.writeFileSync(path.join(out, 'catalog', 'extensions-catalog.json'), catalog)
fs.writeFileSync(path.join(out, 'catalog', 'extensions-catalog.json.sig'), sign(null, catalog, keys.privateKey).toString('base64'))
const pem = keys.publicKey.export({ type: 'spki', format: 'pem' }).trim()
fs.writeFileSync(path.join(out, 'gnome-shell-key.conf'), `[Service]\nEnvironment="AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY=${pem.replaceAll('\n', '\\n')}"\n`)
for (const e of extensions) console.log(e.id, e.version, 'contract', e.contractVersion, e.sha256.slice(0, 12))
