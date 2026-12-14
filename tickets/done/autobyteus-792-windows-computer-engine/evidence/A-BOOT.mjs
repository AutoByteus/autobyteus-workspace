// A-PINS, A-BOOT | 2026-12-13 | Darwin arm64, Node 22 | X 8b1482d | ticket-only AC-A5 proof
// In X: env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME=$root TMPDIR=$root <absolute-node> <this-file> pins|boot
// root = mktemp -d /private/tmp/np792a-XXXXXXXX; one disposable Mac VM only; do not use a real machine folder.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync, spawnSync} from 'node:child_process'
import {loadavg} from 'node:os'
import {pathToFileURL} from 'node:url'
import {stripVTControlCharacters} from 'node:util'

const rev = '8b1482dc2be817ffb62d5efb911100964f44d036'
const root = process.env.HOME
const mode = process.argv[2]
assert(['pins','boot'].includes(mode))
assert.equal(process.platform+'-'+process.arch,'darwin-arm64')
assert.equal(process.versions.node.split('.')[0],'22')
assert.match(root,/^\/private\/tmp\/np792a-[a-zA-Z0-9]{8}$/)
assert.equal(process.env.TMPDIR,root)
assert.equal(fs.realpathSync(root),root)
assert.equal(fs.statSync(root).uid,process.getuid())
assert.equal(fs.statSync(root).mode & 0o077,0)
assert.notEqual(process.getuid(),0)
assert.deepEqual(Object.keys(process.env).filter(key=>key!=='__CF_USER_TEXT_ENCODING').sort(),['HOME','PATH','TMPDIR'])
assert.equal(process.env.PATH,'/usr/bin:/bin:/usr/sbin:/sbin')
const git = (...args) => execFileSync('/usr/bin/git',args,{encoding:'utf8'}).trim()
assert.equal(git('rev-parse','HEAD'),rev)
assert.equal(git('status','--porcelain'),'')
process.umask(0o077)
const iso = () => new Date().toISOString()
const load = loadavg()[0]
console.log('#',mode,iso(),process.cwd(),rev,process.version,'uid',process.getuid(),'root',root,'load1',load)
// 792 DEC-010: run once; record start/end load for both boots, never wait on load.
const local = f => pathToFileURL(process.cwd()+'/'+f).href
const digest = data => createHash('sha256').update(data).digest('hex')
const {PINS} = await import(local('computer-engine/server/index.mjs'))
// 808 evidence/mac-p2/walk.json and evidence/api-e2e/round3/SKL-pins.log; change guest engine only.
const old = {
  label:'Docker Engine 29.10.1', file:'docker-29.10.1-linux-aarch64.tgz',
  url:'https://download.docker.com/linux/static/stable/aarch64/docker-29.10.1.tgz',
  sha256:'a38c8a9ef6d17bce07499bfd3a3688542274769dc3b4f75c06ea2705fe65053e'
}
const origin = root+'/pins'
if (mode === 'pins') {
  fs.mkdirSync(origin)
  for (const pin of [...Object.values(PINS),old]) {
    const target = origin+'/'+pin.file
    assert.match(pin.file,/^[a-zA-Z0-9][a-zA-Z0-9._-]+$/)
    console.log(iso(),'fetch',pin.url)
    execFileSync('/usr/bin/curl',['-q','--fail','--silent','--show-error','--location','--proto','=https',
      '--proto-redir','=https','--retry','2','--connect-timeout','20','--max-time','420','-o',target+'.part',pin.url],{stdio:'inherit'})
    const hash = createHash('sha256')
    for await (const chunk of fs.createReadStream(target+'.part')) hash.update(chunk)
    assert.equal(hash.digest('hex'),pin.sha256)
    fs.renameSync(target+'.part',target)
    console.log(iso(),'verified',pin.file,fs.statSync(target).size,pin.sha256)
  }
  fs.writeFileSync(root+'/verified',rev,{flag:'wx'})
} else {
  assert.equal(fs.readFileSync(root+'/verified','utf8'),rev)
  assert.equal(fs.realpathSync(origin),origin)
  fs.writeFileSync(root+'/started',iso(),{flag:'wx'}) // Never start twice in the same fixture.
  await run()
}

