// QR-002 and CR-6, on a fresh isolated Mac test machine. Arguments: extension repo, verified pin folder.
// Not a sustained-load test: time the real start action only; compare like-for-like starts on a stopped guest.
import { mkdtempSync, mkdirSync, existsSync, writeFileSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'
import os from 'node:os'
const [repo, downloads] = process.argv.slice(2)
const { createComputerEngine, DOWNLOADS_ENV } = await import(pathToFileURL(repo+'/computer-engine/server/index.mjs'))
const engine = createComputerEngine({env:{[DOWNLOADS_ENV]:downloads}})
const root = mkdtempSync('/private/tmp/ab808t/qr-')
const ctx = {dir:root+'/d', shortDir:root+'/v', log:line=>console.log(new Date().toISOString(),line), progress:()=>{}, platform:'darwin-arm64'}
mkdirSync(ctx.dir)
const bin = ctx.dir+'/lima/bin/limactl'
const lima = (...args) => execFileSync(bin,args,{encoding:'utf8',timeout:45000,env:{
  PATH:'/usr/bin:/bin:/usr/sbin:/sbin',HOME:ctx.dir+'/home',LIMA_HOME:ctx.shortDir
}}).trim()
const guest = (...args) => lima('shell','--workdir','/','c',...args)
const home = root+'/home'
const data = root+'/node-data'
for (const hidden of [home+'/other',data+'/db',data+'/settings',data+'/keys',data+'/logs',root+'/outside']) {
  mkdirSync(hidden,{recursive:true})
  writeFileSync(hidden+'/marker','not shared')
}
const shares = Array.from({length:12},(_,i)=>{
  const path = root+'/'+(['home/AutoByteus-Shared','node-data/computers'][i] ?? 'Added-'+i)
  const writable = i<2 || i===3
  mkdirSync(path)
  writeFileSync(path+'/proof',String(i))
  return {path,writable,mountPoint:'/host/'+(writable?'w':'r')+path}
})
let endpoint
const start = async (count, label)=>{
  const hostFolders = shares.slice(0,count)
  const load = os.loadavg()[0]
  const since = performance.now()
  endpoint = await engine.actions.start(ctx,{json:{hostFolders},bytes:null})
  const ms = Math.round(performance.now()-since)
  const bootId = guest('cat','/proc/sys/kernel/random/boot_id')
  const mounts = guest('findmnt','-rn','-t','virtiofs','-o','TARGET').split('\n').sort()
  console.log(JSON.stringify({label,count,load,ms,bootId,mounts}))
  assert.deepEqual(mounts,hostFolders.map(f=>f.mountPoint).sort())
  return {ms,bootId}
}
const stop = ()=>engine.actions.stop(ctx,{json:{},bytes:null})
try {
  await engine.install(ctx)
  const few = await start(2,'stopped')
  await stop()
  const many = await start(12,'stopped')
  const delta = many.ms-few.ms
  console.log('QR-002: 12 minus 2 (ms)',delta)
  const same = await start(12,'running/same')
  assert.equal(same.bootId,many.bootId)
  const changed = await start(4,'running/different')
  assert.notEqual(changed.bootId,many.bootId)
  console.log('CR-6: identical list kept the boot, changed list rebooted and dropped all eight removed folders')
  const [shared,computers,ro,rw] = shares
  const report = guest('sudo','sh','-c',`
    set -eu
    test "$(id -u)" = 0
    findmnt -rn -t virtiofs -o TARGET,OPTIONS
    test "$(ls -A /host/w${home})" = AutoByteus-Shared
    test "$(ls -A /host/w${data})" = computers
    for p in /host/r${home} /host/r${data} /host/w${root}/outside /host/r${root}/outside ${home} ${data}; do
      test ! -e "$p"
    done
    echo "AC-005: home: $(ls -A /host/w${home}); node data: $(ls -A /host/w${data})"
    test "$(cat ${ro.mountPoint}/proof)" = 2
    for p in ${shared.mountPoint} ${computers.mountPoint} ${rw.mountPoint}; do touch "$p/written"; done
    if touch ${ro.mountPoint}/written; then exit 31; fi
    echo 'root write refused'
    if mount -o remount,rw ${ro.mountPoint}; then echo 'remount returned success'; else echo 'remount refused'; fi
    if touch ${ro.mountPoint}/written; then exit 32; fi
    echo 'root write still refused after remount attempt'
  `)
  console.log(report)
  for(const entry of shares.slice(0,4)) assert.equal(existsSync(entry.path+'/written'),entry.writable)
  console.log('AC-004: exactly four shares; host confirms files only on three writable shares')
  console.log('AE-Linux: disposable node image, no network and no binds')
  assert(endpoint.dockerHost.startsWith('unix://'+ctx.shortDir+'/'))
  assert(endpoint.dockerCommand.startsWith(ctx.dir+'/'))
  const docker = (args,input)=>execFileSync(endpoint.dockerCommand,args,{
    input,encoding:'utf8',timeout:420000,env:{PATH:'/usr/bin:/bin',HOME:ctx.dir+'/home',
      DOCKER_HOST:endpoint.dockerHost,DOCKER_CONFIG:endpoint.dockerConfig}})
  console.log(docker(['load','--input','/private/tmp/ab808t/node-images.tar']))
  console.log(docker(['run','--rm','-i','--network=none','--user=0:0','--entrypoint=node',
    'ab808/autobyteus-server:1.5.16-skl1','--input-type=module'],
    readFileSync(new URL('./linux-rules.mjs',import.meta.url))))
  assert(delta<=5000,'QR-002: the 12-share start took over five seconds longer')
} catch (error) {
  for (const log of ['ha.stdout.log','ha.stderr.log']) {
    const file = ctx.shortDir+'/c/'+log
    if (existsSync(file)) console.log(readFileSync(file,'utf8').split('\n').filter(l=>/bad file descriptor|SSH connection|vsock forwarder/.test(l)).slice(-8))
  }
  throw error
} finally {
  if (existsSync(bin) && existsSync(ctx.shortDir+'/c')) {
    try { await stop() } finally { lima('delete','--force','c') }
    assert(!existsSync(ctx.shortDir+'/c'))
  }
}
