// The "AutoByteus node" of the design: carries the encrypted stream to the storage computer; the door is another process (as designed).
// Then it uses the mounted folder itself, as the server does today.
import net from 'node:net'; import fs from 'node:fs'; import { spawn, execFileSync } from 'node:child_process'
import { createPrivateKey, createPublicKey } from 'node:crypto'
import { openStream, fingerprint } from './stream.mjs'
const keys = JSON.parse(fs.readFileSync('./keys.json')); const load = (id) => ({ id, key: createPrivateKey(keys[id].key), publicKey: createPublicKey(createPrivateKey(keys[id].key)), cert: keys[id].pem, certKey: keys[id].pem, fingerprint: fingerprint(keys[id].pem) })
const A = load('A'), B = load('B'), M = '/Volumes/autobyteus-files/projects', token = fs.readFileSync('./tok', 'utf8').trim(), H = '/usr/local/lib/autobyteus-files/helper'
const t0 = Date.now(), log = (l) => console.log(((Date.now() - t0) / 1000).toFixed(2).padStart(7), l), sleep = (ms) => new Promise((r) => setTimeout(r, ms))
fs.rmSync('./n.sock', { force: true })
net.createServer(async (s) => { s.on('error', () => {}); try { const st = await openStream({ url: 'ws://127.0.0.1:47834/stream', me: B, peer: A, opening: { share: 'projects', uid: process.getuid(), gid: process.getgid(), token } })
  st.pipe(s); s.pipe(st); st.on('close', () => s.destroy()); st.on('error', () => s.destroy()); s.on('close', () => st.destroy()) } catch (e) { log('stream: ' + e.message); s.destroy() } }).listen('./n.sock')
const door = spawn(process.execPath, ['doorproc.mjs'], { stdio: ['ignore', 'pipe', 'inherit'] })
const port = await new Promise((r) => door.stdout.on('data', (d) => { const m = /port (\d+)/.exec(d); if (m) r(m[1]); else process.stdout.write('        door: ' + d) }))
await sleep(1500)
await new Promise((r) => spawn('sudo', ['-n', H, 'mount', 'projects', port, token], { stdio: 'inherit' }).on('exit', (c) => { log('mount exit ' + c); r() }))
let last = Date.now(), worst = 0; setInterval(() => { const n = Date.now(); worst = Math.max(worst, n - last - 50); last = n }, 50)
const timed = async (name, f) => { await sleep(4500); worst = 0; last = Date.now(); const a = Date.now(); let r; try { r = await f() } catch (e) { r = 'ERROR ' + e.code } ; const took = Date.now() - a; await sleep(120); log(`${name}: ${took} ms, result ${r}; event loop stopped for ${worst} ms`) }
const p = fs.promises
await timed('async   fs.promises.stat(share/w)', async () => (await p.stat(M)).isDirectory())
await timed('async   write + read a file', async () => { await p.writeFile(M + '/r1', 'x'); return p.readFile(M + '/r1', 'utf8') })
const which = process.argv[2]
if (which === 'stat') await timed('SYNC    fs.statSync(share)  [claude-sdk-client.ts:102, execution-cwd.ts:35]', () => fs.statSync(M).isDirectory())
if (which === 'exists') await timed('SYNC    fs.existsSync(share/new)  [read_file, write_file: workspace-path-utils.ts:22]', () => fs.existsSync(M + '/new-' + Date.now()))
if (which === 'spawn') await timed('spawn   child with cwd = share  [claude-sdk-process-owner.ts:86, anchored-command-launcher.ts:65]', () => new Promise((r) => spawn('/bin/true', { cwd: M }).on('exit', (c) => r('exit ' + c)).on('error', (e) => r('ERROR ' + e.code))))
await timed('async   afterwards', async () => (await p.stat(M)).isDirectory())
spawn('sudo', ['-n', H, 'unmount', 'projects']).on('exit', () => { door.kill(); process.exit() })