async function run() {
  const {packExtension} = await import(local('scripts/pack.mjs'))
  const {readTarGz} = await import(local('scripts/lib/tar-gz.mjs'))
  const archive = await packExtension('computer-engine',{outDir:root,expectVersion:'1.0.0'})
  const entries = readTarGz(fs.readFileSync(archive.file))
  const bytes = entries.get('server/index.mjs')
  assert.deepEqual(bytes,fs.readFileSync('computer-engine/server/index.mjs'))
  assert.equal(archive.description.contractVersion,4)
  fs.writeFileSync(root+'/engine.mjs',bytes,{flag:'wx'})
  console.log('packed contract 4, identical server SHA256',digest(bytes))
  const {createComputerEngine, DOWNLOADS_ENV, LIMITS, TEXT} = await import(pathToFileURL(root+'/engine.mjs').href)
  assert.equal(LIMITS.boot,180000)
  const dir = root+'/data', shortDir = root+'/vm/'+digest('computer-engine').slice(0,6)
  const instance = shortDir+'/c'
  assert(!fs.existsSync(dir) && !fs.existsSync(shortDir))
  const limaEnv = {PATH:process.env.PATH,HOME:dir+'/home',LIMA_HOME:shortDir}
  const lima = (args,timeout=15000) => spawnSync(dir+'/lima/bin/limactl',args,{env:limaEnv,encoding:'utf8',timeout})
  const setup = createComputerEngine({pins:{...PINS,engine:old},env:{[DOWNLOADS_ENV]:origin}})
  const update = createComputerEngine({env:{[DOWNLOADS_ENV]:origin}})
  let phase, t0, from, until, boot, reply, diagnostics, part, firstDisk, firstStamp
  const serialBefore = new Map(), summaries = []
  const ctx = {
    dir,shortDir,platform:'darwin-arm64',
    progress({message,percent}) {
      if (percent !== null) return
      const now = performance.now()
      if (['Creating the virtual machine','Starting the virtual machine'].includes(message)) {
        t0 = now
        from = loadavg()[0]
        console.log(iso(),phase,'boot begin load1',from)
      }
      if (/^(Installing|Updating) Docker in the virtual machine/.test(message)) {
        until = loadavg()[0]
        boot = now-t0
        console.log(iso(),phase,'boot end load1',until)
        console.log(iso(),phase,'start bracket ms',boot.toFixed(1),'vs',LIMITS.boot,'ms')
      }
      console.log(iso(),phase,message)
    },
    log(line) {
      console.log(iso(),phase,line)
      if (/install: Docker .* answers in the virtual machine/.test(line)) {
        reply = line
        // Read-only, after Docker answers, before stop. Adds no time to either measured start.
        diagnostics = lima(['shell','--workdir','/','c','sudo','sh','-c',[
          'cat /proc/sys/kernel/random/boot_id',
          'systemctl show systemd-networkd-wait-online.service -p ActiveState -p SubState -p Result -p ExecMainStatus -p ExecMainStartTimestampMonotonic -p ExecMainExitTimestampMonotonic',
          'grep -hE "^[[:space:]]*optional:" /etc/netplan/*.yaml || true',
          'journalctl -b --no-pager -o short-monotonic -u systemd-networkd-wait-online.service -n 12'
        ].join('\n')])
      }
    }
  }

  // Observe only our instance. Failed first setup removes c/ itself, so take snapshots during start.
  const snapshot = (dest) => {
    try {
      for (const name of fs.readdirSync(instance)) {
        if (!/^(serial[\w.-]*\.log|ha\.stderr\.log)$/.test(name)) continue
        const src = instance+'/'+name
        if (!fs.lstatSync(src).isFile()) continue
        const data = fs.readFileSync(src)
        if (data.length) dest.set(name,data)
      }
    } catch (e) { if (e.code!=='ENOENT') console.warn('observer',e.code) }
  }
  function report(files) {
    const lines = ['# A-BOOT '+phase+' '+iso()+' Darwin arm64 '+process.version+' X '+rev,
      '# A-BOOT.mjs boot; scan full serial data, ANSI removed. Excerpts only; paths and keys excluded.']
    const add = (...args) => lines.push(args.join(' '))
    add('load1 start',from,'end',until)
    add('bracket(ms)',boot?.toFixed(1)??'unavailable','vs LIMITS.boot',LIMITS.boot,'ms')
    let size = 0, failed = 0
    const unit = /wait[- ]online|wait for network|network to be online|wait for.*network.*online/i
    const error = /fail|timed? out|timeout|result.*exit-code|dependency|error/i
    const clean = data => stripVTControlCharacters(data.toString('utf8')).replaceAll('\0','').split(/[\r\n]+/)
    for (const [file,raw] of files) {
      // Raw data stays inside owned scratch until inspection. Never publish host keys or guest identifiers.
      fs.writeFileSync(root+'/'+phase+'-'+file,raw,{mode:0o600})
      if (!file.startsWith('serial')) continue
      const prior = serialBefore.get(file)
      const offset = prior && raw.subarray(0,prior.length).equals(prior) ? prior.length : 0
      const delta = raw.subarray(offset)
      serialBefore.set(file,raw)
      const stream = clean(delta)
      const service = stream.filter(l=>unit.test(l))
      const failures = service.filter(l=>error.test(l))
      const failedLines = stream.filter(l=>/failed to start|\[\s*failed\s*\]/i.test(l))
      const markers = stream.filter(l=>/^Ubuntu [0-9.]+ LTS lima-c hvc0|Linux version |Welcome to Ubuntu |Reached target .*Network is Online|Reached target .*Multi-User System|Reached target .*Cloud-init|cloud-init .*finished|Startup finished in/i.test(l))
      add(file,'bytes',raw.length,'previous prefix',offset,'new bytes',delta.length,'new SHA256',digest(delta))
      add('lines',stream.length,'wait-online mentions',service.length,'failure matches',failures.length,'all failed starts',failedLines.length)
      for (const l of new Set([...markers.slice(0,12),...service.slice(-12),...failures,...failedLines.slice(0,8)]))
        add('serial:',l.slice(0,220))
      size += delta.length
      failed += failures.length
    }
    const guest = clean(diagnostics?.stdout??'')
    const bootId = guest.find(l=>/^[a-f0-9-]{36}$/.test(l))
    const key = bootId ? digest(bootId).slice(0,12):'unknown'
    add('guest read-only probe exit',diagnostics?.status??'not reached','boot ID hash prefix',key)
    for (const l of guest.filter(l=>/^(ActiveState|SubState|Result|ExecMain\w+)=|^\s*optional:/.test(l)||unit.test(l)))
      add('guest:',l.slice(0,360))
    fs.writeFileSync(root+'/A-BOOT-'+phase+'.log',lines.join('\n')+'\n',{flag:'wx'})
    console.log(phase,'serial new bytes',size,'failed wait-online',failed,'guest probe',diagnostics?.status,'boot hash',key)
    summaries.push({phase,size,failed,boot,key})
  }

  try {
    for (const [label,engine,pin,version] of [['first',setup,old,'29.10.1'],['update',update,PINS.engine,'29.10.2']]) {
      phase = label
      part = engine
      t0 = from = until = boot = reply = diagnostics = undefined
      const streams = new Map()
      const timer = setInterval(()=>snapshot(streams),500)
      const begin = performance.now()
      try {
        await part.install(ctx)
      } finally {
        if (t0 && !boot) {
          until = loadavg()[0]
          console.log(iso(),phase,'boot did not reach next progress; load1 at failure',until,'elapsed incl rollback ms',performance.now()-t0)
        }
        clearInterval(timer)
        snapshot(streams)
        console.log(iso(),phase,'whole install hook ms (incl transfers, guest probe and stop)',(performance.now()-begin).toFixed(1))
        report(streams)
      }
      const yaml = fs.readFileSync(phase==='first'?dir+'/vm.yaml':instance+'/lima.yaml','utf8')
      assert.match(yaml,/^param:\n  internal_netplanOptional: "true"\nhostResolver:$/m)
      assert.match(yaml,/^mounts: \[\]\ncontainerd: \{ system: false, user: false \}$/m)
      assert.match(yaml,/^vmType: vz$/m)
      assert.equal(reply,'install: Docker '+version+' answers in the virtual machine')
      assert.deepEqual(await part.status(ctx),{ready:true,message:TEXT.stopped})
      const stamp = JSON.parse(fs.readFileSync(dir+'/engine.json','utf8'))
      // Match the existing real SKL-11 observer, not the scripted 'diffdisk' test sentinel.
      const [largest] = fs.readdirSync(instance,{withFileTypes:true}).filter(e=>e.isFile())
        .map(e=>({name:e.name,stat:fs.lstatSync(instance+'/'+e.name,{bigint:true})}))
        .sort((a,b)=>Number(b.stat.size-a.stat.size))
      const disk = largest?.stat
      const valid = disk?.isFile() && disk.uid===BigInt(process.getuid()) && disk.size>2n**30n
      const identity = valid ? [largest.name,disk.dev,disk.ino,disk.birthtimeNs].map(String).join('/') : 'unobserved'
      console.log(phase,'stopped, ready; vz; internal_netplanOptional="true"; mounts=[]; containerd off; disk name/dev/ino/birthNs',identity)
      assert.deepEqual(stamp.image,{file:PINS.image.file,sha256:PINS.image.sha256})
      assert.deepEqual(stamp.pins,{lima:PINS.lima.sha256,engine:pin.sha256,cli:PINS.cli.sha256})
      if (phase==='first') {
        firstStamp = stamp
        firstDisk = identity
        await part.stop(ctx)
      } else {
        assert.notEqual(firstDisk,'unobserved')
        assert.equal(identity,firstDisk)
        assert.deepEqual(stamp.image,firstStamp.image)
        assert.notEqual(stamp.pins.engine,firstStamp.pins.engine)
        console.log('same disk and image, changed only guest engine')
      }
    }
    for (const x of summaries) {
      assert(x.size>0,'missing distinct serial stream: '+x.phase)
      assert.equal(x.failed,0,'serial wait-online failure: '+x.phase)
      assert(x.boot>0 && x.boot<LIMITS.boot,'boot outside 180s: '+x.phase)
    }
    if (summaries.every(x=>x.key!=='unknown')) assert.notEqual(summaries[0].key,summaries[1].key)
  } finally {
    // The part has stop but no remove operation. Use product lifecycle, then P-2's exact Lima removal.
    await part.stop(ctx)
    if (fs.existsSync(instance)) {
      const rm = lima(['delete','--force','c'],60000)
      console.log('isolated limactl delete --force c exit',rm.status)
      assert.equal(rm.status,0)
    }
    assert(!fs.existsSync(instance))
    console.log('package stop complete; instance absent')
  }
}
