// DEC-041. Only pipe this into a disposable test node image, no network or binds, as root:
// docker run --rm -i --network=none --user=0:0 --entrypoint=node <image> --input-type=module < linux-rules.mjs
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, symlinkSync } from 'node:fs'
import { checkShareable } from '/opt/autobyteus/server-package/dist/computers/computer-folder-refusals.js'
import { vmPathOf } from '/opt/autobyteus/server-package/dist/computers/computer-folders.js'

assert.equal(process.platform,'linux')
assert(existsSync('/.dockerenv'))
const home = '/home/ann808'
const places = {home,appDataDir:home+'/.autobyteus/server-data',testVault:'/tmp/808-vault'}
const dir = path => {mkdirSync(path,{recursive:true});return path}
dir(places.appDataDir)
dir(places.testVault)
const refused = async (path,reason) => {
  await assert.rejects(checkShareable(path,places),{reason})
  console.log(path,reason)
}
for (const path of ['/proc','/sys','/dev','/run','/boot','/root','/lost+found','/cdrom']) {
  if (!existsSync(path)) dir(path)
  await refused(path,'system')
}
for (const path of ['/proc/self','/sys/kernel','/dev/shm',dir('/run/808-test')]) await refused(path,'system')
for (const name of ['.ssh','.aws','.gnupg','.claude','.codex','.grok','.docker','.kube','.config'])
  await refused(dir('/tmp/copy/'+name+'/sub'),'credentials')
symlinkSync(home,'/tmp/808-alias')
await refused('/tmp/808-alias','home')
symlinkSync(dir(home+'/.ssh'),'/tmp/808-link')
await refused('/tmp/808-link','credentials')
await refused(places.testVault,'appData')
for (const path of [dir(home+'/Work'),dir('/tmp/808-work')]) {
  assert.equal((await checkShareable(path,places)).path,path)
  for (const writable of [false,true]) {
    const point = vmPathOf(path,writable)
    assert.equal(point,(writable?'/host/w':'/host/r')+path)
    console.log(path,point)
  }
}
console.log('PASS Linux node rules only; not a Linux host VM check')
