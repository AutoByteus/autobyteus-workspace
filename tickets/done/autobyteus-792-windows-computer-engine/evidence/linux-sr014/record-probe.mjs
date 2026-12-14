// autobyteus-27 investigation only. Run against reviewed original extensions source, never a user installation.
// All disk and kept data below are inert files, never a VM. No external binaries, archives or network needed.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'

const scratch = '/home/ryan-ai/hdd_drive/ab27'
const sha = data => createHash('sha256').update(data).digest('hex')
const file = path.resolve(process.argv[2], 'computer-engine/server/index.mjs')
const hash = sha(await fs.readFile(file))
assert.equal(hash, process.argv[3], 'Inspect and provide expected source digest first')
assert.equal(await fs.realpath(scratch), scratch)
assert.notEqual(process.getuid(), 0)
globalThis.fetch = () => { throw Error('network forbidden') }
const { createComputerEngine, PINS, DOWNLOADS_ENV } = await import(pathToFileURL(file))
const names = ['lima', 'cli', 'engine']
const entries = (keys, fn) => Object.fromEntries(keys.map(k => [k, fn(k)]))
const all = [...names, 'image']
const old = entries(all, k => PINS[k].sha256) // 770 writer at ac4ed3d:31-52,232,431
const pins = entries(names, k => old[k])
const image = { file: PINS.image.file, sha256: old.image }
const current = { pins, image }
const marked = { ...pins, engine: 'replacing' }
let n = 0
const failures = []
const root = await fs.mkdtemp(path.join(scratch, 'p-'))
console.log('Node', process.version, process.platform, process.arch, 'uid', process.getuid(), 'sha256', hash, 'scratch', root)
const caseOf = async () => {
  const d = path.join(root, String(++n))
  const logs = []
  const ctx = { dir: path.join(d, 'd'), shortDir: path.join(d, 's'), platform: 'darwin-arm64',
    log: s => logs.push(s), progress: () => {} }
  const record = path.join(ctx.dir, 'engine.json')
  const sources = path.join(d,'in')
  const cache = path.join(ctx.dir, 'downloads')
  const machine = path.join(ctx.shortDir, 'c')
  await fs.mkdir(machine, { recursive: true })
  await fs.mkdir(cache, { recursive: true })
  await fs.mkdir(sources)
  const markers = ['diffdisk', 'kept-marker'].map(p => path.join(machine, p))
  for (const p of markers) await fs.writeFile(p, 'probe')
  const intact = async () => (await Promise.all(markers.map(p => fs.readFile(p, 'utf8').catch(() => null)))).every(x => x === 'probe')
  const part = values => createComputerEngine({ pins: values, env: { [DOWNLOADS_ENV]: sources } })
  return { ctx, record, sources, cache, logs, intact, part }
}
const caught = async op => op.then(() => 'success', e => e.message)
const put = (f, obj) => fs.writeFile(f, JSON.stringify(obj))
const cases = [
  ['ENOENT', undefined, 'clear'],
  ['genuine-770', {pins:old}, 'clear'],
  ['EACCES', current], ['EIO', current], ['invalid-JSON', '{'], ['null', null],
  ['image-null', {pins,image:null}], ['missing-pin-with-image',{pins:{cli:pins.cli},image}],
  ['array-pins',{pins:[]}], ['empty-pins',{pins:{}}],
  ['incomplete-v4',{pins}], ['interrupted-v4',{pins:marked}],
  ['wrong-keys',{pins:{...pins,other:old.image}}], ['bad-770-value',{pins:{...old,image:null}}],
  ['extra-pin',{pins:{...old,other:old.image}}]
]
try {
  for (const [label, value, expected = 'refuse'] of cases) {
    const {ctx, record, logs, intact, part} = await caseOf()
    const bytes = typeof value === 'string' ? value : JSON.stringify(value)
    if (value !== undefined) await fs.writeFile(record, bytes)
    const engine = part(PINS)
    const read = fs.readFile
    if (label === 'EACCES') await fs.chmod(record, 0)
    if (label === 'EIO') fs.readFile = async (target,...rest) => {
      if (target === record) throw Object.assign(new Error('probe EIO'), {code:'EIO'})
      return read(target,...rest)
    }
    let status, start, install
    try {
      status = await engine.status(ctx)
      start = await caught(engine.actions.start(ctx,{json:{hostFolders:[]}}))
      // Empty local source directory: any fresh path stops at first attempted transfer *after* cleanup.
      install = await caught(engine.install(ctx))
    } finally {
      fs.readFile = read
      if (label === 'EACCES') await fs.chmod(record, 0o600)
    }
    const kept = await intact()
    const same = (await fs.readFile(record,'utf8').catch(() => undefined)) === bytes
    const download = logs.some(s => s.includes('downloading '))
    const cleared = logs.some(s => s.includes('clearing an earlier install'))
    const refused = install.includes('setup record cannot be read') && start === install && status.message === install
    const ok = !status.ready && same && (expected === 'clear' ? (!kept && cleared && download)
      : (kept && refused && !download && !cleared))
    console.log('A1',label,'expected='+expected,'status='+JSON.stringify(status),'start='+JSON.stringify(start),
      'install='+(download?'attempt':JSON.stringify(install)),'cleared='+cleared,'recordUnchanged='+same,'markersIntact='+kept,ok?'OK':'GAP')
    if (!ok) failures.push(label)
    if (kept && refused) {
      // Restore synthetic bytes and retry the no-op hook only; no boot.
      await put(record,current)
      await engine.install(ctx)
      assert.ok(await intact())
      assert.equal(logs.some(s => s.includes('downloading ')),false)
    }
  }
  // Missing all program archives. Only the original image remains in cache.
  // Local sources for all four candidates, each with a matching digest.
  // Block the first marker write with EISDIR, after download selection but before any unpack/boot.
  const candidate = entries(all,k=>({label:k,file:k+'.blob',url:'https://example.invalid/'+k,sha256:sha('new-'+k)}))
  for (const mode of ['hash','marker']) for (let mask=0;mask<8;mask++) {
    const {ctx, record, sources, cache, logs, intact, part} = await caseOf()
    const changed = names.filter((_,i)=>mask & (1<<i))
    const previous = entries(names,k=>changed.includes(k) ? (mode==='marker'?'replacing':old[k]) : candidate[k].sha256)
    const original = {file:'original.img',sha256:sha('original')}
    await fs.writeFile(path.join(cache,original.file),'original')
    for (const k of all) await fs.writeFile(path.join(sources,candidate[k].file),'new-'+k)
    const target = mode==='hash' ? candidate : {...candidate,image:{...candidate.image,...original}}
    await put(record,{pins:previous,image:original})
    const before = await fs.readFile(record,'utf8')
    await fs.mkdir(record+'.tmp')
    const result = await caught(part(target).install(ctx))
    const obtained = (await fs.readdir(cache)).sort()
    const want = [original.file,...changed.map(k=>candidate[k].file)].sort()
    const requests = logs.filter(s=>s.includes('downloading ')).map(s=>s.split('downloading ')[1].split(' ')[0]).sort()
    const markerStop = result.includes('EISDIR') && result.includes('engine.json.tmp')
    const ok = (changed.length ? markerStop : result==='success') && (await intact())
      && await fs.readFile(record,'utf8')===before && obtained.join()===want.join() && requests.join()===[...changed].sort().join()
    console.log('A2',mode,'mask='+mask,'expected='+changed.join(','),'requests='+requests.join(','),'cache='+obtained.join(','),
      markerStop?'pre-placement-stop':result,ok?'OK':'GAP')
    if (!ok) failures.push(mode+':'+mask)
  }
  console.log('cases='+n,'gaps='+failures.length,failures.join(','))
  if (failures.length) process.exitCode = 1
} finally {
  await fs.rm(root, {recursive:true,force:true})
  console.log('scratch removed:',await fs.stat(root).then(()=>false,e=>e.code==='ENOENT'))
}
