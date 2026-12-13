// SKL-run observer, to preserve a failing boot's diagnostics before the node automatically stops the VM.
// Only watches our fresh clone's SKL root. No changes inside the test, guest or product.
import { watch, readFileSync, readdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { spawn, execFile } from 'node:child_process'
import { once } from 'node:events'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const base = '/private/tmp/ab808w/autobyteus-server-ts/tests/.tmp'
assert.equal(process.cwd(),'/private/tmp/ab808w')
assert(!readdirSync(base).some(x=>/^skl-/.test(x)))
const hex = createHash('sha256').update('computer-engine').digest('hex').slice(0,6)
const read = f => {try{return readFileSync(f,'utf8').trim()}catch{return null}}
const active = new Set()
let latest, timer
const events = watch(base,{recursive:true},(_,file)=>{
  if (!file?.match(/^skl-[0-9a-f]{6}\/vm\/[0-9a-f]{6}\/c\/ha\.pid$/)) return
  const root = base+'/'+file.split('/')[0]
  const short = root+'/vm/'+hex
  const ha = short+'/c/ha.pid'
  const pid = read(ha)
  if (latest === pid) return
  latest = pid
  clearTimeout(timer)
  if (!pid?.match(/^\d+$/)) return
  timer = setTimeout(()=>{
    if (read(ha)!==pid) return
    const home = root+'/extensions/computer-engine/data'
    const out = '/private/tmp/ab808t/boot-'+pid
    for (const log of ['ha.stdout.log','ha.stderr.log']) try{copyFileSync(short+'/c/'+log,out+'-'+log)}catch{}
    const request = promisify(execFile)(home+'/lima/bin/limactl',
      ['shell','--workdir','/','c','sudo','journalctl','--no-pager','-b','-u','docker','-n','80'],
      {timeout:8000,env:{PATH:'/usr/bin:/bin:/usr/sbin:/sbin',HOME:home+'/home',LIMA_HOME:short}})
      .then(({stdout})=>writeFileSync(out+'-docker.log',stdout))
      .catch(e=>writeFileSync(out+'-error.log',String(e.message).slice(0,300)))
      .finally(()=>active.delete(request))
    active.add(request)
  },45000)
})
const run = spawn('pnpm',['-C','autobyteus-server-ts','exec','vitest','run','tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts','--no-watch','--reporter=verbose'],{stdio:'inherit'})
const [status] = await once(run,'close')
events.close()
clearTimeout(timer)
await Promise.all(active)
process.exitCode = status ?? 1
