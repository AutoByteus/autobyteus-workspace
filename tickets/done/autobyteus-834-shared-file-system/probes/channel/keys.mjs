import { generateKeyPairSync } from 'node:crypto'; import fs from 'node:fs'
const { selfSignedCertificate } = await import(process.env.CERT)
const one = () => ({ key: generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }), pem: selfSignedCertificate() })
fs.writeFileSync('keys.json', JSON.stringify({ A: one(), B: one() }))
