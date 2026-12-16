# API-10/11 · 16 Dec 2026 Ubuntu and Windows on disposable DEC-013 runner, test-only R 8c9af6c (4c984bb + X d143a2f).
For failure-origin investigation. No release workflow. The following is the original driver (with temporary workflow, not deployed to main). Create verify/part.mjs by copying X voice-input/server/index.mjs unmodified. For verify/clip.wav use the synthetic clip normalized to 16k mono PCM16 as in API-03-reproduce.md. The cited runner branches and runs are intentionally ephemeral. Re-execution only as authorized under DEC-013; no local Docker.

## .github/workflows/check-853.yml

```
name: Temporary speech checks
on:
  push:
    branches: ['e2e/853-platforms']
permissions:
  contents: read
jobs:
  verify:
    strategy:
      fail-fast: false
      matrix:
        include:
          - os: ubuntu-latest
            platform: linux
          - os: windows-latest
            platform: win32
    runs-on: ${{ matrix.os }}
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - name: Windows lock and lifeline
        if: runner.os == 'Windows'
        run: python verify/test_prepare_guard.py
      - name: Real prepare and transcription
        if: always() && !cancelled()
        shell: bash
        env:
          HF_HUB_DISABLE_XET: '1'
          OMP_NUM_THREADS: '2'
        run: |
          set -eu
          node -v
          python -V
          bash scripts/build-runtime.sh ${{ matrix.platform }} x64
          node verify/run.mjs
      - name: Check published server image
        if: always() && !cancelled() && runner.os == 'Linux'
        run: |
          set -eu
          image=autobyteus/autobyteus-server:1.5.18-beta.3
          docker pull --quiet --platform linux/amd64 "$image"
          docker run --rm --entrypoint /bin/sh "$image" -ec 'python3 -V; python3 -c "import sys; assert sys.version_info >= (3,9)"; python3 -m venv /tmp/check; /tmp/check/bin/python -m pip --version'
```

## verify/test_prepare_guard.py

```
# Windows adaptation of tests/test_prepare_guard.py: a Windows venv and handle-based exit checks.
import os, subprocess as sp, sys, tempfile, shutil, time
from pathlib import Path
assert os.name == 'nt'
with tempfile.TemporaryDirectory() as root:
    d = Path(root)
    sp.check_call([sys.executable,'-m','venv','--without-pip',d/'.venv'])
    (d/'.venv/.bootstrap-complete').touch()
    shutil.copy('runtime/prepare_guard.py',d)
    (d/'voice_input_worker.py').write_text("""
import sys, time
print('active',file=sys.stderr,flush=True)
if sys.argv[-1]=='wait': time.sleep(20)
""")
    def start(mode):
        return sp.Popen([sys.executable,d/'prepare_guard.py','prepare','--backend','faster-whisper',
                        '--lock-file',d/'prepare.lock',mode],stdin=sp.PIPE,stderr=sp.PIPE,text=True)
    for killed in [False,True]:
        with start('wait') as one:
            assert one.stderr.readline().strip()=='active'
            with start('done') as two:
                assert 'waiting-for-lock' in two.stderr.readline()
                if killed: one.kill()
                else:
                    time.sleep(11)
                    assert two.poll() is None
                    one.stdin.close()
                assert one.wait(6)!=0
                assert two.wait(6)==0
                assert two.stderr.readline().strip()=='active'
                if not killed: assert 'cancelled' in one.stderr.read()
                print('second acquired after', 'killed guard' if killed else '11s contention then EOF/taskkill',flush=True)
    # Let the intentionally orphaned stand-in from the killed guard exit.
    time.sleep(21)
```

## verify/run.mjs

