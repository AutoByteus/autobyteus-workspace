// A-REC | 2026-12-13 | macOS arm64 Node 22, non-root | extensions 9784eb741c
// From the extensions root: env -i PATH="$PATH" node <ticket>/evidence/A-REC.mjs
// One ticket-only proof: load the packed server, not a modified build. Reuse the repository's scripted tools.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const rev = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim()
assert.equal(rev, '9784eb741cf048fd11589029e6c7c284486cfa9d')
assert.notEqual(process.getuid(), 0)
const tmp = await fs.mkdtemp('/private/tmp/a792-')
try {
  process.env.HOME = process.env.TMPDIR = tmp
  const local = file => pathToFileURL(path.resolve(file)).href
  const {packExtension} = await import(local('scripts/pack.mjs'))
  const {readTarGz} = await import(local('scripts/lib/tar-gz.mjs'))
  const pack = await packExtension('computer-engine', {outDir: tmp, expectVersion: '1.0.0'})
  const entries = readTarGz(await fs.readFile(pack.file))
  const manifest = JSON.parse(entries.get('extension.json'))
  assert.equal(manifest.contractVersion, 4)
  assert.equal(manifest.provides, 'computer-engine')
  const server = entries.get('server/index.mjs')
  assert.deepEqual(server, await fs.readFile('computer-engine/server/index.mjs'))
  await fs.writeFile(path.join(tmp,'server.mjs'), server, {flag:'wx'})
  console.log('packed', manifest.id, manifest.version, 'contract', manifest.contractVersion,
    'unchanged server SHA256', createHash('sha256').update(server).digest('hex'))
  const source = await fs.readFile('tests/computer-engine.test.mjs','utf8')
  const end = source.indexOf("test('the description:")
  assert(end > 0)
  const fixture = source.slice(0, end)
    .replace("import { checkDescription } from '../scripts/lib/extension-package.mjs'", '')
    .replace("'../computer-engine/server/index.mjs'", "'./server.mjs'")
    .replace("fs.mkdtemp('/tmp/ce-')", "fs.mkdtemp(path.join(os.tmpdir(), 'ce-'))")
  assert(!fixture.includes('../') || !fixture.includes("from '../"))
  assert(fixture.includes("from './server.mjs'") && fixture.includes('fs.mkdtemp(path.join(os.tmpdir()'))
  const file = path.join(tmp, 'recovery.test.mjs')
  await fs.writeFile(file, fixture + '\ntest("A-REC: restore read access and retry on the same kept disk", ' + recovery.toString() + ')\n', {flag:'wx'})
  const run = spawnSync(process.execPath, ['--test','--test-concurrency=1',file], {
    cwd: tmp, stdio: 'inherit', env: {PATH:'/usr/bin:/bin', HOME:tmp, TMPDIR:tmp}, timeout: 90000
  })
  assert.equal(run.status, 0)
} finally {
  await fs.rm(tmp,{recursive:true,force:true})
  await assert.rejects(fs.stat(tmp),{code:'ENOENT'})
  console.log('scratch removed:',tmp)
}

