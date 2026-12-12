// API-REV-004: one throwaway test-engine-host for the merged CFA suite. No default Docker endpoint.
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {mkdirSync,existsSync,statSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'
import {createInterface} from 'node:readline'

const ext=process.argv[2]
const D='/private/tmp/ab808t', E='/private/tmp/ab808e', W='/private/tmp/ab808w', S=W+'/autobyteus-server-ts'
assert.equal(process.cwd(),W)
assert.equal(process.env.HOME,D+'/cfa-home')
assert.equal(process.env.TMPDIR,D+'/cfa-tmp')
const commit = (dir,n)=>execFileSync('git',['-C',dir,'rev-parse','--short='+n,'HEAD'],{encoding:'utf8'}).trim()
assert.equal(commit(W,10),'3d8ddd65d6')
assert.equal(commit(ext,7),'7990933')
assert(!existsSync(E))
mkdirSync(E)
mkdirSync(S+'/tests/.tmp',{recursive:true})
const host=spawn(process.execPath,[S+'/tests/e2e/computers/helpers/test-engine-host.mjs',
  '--package',ext+'/computer-engine','--dir',E+'/d','--short-dir',E+'/v',
  '--share-rw',S+'/tests/.tmp','--share-rw',D+'/cfa-tmp','--remove'],
  {stdio:['ignore','pipe','inherit']})
const closed=once(host,'close')
const lines=createInterface({input:host.stdout})
const endpoint={}
let complete=false
try {
  for await (const line of lines) {
    if (!line.includes('[progress]')) console.log(line)
    const pair = /^(COMPUTER_LIVE_E2E_DOCKER_(?:HOST|COMMAND|CONFIG))=(.*)$/.exec(line)
    if(pair) endpoint[pair[1]]=pair[2]
    if(!line.includes('running; SIGINT or SIGTERM'))continue
    const socket=E+'/v/c/sock/docker.sock', cli=E+'/d/docker/docker', config=E+'/d/docker-config'
    assert.equal(endpoint.COMPUTER_LIVE_E2E_DOCKER_HOST,'unix://'+socket)
    assert.equal(endpoint.COMPUTER_LIVE_E2E_DOCKER_COMMAND,cli)
    assert.equal(endpoint.COMPUTER_LIVE_E2E_DOCKER_CONFIG,config)
    assert(statSync(socket).isSocket())
    const image='autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247'
    assert.equal(image,'autobyteus/chrome-vnc@'+JSON.parse(readFileSync(S+'/docker/system-level.json','utf8')).baseImages.default)
    execFileSync(cli,['pull','-q',image],{env:{...process.env,DOCKER_HOST:'unix://'+socket,DOCKER_CONFIG:config},stdio:'inherit',timeout:900000})
    console.log(new Date().toISOString(),'test guest ready; starting CFA-01…11 via vitest')
    execFileSync('pnpm',['-C','autobyteus-server-ts','exec','vitest','run','tests/e2e/applications/application-computers-live.e2e.test.ts','--no-watch','--reporter=verbose'],
      {env:{...process.env,...endpoint,RUN_COMPUTER_LIVE_E2E:'1',APPLICATION_COMPUTERS_LIVE_EVIDENCE_DIR:D+'/CFA'},stdio:'inherit'})
    console.log(new Date().toISOString(),'CFA suite completed; starting CFA-DS013')
    execFileSync('bash',[fileURLToPath(new URL('./cfa-exclusion.sh',import.meta.url))],
      {env:{...process.env,...endpoint,RUN_COMPUTER_LIVE_E2E:'1'},stdio:'inherit'})
    complete=true
    host.kill('SIGTERM')
  }
} finally {
  if(!complete && host.exitCode===null)host.kill('SIGTERM')
  const [code]=await closed
  assert.equal(code,0)
  assert(complete)
  assert(!existsSync(E+'/v')&&!existsSync(E+'/d'))
}