```
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import part from './part.mjs'
const win=process.platform==='win32'
const asset=JSON.parse(await fs.readFile('metadata/runtime-assets.json')).assets.find(x=>x.platform===process.platform && x.arch==='x64')
const bundle=await fs.readFile('dist/'+asset.fileName)
const source=createServer((req,res)=>res.end(req.url==='/bundle'?bundle:JSON.stringify({runtimeVersion:'0.4.0',assets:[asset]})))
await new Promise(r=>source.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+source.address().port
Object.assign(asset,{url:base+'/bundle',sha256:createHash('sha256').update(bundle).digest('hex')})
process.env.AUTOBYTEUS_VOICE_INPUT_MANIFEST_URL=base+'/manifest'
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'trial-'))
const logs=[]
const ctx={dir,platform:asset.platform+'-x64',log:line=>logs.push(JSON.parse(line))}
const action=(name,json)=>part.actions[name](ctx,{json})
async function ready() {
  const end=Date.now()+900000
  let code
  while(Date.now()<end) {
    const v=await action('getSettings')
    if(code!==v.status.reason.code) console.log('state',code=v.status.reason.code)
    if(v.status.state==='ready')return v
    if(v.status.state==='notReady')throw Error(v.status.message.replace(/https?:[^ ]+/g,'[url]'))
    await delay(500)
  }
  throw Error('timed out')
}
const remote=async (port,key,mode,host='host.docker.internal')=>{
  const child=promisify(execFile)('docker',['run','--rm','-i','--add-host=host.docker.internal:host-gateway','-v',path.resolve('verify')+':/verify:ro','node:22-bookworm-slim','node','/verify/client.mjs','http://'+host+':'+port,mode],{timeout:600000})
  child.child.stdin.end(key)
  console.log((await child).stdout.trim())
}
let statsBefore
async function received() {
  const totals=(await fs.readFile('/proc/net/dev','utf8')).trim().split('\n').slice(2)
  return totals.reduce((sum,row)=>sum+Number(row.split(':')[1].trim().split(/\s+/)[0]),0)
}
async function size(sub) {
  const folder=path.join(dir,sub)
  let n=0
  for(const entry of await fs.readdir(folder,{recursive:true,withFileTypes:true}))
    if(entry.isFile())n+=(await fs.stat(path.join(entry.parentPath,entry.name))).size
  return n
}
try {
  await part.install(ctx); await part.start(ctx)
  if(win){
    await action('setProvider',{kind:'built-in'})
    const end=Date.now()+10000
    while(!await fs.stat(path.join(dir,'prepare.lock')).catch(()=>false)) {
      if(Date.now()>end)throw Error('guard did not start')
      await delay(100)
    }
    await delay(500)
    const t=Date.now()
    await part.stop()
    console.log('part.stop during guard ms',Date.now()-t)
    assert.ok(Date.now()-t<5000)
    await part.start(ctx)
  } else {
    statsBefore=await received()
    await action('setProvider',{kind:'built-in'})
  }
  await ready()
  if(!win) console.log('approximate received bytes',await received()-statsBefore)
  console.log('venv bytes',await size('runtime/.venv'),'model bytes',await size('models'))
  const bytes=await fs.readFile('verify/clip.wav')
  const result=await part.actions.transcribe(ctx,{bytes})
  assert.ok(!result.noSpeech && /review|thursday/i.test(result.text))
  console.log('unshared local expected words confirmed',result.detectedLanguage)
  if(!win) {
    await action('setSharing',{on:true})
    const port=(await ready()).provider.sharing.port
    const key=(await action('revealApiKey')).apiKey
    await remote(port,key,'gateway')
    await action('newApiKey')
    assert.equal((await ready()).provider.sharing.port,port)
    await remote(port,key,'old')
    const newKey=(await action('revealApiKey')).apiKey
    const host=Object.values(os.networkInterfaces()).flat().find(n=>n.family==='IPv4'&&!n.internal&&n.address.startsWith('10.'))?.address
    assert.ok(host,'no private eth address')
    await remote(port,newKey,'interface',host)
    await action('setSharing',{on:false})
    await ready()
    await remote(port,newKey,'off')
    console.log('metadata (outcome, seconds)',logs.map(x=>[x.outcome,x.seconds]))
  }
} finally {
  await part.stop()
  source.close()
  await fs.rm(dir,{recursive:true,force:true,maxRetries:3})
}
```

## verify/client.mjs

