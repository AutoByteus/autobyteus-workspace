// autobyteus-808 DSK-APP: check consecutive observations from the isolated desktop, without launching it again.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const read = name => JSON.parse(fs.readFileSync(path.join(process.argv[2],name+'.json'),'utf8'))
const step = name => read('DSK-APP-'+name)
const install = step('install')
assert(install.before.install && install.after.switchOn === 'true' && install.after.state === 'On')
assert(step('panels').rootOpen)
const plain = step('create-Research')
const opened = step('screen-Research')
assert.equal(plain.target,opened.target)
assert.deepEqual(opened.screen,{width:1920,height:1080})
assert.equal(opened.row.state,'Running')
console.log('Install and Show settings; Research Create and Open:',plain.target,opened.screen,opened.mode)
for (const [name,action] of [['Lab','delete'],['Notes','remove']]) {
  const created = step('create-'+name)
  assert.equal(created.entry.name,name)
  const before = step('nodes-before-'+action)
  assert(before.rows.some(row=>row.startsWith(name+' computer ') && row.includes('Paired')))
  assert.deepEqual(before.nodes.find(x=>x.id===created.entry.id),created.entry)
  if (name==='Lab') {
    assert.equal(step('stop-Lab').stopped.state,'Stopped')
    assert(step('nodes-stopped').rows.some(row=>row.includes('Lab computer Stopped')))
    const window = step('open-autobyteus-Lab')
    assert.equal(window.windowContext.entryId,created.entry.id)
    const agents = step('agents-Lab')
    assert.deepEqual(window.entry,agents.entry)
    assert.equal(agents.entry.nodeId,created.entry.nodeId)
    assert(agents.ok && agents.builtin && !agents.empty)
    const deleted = step('delete-Lab')
    assert.equal(deleted.row.state,'Running')
    assert.equal(deleted.row.computerId,created.target)
    assert.equal(deleted.entryBefore.nodeId,created.entry.nodeId)
    assert(deleted.dialog.includes('Delete Lab?') && deleted.entryAfter==='gone')
    console.log('Same node after Stop, own window and Agents:',agents.entry.id,agents.initial,'Daily Assistant present, DEC-039 empty condition not met')
  } else {
    const removed = step('remove-engine')
    assert.deepEqual(removed.keptNamed.sort(),['Notes','Research'])
    assert(removed.after.install && !removed.nodesAfter.some(x=>x.id===created.entry.id))
    console.log('Engine Remove named exactly Notes and Research; Install offered again')
  }
  const after = step('nodes-after-'+action)
  assert(after['node-list-empty'] && after['paired-list-empty'])
  assert.deepEqual(after.rows,[])
  assert.deepEqual(after.nodes.map(x=>x.id),['embedded-local'])
  console.log(action,name,': paired and controlled lists empty; registry embedded only')
}
assert.equal(read('start').instanceId,read('stop').result.instanceId)
assert(read('stop').result.controlPortReleased && read('stop').result.serverPortReleased)
assert.deepEqual(read('final-list').result.instances,[])
console.log('Test shell forced cleanup:',read('stop').result.forced,'both ports released, no isolated instance')
