// A catalog holding the real extension package, signed with a throwaway key, and the program's archive with its sum.
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import fs from 'node:fs/promises'
const [join, repo] = process.argv.slice(2)
const { packTarGz } = await import(`${repo}/scripts/lib/tar-gz.mjs`)
const rel = `${join}/rel`
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const pack = await fs.readFile(`${join}/shared-file-system-1.0.0.tar.gz`)
const description = JSON.parse(await fs.readFile(`${repo}/shared-file-system/extension.json`, 'utf8'))
await fs.writeFile(`${rel}/shared-file-system-1.0.0.tar.gz`, pack)
const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: 'http://127.0.0.1:8911/shared-file-system-1.0.0.tar.gz', sha256: sha(pack) }] }))
const keys = generateKeyPairSync('ed25519')
await fs.writeFile(`${rel}/extensions-catalog.json`, catalog)
await fs.writeFile(`${rel}/extensions-catalog.json.sig`, sign(null, catalog, keys.privateKey).toString('base64'))
await fs.writeFile(`${rel}/catalog.pub`, keys.publicKey.export({ type: 'spki', format: 'pem' }))
const archive = packTarGz([{ name: 'autobyteus-file-server', data: await fs.readFile(`${join}/autobyteus-file-server`) }])
const name = 'autobyteus-file-server-0.3.0-dev-linux-arm64.tar.gz'
await fs.writeFile(`${rel}/${name}`, archive)
await fs.writeFile(`${rel}/SHA256SUMS`, `${sha(archive)}  ${name}\n`)
console.log('catalog and program ready')