```
import fs from 'node:fs/promises'
import os from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import part from './part.mjs'
const [url,mode] = process.argv.slice(2)
const ctx={dir: await fs.mkdtemp(os.tmpdir()+'/remote-'),platform:'linux-x64'}
const chunks=[]
for await(const buf of process.stdin) chunks.push(buf)
const apiKey=Buffer.concat(chunks).toString()
try {
  await part.start(ctx)
  await part.actions.setProvider(ctx,{json:{kind:'endpoint',url,apiKey}})
  const end=Date.now()+7000
  let v
  do {await delay(80);v=await part.actions.getSettings(ctx)} while(v.status.state==='gettingReady' && Date.now()<end)
  console.log(mode, v.status.reason.code)
  assert.equal(v.status.reason.code,mode==='off'?'unreachable':mode==='old'?'key-refused':'ready-server')
  if (mode==='old'||mode==='off') process.exitCode=0
  else {
    const bytes=await fs.readFile(new URL('./clip.wav',import.meta.url))
    const result=await part.actions.transcribe(ctx,{bytes})
    assert.ok(!result.noSpeech && /review|thursday/i.test(result.text))
    console.log(mode,'16 kHz expected words confirmed',result.detectedLanguage)
    if(mode==='gateway') for(const rate of [16000,48000]){
      const audio=Buffer.alloc(44+600*rate*2)
      bytes.copy(audio,0,0,44)
      for (let i=44;i<bytes.length;i+=2)
        for(let j=0;j<rate/16000;j++) audio.writeInt16LE(bytes.readInt16LE(i),44+(i-44)*rate/16000+2*j)
      audio.writeUInt32LE(audio.length-8,4);audio.writeUInt32LE(rate,24);audio.writeUInt32LE(2*rate,28);audio.writeUInt32LE(audio.length-44,40)
      const r=await part.actions.transcribe(ctx,{bytes:audio})
      assert.ok(!r.noSpeech && /review|thursday/i.test(r.text))
      console.log(mode,rate,'600s returned expected words')
    }
  }
} finally { await part.stop();await fs.rm(ctx.dir,{recursive:true,force:true}) }
```

## Windows diagnostic delta (2a78208)

```diff
diff --git a/verify/run.mjs b/verify/run.mjs
index c99a161..a38626f 100644
--- a/verify/run.mjs
+++ b/verify/run.mjs
@@ -17,15 +17,25 @@ const base='http://127.0.0.1:'+source.address().port
 Object.assign(asset,{url:base+'/bundle',sha256:createHash('sha256').update(bundle).digest('hex')})
 process.env.AUTOBYTEUS_VOICE_INPUT_MANIFEST_URL=base+'/manifest'
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'trial-'))
+process.env.PYTHONPATH=path.resolve('verify/trace')
+process.env.TRACE_DEST=path.resolve('serve-trace.txt')
 const logs=[]
 const ctx={dir,platform:asset.platform+'-x64',log:line=>logs.push(JSON.parse(line))}
 const action=(name,json)=>part.actions[name](ctx,{json})
 async function ready() {
   const end=Date.now()+900000
-  let code
+  let code, loading
   while(Date.now()<end) {
     const v=await action('getSettings')
     if(code!==v.status.reason.code) console.log('state',code=v.status.reason.code)
+    if(code==='loading'){
+      loading ??= Date.now()
+      if(Date.now()-loading>48000) {
+        console.log('waiting for MLX or faster-whisper listener >48s')
+        console.log(await fs.readFile(process.env.TRACE_DEST,'utf8').catch(()=> 'did not enter Python'))
+        throw Error('loading stalled')
+      }
+    }
     if(v.status.state==='ready')return v
     if(v.status.state==='notReady')throw Error(v.status.message.replace(/https?:[^ ]+/g,'[url]'))
     await delay(500)
@@ -93,7 +103,9 @@ try {
     console.log('metadata (outcome, seconds)',logs.map(x=>[x.outcome,x.seconds]))
   }
 } finally {
+  const at=Date.now()
   await part.stop()
+  console.log('final stop ms',Date.now()-at)
   source.close()
   await fs.rm(dir,{recursive:true,force:true,maxRetries:3})
 }
diff --git a/verify/trace/sitecustomize.py b/verify/trace/sitecustomize.py
new file mode 100644
index 0000000..3c90341
--- /dev/null
+++ b/verify/trace/sitecustomize.py
@@ -0,0 +1,6 @@
+import sys
+if 'serve-http' in sys.argv:
+    import faulthandler,os
+    diag = open(os.environ['TRACE_DEST'],'w')
+    print('serve-http entered',file=diag,flush=True)
+    faulthandler.dump_traceback_later(18,repeat=True,file=diag)
```

