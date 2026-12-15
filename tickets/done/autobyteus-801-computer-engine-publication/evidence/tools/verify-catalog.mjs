// usage: node verify-catalog.mjs <catalog json> <sig file> <public key pem file> [more pem files that must be identical]
import { createPublicKey, verify, createHash } from 'node:crypto'
import fs from 'node:fs'
const [catalogFile, sigFile, ...pems] = process.argv.slice(2)
const bytes = fs.readFileSync(catalogFile)
const sigText = fs.readFileSync(sigFile, 'utf8')
const sig = Buffer.from(sigText, 'base64')
console.log('signature file: %d chars, %d decoded bytes, base64 round trip %s, trailing newline %s', sigText.length, sig.length, sig.toString('base64') === sigText, /\n$/.test(sigText))
for (const p of pems) {
  const key = createPublicKey(fs.readFileSync(p))
  const der = key.export({ type: 'spki', format: 'der' })
  console.log('%s: type=%s fingerprint sha256(spki der)=%s -> verify=%s', p, key.asymmetricKeyType, createHash('sha256').update(der).digest('hex'), verify(null, bytes, key, sig))
}