// This function runs inside the tests/computer-engine.test.mjs setup above, in the disposable directory.
async function recovery() {
  const ctx = await installed()
  const file = path.join(ctx.dir, 'engine.json')
  const disk = path.join(ctx.shortDir, 'c', 'diffdisk')
  await fs.writeFile(disk, 'kept test volume')
  const cache = path.join(ctx.dir, 'downloads')
  const image = path.join(cache, PINS_A.image.file)
  const cli = path.join(ctx.dir, 'docker', 'docker')
  const lima = path.join(ctx.dir, 'lima', 'bin', 'limactl')
  const signature = async f => [(await fs.stat(f, {bigint:true})).ino.toString(), await sha256(f)]
  const kept = () => Promise.all([disk, image, cli, lima].map(signature))
  const first = await kept()
  const before = await fs.readFile(file)
  const upgrade = {...PINS_A, engine:PINS_NEW.engine}
  const part = engine(upgrade)
  assert.deepEqual(await stamp(ctx), stampOf(PINS_A))
  // No usable archive, even at the test origin, for any unchanged program.
  for (const p of [PINS_A.lima, PINS_A.cli, PINS_A.engine]) await fs.unlink(path.join(cache, p.file))
  for (const name of await fs.readdir(files)) if (name !== upgrade.engine.file) await fs.unlink(path.join(files,name))
  const partial = path.join(cache, 'interrupted.part')
  await fs.writeFile(partial, 'unrelated partial')
  await fs.unlink(fake(ctx,'calls.log'))
  ctx.logs.length = 0
  ctx.progressed.length = 0
  const saved = await signature(file)
  await fs.chmod(file, 0)
  try {
    const message = 'Its setup record cannot be read: EACCES. Nothing was deleted.'
    await assert.rejects(part.install(ctx), {message})
    assert.deepEqual(await part.status(ctx), {ready:false, message})
    await assert.rejects(part.actions.start(ctx,{json:{hostFolders:[]}}), {message})
    assert.deepEqual(await calls(ctx), [])
    assert.deepEqual(ctx.progressed, [])
    assert.deepEqual(ctx.logs, [])
    assert.deepEqual(await kept(), first)
    assert.equal(await fs.readFile(partial,'utf8'), 'unrelated partial')
    console.log('fault:', message, 'install/status/start; 0 tool calls, 0 progress, partial and 4 identities preserved')
  } finally { await fs.chmod(file, 0o600) }
  assert.deepEqual(await signature(file),saved)
  assert.deepEqual(await fs.readFile(file),before)
  assert.deepEqual(await engine().status(ctx), {ready:true, message:TEXT.stopped})
  await engine().install(ctx)
  assert.deepEqual(ctx.progressed,[])
  assert.deepEqual(await kept(),first)
  assert.deepEqual(await fs.readdir(cache),[PINS_A.image.file])
  console.log('restored permission only; exact original record, ready, unchanged install downloaded nothing')
  // An interrupted replacement leaves the marker; invalidate the new cache entry before retry.
  await steer(ctx, 'fail-start', 'scripted interruption')
  await assert.rejects(part.install(ctx), /scripted interruption/)
  await unsteer(ctx, 'fail-start')
  assert.deepEqual(await stamp(ctx), markedOf(PINS_A,['engine']))
  assert.deepEqual(await kept(),first)
  const fetches = () => ctx.progressed.filter(p => p.message.startsWith('Downloading ') && p.percent === null).map(p=>p.message)
  assert.deepEqual(fetches(), ['Downloading Docker Engine 2 (1 of 1)'])
  await fs.unlink(path.join(cache,upgrade.engine.file))
  ctx.progressed.length = 0
  await part.install(ctx)
  assert.deepEqual(fetches(), ['Downloading Docker Engine 2 (1 of 1)'])
  assert.deepEqual(await stamp(ctx), stampOf(upgrade))
  assert.deepEqual((await fs.readdir(cache)).sort(), [upgrade.engine.file,PINS_A.image.file].sort())
  console.log('interruption marked only engine; only upstream file:', await fs.readdir(files), 'retry:',fetches())
  const endpoint = await part.actions.start(ctx,{json:{hostFolders:[]}})
  assert.equal(endpoint.dockerCommand, cli)
  assert.deepEqual(await part.status(ctx),{ready:true,message:TEXT.running})
  await part.actions.stop(ctx, {json:{}})
  assert.deepEqual(await part.status(ctx),{ready:true,message:TEXT.stopped})
  assert.deepEqual(await kept(),first)
  assert(!(await calls(ctx)).some(line=>/^limactl (delete|start --name)/.test(line)))
  console.log('restarted and stopped via packaged actions; no delete or new machine; disk/image/CLI/Lima inodes and hashes identical')
}
