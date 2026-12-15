// usage: node add-entry.mjs <catalog.json> <packed extension.json> <release .sha256 file>
import fs from 'node:fs'
const [catalogFile, extensionJson, shaFile] = process.argv.slice(2)
const old = fs.readFileSync(catalogFile, 'utf8')
const catalog = JSON.parse(old)
// 1. the serializer must reproduce the existing file exactly, else stop
const roundTrip = JSON.stringify(catalog, null, 2) + '\n'
if (roundTrip !== old) { console.error('round trip differs: refusing to rewrite'); process.exit(1) }
const description = JSON.parse(fs.readFileSync(extensionJson, 'utf8'))
if (catalog.extensions.some((e) => e.id === description.id)) { console.error('already listed'); process.exit(1) }
const shaLine = fs.readFileSync(shaFile, 'utf8').trim()
const m = /^([0-9a-f]{64})  (computer-engine-1\.0\.0\.tar\.gz)$/.exec(shaLine)
if (!m) { console.error('unexpected .sha256 content'); process.exit(1) }
const entry = {
  ...description,
  packageUrl: `https://github.com/AutoByteus/autobyteus-extensions/releases/download/computer-engine-v${description.version}/${m[2]}`,
  sha256: m[1],
}
catalog.extensions.push(entry)
fs.writeFileSync(catalogFile, JSON.stringify(catalog, null, 2) + '\n')
console.log('added', entry.id, entry.version, entry.sha256)
