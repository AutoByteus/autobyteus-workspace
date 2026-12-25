// A test catalog of my own packed extension, signed with a throwaway key, and my own program builds with their sums.
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import fs from 'node:fs/promises'
const W = process.argv[2]
const { packTarGz } = await import(`${W}/ext/scripts/lib/tar-gz.mjs`)
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const name = 'shared-file-system-1.0.0.tar.gz'
const pack = await fs.readFile(`${W}/ext/dist/${name}`)
await fs.writeFile(`${W}/rel/${name}`, pack)
const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...JSON.parse(await fs.readFile(`${W}/ext/shared-file-system/extension.json`, 'utf8')), packageUrl: `http://127.0.0.1:8911/${name}`, sha256: sha(pack) }] }))
const keys = generateKeyPairSync('ed25519')
await fs.writeFile(`${W}/rel/extensions-catalog.json`, catalog)
await fs.writeFile(`${W}/rel/extensions-catalog.json.sig`, sign(null, catalog, keys.privateKey).toString('base64'))
await fs.writeFile(`${W}/rel/catalog.pub`, keys.publicKey.export({ type: 'spki', format: 'pem' }))
const sums = []
for (const platform of ['linux-arm64', 'darwin-arm64']) {
  const archive = packTarGz([{ name: 'autobyteus-file-server', data: await fs.readFile(`${W}/fsbin/${platform}/autobyteus-file-server`) }])
  const file = `autobyteus-file-server-0.3.0-dev-${platform}.tar.gz`
  await fs.writeFile(`${W}/rel/${file}`, archive)
  sums.push(`${sha(archive)}  ${file}`)
}
await fs.writeFile(`${W}/rel/SHA256SUMS`, sums.join('\n') + '\n')
console.log('release folder ready')
