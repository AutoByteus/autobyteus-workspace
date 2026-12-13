// PANEL | 38db0eeebc | macOS ARM64 2026-12-12 | node PANEL.mjs; command and environment in PANEL.log
// API-REV-005: run the existing browser probe only against the DEC-040 disposable engine.
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {mkdirSync,existsSync,statSync,readFileSync} from 'node:fs'
import {once} from 'node:events'
import {createInterface} from 'node:readline'

const ext=process.argv[2]
const D='/private/tmp/ab808t', E='/private/tmp/ab808e', W='/private/tmp/ab808w', S=W+'/autobyteus-server-ts'
assert.equal(process.cwd(),W)
assert.equal(process.env.HOME,D+'/panel-home')
assert.equal(process.env.TMPDIR,D+'/panel-tmp')
const commit = (dir,n)=>execFileSync('git',['-C',dir,'rev-parse','--short='+n,'HEAD'],{encoding:'utf8'}).trim()
assert.equal(commit(W,10),'38db0eeebc')
assert.equal(commit(ext,7),'7990933')
assert(!existsSync(E))
mkdirSync(E)
const host=spawn(process.execPath,[S+'/tests/e2e/computers/helpers/test-engine-host.mjs',
  '--package',ext+'/computer-engine','--dir',E+'/d','--short-dir',E+'/v',
  '--remove'],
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
    const env={...process.env,PATH:E+'/d/docker:'+process.env.PATH,DOCKER_HOST:'unix://'+socket,DOCKER_CONFIG:config,
      COREPACK_HOME:D+'/corepack',COREPACK_ENABLE_NETWORK:'0',npm_config_offline:'true',
      npm_config_manage_package_manager_versions:'false',NUXT_TELEMETRY_DISABLED:'1'}
    assert.equal(execFileSync('/usr/bin/which',['docker'],{env,encoding:'utf8'}).trim(),cli)
    console.log(new Date().toISOString(),'test guest ready; pulling',image)
    execFileSync(cli,['pull','-q',image],{env,stdio:'inherit',timeout:900000})
    console.log(new Date().toISOString(),'starting PANEL')
    const cwd=W+'/autobyteus-web', output=D+'/PANEL'
    assert(!existsSync(output))
    execFileSync(process.execPath,['tests/e2e/computers-panel-probe.mjs','--image='+image,'--output-dir='+output],
      {cwd,env,stdio:'inherit'})
    const report=JSON.parse(readFileSync(output+'/evidence.json','utf8'))
    assert.equal(report.result,'Pass')
    assert.deepEqual(report.cleanup,{container:'removed',page:'removed'})
    const first=report.cases.find(c=>c.id==='CP-01' && c.streams)
    const open=report.cases.find(c=>c.id==='CP-02')
    assert(first.ok && open.ok && open.cardButtons===1)
    assert.equal(first.realTitle,'Computer '+open.newStreams[0].computerId)
    assert.equal(open.newStreams[0].mode,'view')
    console.log('ready:',first.realTitle,'Open:',JSON.stringify(open))
    assert(!existsSync(cwd+'/pages/api-e2e-computers-panel.vue'))
    assert.equal(execFileSync(cli,['ps','-a','--format','{{.Names}}'],{env,encoding:'utf8'}).trim(),'')
    console.log('No containers or fixture page left')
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
