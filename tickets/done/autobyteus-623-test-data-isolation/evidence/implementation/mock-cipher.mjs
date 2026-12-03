// The ciphertext Chromium's macOS OSCrypt produces for <text> with the mock keychain's password ("mock_password"):
// "v10" + AES-128-CBC(PBKDF2-SHA1(password, "saltysalt", 1003, 16), IV = 16 spaces). Usage: node mock-cipher.mjs <text>
import crypto from 'node:crypto'
const key = crypto.pbkdf2Sync('mock_password', 'saltysalt', 1003, 16, 'sha1')
const cipher = crypto.createCipheriv('aes-128-cbc', key, Buffer.alloc(16, ' '))
console.log(Buffer.concat([Buffer.from('v10'), cipher.update(process.argv[2], 'utf8'), cipher.final()]).toString('hex'))
