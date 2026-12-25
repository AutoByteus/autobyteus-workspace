// The "AutoByteus node" of the design: carries the encrypted stream to the storage computer; the door is another process (as designed).
// Then it uses the mounted folder itself, as the server does today.
import net from 'node:net'; import fs from 'node:fs'; import { spawn, execFileSync } from 'node:child_process'
import { createPrivateKey, createPublicKey } from 'node:crypto'
import { openStream, fingerprint } from './stream.mjs'
const keys = JSON.parse(fs.readFileSync('./keys.json')); const load = (id) => ({ id, key: createPrivateKey(keys[id].key), publicKey: createPublicKey(createPrivateKey(keys[id].key)), cert: keys[id].pem, certKey: keys[id].pem, fingerprint: fingerprint(keys[id].pem) })
const A = load('A'), B = load('B'), M = '/Volumes/autobyteus-files/projects', token = fs.readFileSync('./tok', 'utf8').trim(), H = '/usr/local/lib/autobyteus-files/helper'
const log=console.log
fs.rmSync('./n.sock', { force: true })
net.createServer(async (s) => { s.on('error', () => {}); try { const st = await openStream({ url: 'ws://127.0.0.1:47834/stream', me: B, peer: A, opening: { share: 'projects', uid: process.getuid(), gid: process.getgid(), token } })
  st.pipe(s); s.pipe(st); st.on('close', () => s.destroy()); st.on('error', () => s.destroy()); s.on('close', () => st.destroy()) } catch (e) { log('stream: ' + e.message); s.destroy() } }).listen('./n.sock')
