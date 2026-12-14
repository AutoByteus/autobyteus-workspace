// Diagnostic for the built artifact. Place original.asar's dist/electron/windows/wslArchive.js
// alongside this file as B-PC-original.cjs. Run with Node >=22 from a private test directory.
// No network: supply only the public request dependency. Refuse on any real payload mismatch.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { open, writeFile, readFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { WslArchive, parseArchive } from './B-PC-original.cjs'

const sha = data => createHash('sha256').update(data).digest('hex')
const digest = data => ({ bytes: data.length, sha256: sha(data) })
const here = process.cwd()
console.log('platform', process.platform, process.arch, process.version, 'cwd', here)
console.log('original module SHA256', sha(await readFile(new URL('./B-PC-original.cjs', import.meta.url))))
const root = await mkdtemp(path.join(here, 'ab792-repro-'))
let failures = 0
try {
  for (const flags of ['a+', 'r+']) {
    const file = path.join(root, 'control')
    await writeFile(file, '')
    const handle = await open(file, flags)
    try {
      await handle.truncate(0)
      console.log('control open', flags, 'truncate(0) ok')
    } catch (e) {
      console.log('control open', flags, 'truncate(0)', e.code, e.syscall, 'errno', e.errno)
    } finally { await handle.close() }
  }
  const version = '1.5.16-beta.11'
  const file = 'autobyteus-wsl-' + version + '-x64.tar.gz'
  const data = Buffer.from('AB792')
  const item = parseArchive({format:'tar.gz', version, unpackedBytes:8, ...digest(data),
    parts:[{file:file + '.001', ...digest(data)}]}, version)
  for (const mode of ['fresh','partial','complete']) {
    const dir = path.join(root, mode)
    await mkdir(dir)
    if (mode!=='fresh') await writeFile(path.join(dir, file), mode==='partial' ? data.subarray(0,2) : data)
    let gets = 0
    const archive = new WslArchive(version, async () => { ++gets; return new Response(data) })
    try {
      const result = await archive.fetch(dir, item, () => {})
      assert.deepEqual(await readFile(result), data)
      assert.equal(gets, mode==='complete'?0:1)
      console.log(mode, 'PASS', 'part requests', gets)
    } catch (e) {
      ++failures
      console.log(mode, 'FAIL', 'part requests', gets, e.message)
      console.log(e.stack.split('\n').filter(l=>l.includes('B-PC-original.cjs')).join('\n'))
    }
  }
} finally { await rm(root,{recursive:true,force:true}) }
console.log('failed scenarios', failures)
if (failures) process.exitCode = 1
