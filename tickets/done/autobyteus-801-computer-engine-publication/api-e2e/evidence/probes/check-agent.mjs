import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>fs.readFileSync(name,'utf8').trim();
const journal=read('agent-answer.txt');
const all=read('agent.jsonl').split('\n').map(l=>JSON.parse(l));
const events=all.slice(all.findLastIndex(e=>e.event==='paths'));
const one=event=>events.find(e=>e.event===event);
const {cid,actual}=one('guest');
assert.match(actual,/^[a-f0-9]{12}$/);
assert.equal(one('installed').ready,true);
assert.deepEqual(one('installed').records,[]);
const calls=events.filter(e=>e.type==='TOOL_EXECUTION_SUCCEEDED');
assert.deepEqual(calls.map(e=>e.tool),['create_computer','run_in_computer','destroy_computer']);
for(const c of calls) {
 assert.equal(c.computer,cid);
 const start=events.slice(0,events.indexOf(c)).findLast(e=>e.type==='TOOL_EXECUTION_STARTED'&&e.tool===c.tool);
 assert.ok(start);
 console.log(c.tool,cid,Date.parse(c.at)-Date.parse(start.at),'ms');
}
assert.ok(journal.includes('computerId: '+cid)&&journal.includes('hostname: '+actual));
assert.ok(journal.includes('Run in computer '+cid+': hostname → ok'));
assert.ok(journal.includes('"exitCode":0,"timedOut":false'));
assert.ok(journal.includes('Destroy computer '+cid+' → ok'));
assert.ok(one('screen').typed);
assert.deepEqual(one('after destroy').records,[]);
assert.equal(one('remove').state,'notInstalled');
assert.equal(one('cleanup').processes,0);
assert.deepEqual(one('cleanup').hostDockerCalls,[]);
console.log('PASS: journal answer matches guest; screen marker delivered via '+one('screen').mode+'; no remaining computer or VM process');
