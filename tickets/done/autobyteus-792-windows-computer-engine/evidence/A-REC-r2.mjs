// A-REC (API-REV-002) | 2026-12-13 | macOS arm64 Node 22, non-root | extensions 5b097d97b5
// From the extensions root: env -i PATH="$PATH" node <ticket>/evidence/A-REC-r2.mjs
// One ticket-only proof: load the packed server, not a modified build. Reuse the repository's scripted tools.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const rev = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim()
assert.equal(rev, '5b097d97b5347cc5144d03ff65b84545239997be')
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
  // Read only the pin literals, not the historical program. Their values never select a download.
  const old = execFileSync('git',['show','ac4ed3ddee3f763636dcd51047220b4192c6cb9b:computer-engine/server/index.mjs'],{encoding:'utf8'})
  const legacy = Object.fromEntries([...old.matchAll(/^  (lima|image|engine|cli): Object\.freeze\(\{[^}]*?sha256: '([0-9a-f]{64})'/gm)]
    .map(([,name,digest]) => [name,digest]))
  assert.deepEqual(Object.keys(legacy), ['lima','image','engine','cli'])
  const file = path.join(tmp, 'recovery.test.mjs')
  await fs.writeFile(file, fixture + '\nconst legacy = ' + JSON.stringify(legacy) + '\ntest("A-REC: exact 770 decision and interrupted update recovery", ' + recovery.toString() + ')\n', {flag:'wx'})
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
  // The six SR-014 cases, first. Leave all local files available so a wrong rebuild cannot hide behind an absent archive.
  const partial = path.join(cache, 'interrupted.part')
  await fs.writeFile(partial, 'unrelated partial')
  const bad = 'Its setup record cannot be read: its content is not a setup record. Nothing was deleted.'
  const refuses = async (label, record) => {
    const bytes = Buffer.from(JSON.stringify(record,null,2)+'\n')
    await fs.writeFile(file, bytes)
    const stampId = await signature(file)
    const entries = (await fs.readdir(cache)).sort()
    await fs.writeFile(fake(ctx,'calls.log'), '')
    ctx.logs.length = 0
    ctx.progressed.length = 0
    assert.deepEqual(await engine().status(ctx), {ready:false, message:bad})
    await assert.rejects(engine().actions.start(ctx,{json:{hostFolders:[]}}),{message:bad})
    await assert.rejects(part.install(ctx), {message:bad})
    await assert.rejects(engine().install(ctx), {message:bad})
    assert.deepEqual(await fs.readFile(file),bytes)
    assert.deepEqual(await signature(file),stampId)
    assert.deepEqual(await kept(),first)
    assert.deepEqual((await fs.readdir(cache)).sort(),entries)
    assert.equal(await fs.readFile(partial,'utf8'),'unrelated partial')
    assert.equal(await fs.readFile(fake(ctx,'calls.log'),'utf8'),'')
    assert.deepEqual(ctx.progressed,[])
    assert.deepEqual(ctx.logs,[])
    console.log('refused',label,': status/start/update/same-version install; no calls, progress or cleanup; record and identities unchanged')
  }
  const three = JSON.parse(before).pins
  console.log('expected refusal:', bad)
  for (const [label,pins] of [
    ['incomplete-v4',three],
    ['interrupted-v4',{...three,engine:'replacing'}],
    ['empty-pins',{}],
    ['wrong-keys',{...three,other:legacy.image}],
    ['bad-770-value',{...legacy,image:null}],
    ['extra-pin',{...legacy,other:legacy.engine}],
  ]) await refuses(label,{pins})
  // Restore fixture bytes explicitly, not by deleting the stamp, and check readiness.
  await fs.writeFile(file,before)
  assert.deepEqual(await engine().status(ctx),{ready:true,message:TEXT.stopped})
  assert.deepEqual(await kept(),first)
  console.log('complete v4 restored by fixture: ready, kept disk')
  // An unrelated synthetic instance is intentionally disposable.
  const control = await installed()
  const oldDisk = path.join(control.shortDir,'c','diffdisk')
  await fs.writeFile(oldDisk,'discard control')
  await fs.writeFile(path.join(control.dir,'engine.json'), JSON.stringify({pins:legacy},null,2)+'\n')
  await fs.unlink(fake(control,'calls.log'))
  assert.deepEqual(await engine().status(control),{ready:false,message:TEXT.notSetUp})
  await assert.rejects(engine().actions.start(control,{json:{hostFolders:[]}}),{message:TEXT.notSetUp})
  assert.deepEqual(await calls(control),[])
  await engine().install(control)
  assert.deepEqual((await limaCalls(control)).slice(0,3),['limactl stop --force c','limactl delete --force c',
    'limactl start --name c --tty=false '+path.join(control.dir,'vm.yaml')])
  await assert.rejects(fs.stat(oldDisk),{code:'ENOENT'})
  assert.deepEqual(await stamp(control),stampOf(PINS_A))
  assert.deepEqual(await engine().status(control),{ready:true,message:TEXT.stopped})
  console.log('separate ac4ed3d four-hash control: not set up; install stopped, deleted and rebuilt; current record ready')

  // No usable archive, even at the test origin, for any unchanged program.
  for (const p of [PINS_A.lima, PINS_A.cli, PINS_A.engine]) await fs.unlink(path.join(cache, p.file))
  for (const name of await fs.readdir(files)) if (name !== upgrade.engine.file) await fs.unlink(path.join(files,name))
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
  const marker = await fs.readFile(file)
  assert(!(await calls(ctx)).some(line=>/^limactl (delete|start --name)/.test(line)))
  await fs.writeFile(partial,'unrelated partial')
  await refuses('actual failed update marker minus image',{pins:JSON.parse(marker).pins})
  await fs.writeFile(file,marker)
  assert.deepEqual(await part.status(ctx),{ready:false,message:TEXT.notSetUp})
  await assert.rejects(part.actions.start(ctx,{json:{hostFolders:[]}}),{message:TEXT.notSetUp})
  console.log('restored complete marker: not set up, retry required')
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
