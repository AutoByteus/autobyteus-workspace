// B-SHELL-011 | 7def4fb3e0 | Darwin arm64 | env -i HOME,TMPDIR under scratch; node <this-file> <scratch> from autobyteus-web
import {existsSync,realpathSync} from "node:fs"
import {execFileSync,spawn,spawnSync} from "node:child_process"
import {resolve} from "node:path"
import {pathToFileURL} from "node:url"
import assert from "node:assert/strict"
import {setTimeout as delay} from "node:timers/promises"
const mod=f=>import(pathToFileURL(resolve(f)))
const {_electron}=await mod("node_modules/playwright-core/index.mjs")
const {prepareElectronE2ELaunch}=await mod("scripts/electron-e2e/electronE2ELaunchPreparation.mjs")
const {launchPreparedElectronWithPlaywright}=await mod("scripts/electron-e2e/playwrightElectronProcessAdapter.mjs")
const {readIsolatedLaunchContract}=await mod("scripts/electron-launch/appExecutable.mjs")
const root=realpathSync(process.argv[2])
assert(root.startsWith('/private/tmp/ab792r11.'))
assert.equal(process.env.HOME,root+'/mac-home')
assert.equal(process.env.TMPDIR,root+'/mac-tmp')
const exe=realpathSync(root+'/mac/AutoByteus.app/Contents/MacOS/AutoByteus')
assert(exe.startsWith(root+'/mac/'))
const log=(...a)=>console.log(new Date().toISOString(),...a)
const contract=await readIsolatedLaunchContract(exe);assert(contract>=2)
const p=await prepareElectronE2ELaunch({webRoot:root+'/mac-harness',build:false,executablePath:exe,args:['--lang=en-US']})
assert(p.ownsDataRoot&&p.env.AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE==='e2e'&&p.dataRoot.startsWith(root+'/mac-tmp/')&&p.port!==29695)
log('contract',contract,'isolated e2e',p.metadata)
const listeners=()=>{
 const r=spawnSync('/usr/sbin/lsof',['-nP','-a','-iTCP:'+p.port,'-sTCP:LISTEN','-t'],{encoding:'utf8'})
 assert([0,1].includes(r.status))
 return [...new Set(r.stdout.trim().split(/\s+/).filter(Boolean).map(Number))]
}
const gone=pid=>spawnSync('/bin/ps',['-p',String(pid),'-o','pid=']).status===1
let session,child,known=[]
try {
 session=await launchPreparedElectronWithPlaywright(p,_electron)
 child=session.electronApplication.process()
 log('isolated desktop pid',child.pid)
 await session.waitUntilReady(150000)
 const w=await session.firstWindow({timeout:30000})
 w.setDefaultTimeout(22000)
 const state=()=>w.evaluate(async()=>{let a=await window.electronAPI.getServerStatus();return [a.status,a.healthCheckStatus]})
 const health=async label=>{
  const status=await state()
  const check=await w.evaluate(async()=> (await window.electronAPI.checkServerHealth()).status)
  const r=await fetch(p.healthUrl,{signal:AbortSignal.timeout(6000)})
  const j=await r.json()
  const set=listeners()
  log(label,'status',status,'diagnostic',check,'GET',r.status,j.status,'listen',set)
  assert.equal(status[0],'running');assert.equal(check,'ok');assert.equal(r.status,200);assert.equal(j.status,'ok');assert.equal(set.length,1)
  assert.equal(Number(execFileSync('/bin/ps',['-p',String(set[0]),'-o','ppid='],{encoding:'utf8'}).trim()),child.pid)
  known.push(set[0])
 }
 await w.waitForFunction(async()=>window.electronAPI&&(await window.electronAPI.getServerStatus()).status==='running',undefined,{timeout:50000})
 await health('original')
 const text=t=>w.getByText(t,{exact:true}).filter({visible:true}).first()
 const click=async t=>{await text(t).click();log('click',t)}
 const tid=async t=>{await w.getByTestId(t).click();log('click',t)}
 await click('Nodes')
 await tid('node-manager-tab-phoneSetup')
 await w.getByTestId('phone-access-state').waitFor({state:'visible'})
 const phone=await w.getByTestId('phone-access-state').innerText()
 const network=await w.evaluate(async port=>{
  const r=await fetch('http://127.0.0.1:'+port+'/rest/remote-access/network')
  const n=(await r.json()).network
  return {code:r.status,mode:n.wslNetworking,container:n.runsInContainer}
 },p.port)
 log('Phone Setup',phone,'network',network)
 assert.equal(network.code,200);assert.equal(network.mode,null);assert.equal(network.container,false)
 assert.equal(await w.getByTestId('wsl-setup-card').count(),0)
 await click('Settings')
 await tid('settings-nav-server-settings')
 await tid('settings-nav-server-settings-advanced')
 await click('Server Status & Logs')
 await tid('server-monitor-refresh-button')
 const start=Date.now()
 await tid('server-monitor-restart-button')
 let last=''
 for(let i=0;i<500;i++){
  await delay(240)
  const [s]=await state().catch(()=>['reconnecting'])
  if(last!==s){log('transition',s,Date.now()-start);last=s}
  if(s==='running'&&gone(known[0]))break
 }
 await session.waitUntilReady(30000)
 await health('restarted')
 assert(known[0]!==known[1]&&gone(known[0]))
 log('old server gone; same port, different child')
 // Another program takes the node's port during a restart: it grabs it the moment the old server lets go.
 await delay(3000)
 log('page after restart',await w.evaluate(()=>location.hash||location.pathname),'restart button visible',await w.getByTestId('server-monitor-restart-button').isVisible())
 if(!await w.getByTestId('server-monitor-restart-button').isVisible()){
  log('visible ids',await w.evaluate(()=>[...document.querySelectorAll('[data-testid]')].filter(n=>n.offsetWidth).map(n=>n.dataset.testid).filter(i=>/settings|server|monitor/.test(i)).join(' ')))
  await tid('settings-nav-server-settings');await tid('settings-nav-server-settings-advanced')
  if(!await w.getByTestId('server-monitor-restart-button').isVisible())await click('Server Status & Logs')
 }
 await w.getByTestId('server-monitor-restart-button').waitFor({state:'visible'})
 const holder=spawn(process.execPath,['-e',`const net=require('node:net');const port=${p.port};const take=()=>{const s=net.createServer(c=>c.destroy());s.once('error',()=>setTimeout(take,5));s.listen(port,'127.0.0.1',()=>console.log('HELD'))};take()`],{stdio:['ignore','pipe','inherit']})
 const held=new Promise(r=>holder.stdout.once('data',r))
 try{
  await tid('server-monitor-restart-button')
  await Promise.race([held,delay(30000).then(()=>{throw Error('holder never got the port')})])
  log('another program (node, pid '+holder.pid+') holds the port')
  const alert=w.locator('.error-state [role=alert]')
  await alert.waitFor({state:'visible',timeout:40000})
  const shown=(await w.locator('.error-state').innerText()).replace(/\n+/g,' | ')
  log('error screen:',shown)
  assert(shown.includes('Restart Server controls only this app\u2019s managed backend.')&&!shown.includes('cannot stop another application\u2019s listener. Verify which application owns this port, stop or reconfigure it, then click'),'Mac keeps the original guidance')
  log('Mac guidance is the original Restart Server sentence')
  assert(shown.includes(String(holder.pid))&&/node/i.test(await alert.innerText()),'holder not named')
  await w.screenshot({path:root+'/B-SHELL-011-port-conflict.png'})
 }finally{holder.kill('SIGKILL')}
 await delay(500)
 await click('Restart Server')
 await w.waitForFunction(async()=>(await window.electronAPI.getServerStatus()).status==='running',undefined,{timeout:60000})
 await session.waitUntilReady(30000)
 await health('after the port was released')
} catch(err) {
 log('journey failed',err.name,err.message.split('\n')[0].slice(0,200))
 process.exitCode=1
} finally {
 if(session){
  const closed=await session.processController.closeAndConfirmTree({gracefulTimeoutMs:55000,forceTimeoutMs:4000})
  const cleanup=await session.cleanup()
  log('closed',closed.status,'forced',closed.forced,'desktop exit',child.exitCode,'signal',child.signalCode,'port',cleanup.portObservation.status,'listeners',listeners(),'root gone',!existsSync(p.dataRoot),'child pids gone',known.every(gone))
  assert.equal(closed.forced,false);assert.equal(child.exitCode,0);assert(known.every(gone))
  assert.equal(cleanup.portObservation.status,'available');assert.equal(listeners().length,0);assert(!existsSync(p.dataRoot))
 }else if(p.getClaimState()==='prepared')await p.disposeOwnedDataRoot()
}