## Test-only import order control (5d00ca6 vs 2a78208): not a shipping-code pass

```diff
diff --git a/verify/run.mjs b/verify/run.mjs
index a38626f..b74dfd9 100644
--- a/verify/run.mjs
+++ b/verify/run.mjs
@@ -61,46 +61,31 @@ async function size(sub) {
 }
 try {
   await part.install(ctx); await part.start(ctx)
-  if(win){
-    await action('setProvider',{kind:'built-in'})
-    const end=Date.now()+10000
-    while(!await fs.stat(path.join(dir,'prepare.lock')).catch(()=>false)) {
-      if(Date.now()>end)throw Error('guard did not start')
-      await delay(100)
-    }
-    await delay(500)
-    const t=Date.now()
-    await part.stop()
-    console.log('part.stop during guard ms',Date.now()-t)
-    assert.ok(Date.now()-t<5000)
-    await part.start(ctx)
-  } else {
-    statsBefore=await received()
-    await action('setProvider',{kind:'built-in'})
-  }
+  await action('setProvider',{kind:'built-in'})
   await ready()
-  if(!win) console.log('approximate received bytes',await received()-statsBefore)
   console.log('venv bytes',await size('runtime/.venv'),'model bytes',await size('models'))
   const bytes=await fs.readFile('verify/clip.wav')
   const result=await part.actions.transcribe(ctx,{bytes})
   assert.ok(!result.noSpeech && /review|thursday/i.test(result.text))
   console.log('unshared local expected words confirmed',result.detectedLanguage)
-  if(!win) {
-    await action('setSharing',{on:true})
-    const port=(await ready()).provider.sharing.port
-    const key=(await action('revealApiKey')).apiKey
-    await remote(port,key,'gateway')
-    await action('newApiKey')
-    assert.equal((await ready()).provider.sharing.port,port)
-    await remote(port,key,'old')
-    const newKey=(await action('revealApiKey')).apiKey
-    const host=Object.values(os.networkInterfaces()).flat().find(n=>n.family==='IPv4'&&!n.internal&&n.address.startsWith('10.'))?.address
-    assert.ok(host,'no private eth address')
-    await remote(port,newKey,'interface',host)
-    await action('setSharing',{on:false})
-    await ready()
-    await remote(port,newKey,'off')
-    console.log('metadata (outcome, seconds)',logs.map(x=>[x.outcome,x.seconds]))
+  console.log('Test-only pre-import before watcher succeeded')
+  const python=path.join(dir,'runtime','.venv','Scripts','python.exe')
+  const experiment=String.raw`
+import os, threading, time, sys
+from importlib.metadata import version
+print('numpy version',version('numpy'),flush=True)
+if sys.argv[1]=='reading':
+    t=threading.Thread(target=lambda: os.read(0,1),daemon=True);t.start();time.sleep(.2)
+print('start importing',flush=True)
+import numpy
+print('imported',flush=True)
+`
+  for(const mode of ['idle','reading']){
+    const child=promisify(execFile)(python,['-c',experiment,mode],{timeout:30000})
+    const t=Date.now()
+    child.child.stdout.on('data',chunk=>console.log(mode,Date.now()-t,chunk.toString().trim()))
+    const release=setTimeout(()=>{console.log('end stdin',mode,Date.now()-t);child.child.stdin.end()},7000)
+    try {await child} finally {clearTimeout(release)}
   }
 } finally {
   const at=Date.now()
diff --git a/verify/trace/sitecustomize.py b/verify/trace/sitecustomize.py
index 3c90341..cc37e03 100644
--- a/verify/trace/sitecustomize.py
+++ b/verify/trace/sitecustomize.py
@@ -4,3 +4,5 @@ if 'serve-http' in sys.argv:
     diag = open(os.environ['TRACE_DEST'],'w')
     print('serve-http entered',file=diag,flush=True)
     faulthandler.dump_traceback_later(18,repeat=True,file=diag)
+    # Test-only import order control. The caller still starts the real parent watcher.
+    import faster_whisper
```
