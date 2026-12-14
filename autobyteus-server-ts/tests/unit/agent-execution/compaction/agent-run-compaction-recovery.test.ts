import { describe,it,expect,vi,afterEach } from 'vitest';
import { AgentInputUserMessage } from 'autobyteus-ts';
import { SenderType } from 'autobyteus-ts/agent/sender-type.js';
import { createRecoveryFixture, eventually, ORIGINAL_A, summary } from '../recovery-native-fixture.js';

afterEach(()=>vi.restoreAllMocks());
describe('AgentRun with real native backend and recovery gate (synthetic LLM)',()=>{
 it('keeps held A and queued B; standalone admission authorizes once, duplicate B does not replay; reconnect is exact',async()=>{
  const f=await createRecoveryFixture();
  try {
   f.compress.mockRejectedValueOnce(new Error('synthetic reject'));
   expect((await f.submit(ORIGINAL_A,'A')).ack.accepted).toBe(true);
   await eventually(()=>f.run.getInputStateSnapshot().entries.some(e=>e.state==='held'));
   const held=f.run.getInputStateSnapshot();
   expect(held.entries[0]).toMatchObject({message_id:'A',content:ORIGINAL_A,state:'held'});
   expect(f.registry.getRecord(f.run.runId,'A')?.state).toBe('HELD');
   const turn=held.entries[0].turn_id;
   expect(f.parent.requests).toHaveLength(3);
   const snapshots:any[]=[];const unsubscribe=f.run.subscribeToEvents(e=>{if(e.eventType==='AGENT_INPUT_STATE')snapshots.push(e.payload)});
   await eventually(()=>snapshots.length);
   expect(snapshots[0]).toEqual(held);unsubscribe();
   let release!:(s:string)=>void;f.compress.mockImplementationOnce(()=>new Promise(resolve=>{release=resolve}));
   const auth=vi.spyOn(f.backend.compactionRecovery,'authorize');
   await f.submit('B');await f.submit('B');
   await eventually(()=>!!release);
   expect(auth).toHaveBeenCalledTimes(1);
   expect(f.parent.requests).toHaveLength(3);
   expect(f.run.getInputStateSnapshot().entries.map(e=>[e.message_id,e.turn_id])).toEqual([['A',turn],['B',null]]);
   release(summary);
   await eventually(()=>f.parent.requests.length===5 && f.run.getInputStateSnapshot().entries.length===0);
   expect(f.parent.requests.slice(3).map(m=>m.at(-1)?.content)).toEqual([ORIGINAL_A,'B']);
   expect(f.rows.filter(content=>content===ORIGINAL_A)).toHaveLength(1);
   expect(f.registry.getRecord(f.run.runId,'A')?.state).toBe('COMPLETED');
   expect(f.run.getStatusSnapshot().recoverableBlock).toBeNull();
  }finally{await f.close()}
 },30000);
 it('does not use an agent reservation release as retry intent; stop fences before waiting for held quiescence',async()=>{
  const f=await createRecoveryFixture();
  try {
   f.compress.mockRejectedValueOnce(new Error('blocked'));
   await f.submit(ORIGINAL_A,'A');await eventually(()=>f.native.getCompactionRecovery()?.state==='awaiting_user');
   const reservation=await f.run.reserveUserMessage(new AgentInputUserMessage('agent input',SenderType.AGENT));
   if(!reservation.reserved)throw new Error('reservation rejected');
   reservation.reservation.commit().release();
   await new Promise(resolve=>setTimeout(resolve,30));
   expect(f.compress).toHaveBeenCalledTimes(1);expect(f.parent.requests).toHaveLength(3);
   await expect(f.run.terminate()).resolves.toMatchObject({accepted:true});
   expect(f.native.isRunning).toBe(false);expect(f.run.getInputStateSnapshot().entries).toEqual([]);
  }finally{await f.close()}
 },30000);
 it('an after-final compaction failure completes A once, starts prequeued B at once and leaves no block (DS-004)',async()=>{
  const f=await createRecoveryFixture(true);
  try {
   let reject!:(e:Error)=>void;f.compress.mockImplementationOnce(()=>new Promise((_,r)=>{reject=r}));
   await f.submit('A');await eventually(()=>!!reject);await f.submit('B');
   reject(new Error('post response exhausted'));
   await eventually(()=>f.parent.requests.length===5 && f.run.getInputStateSnapshot().entries.length===0
     && f.registry.getRecord(f.run.runId,'A')?.state==='COMPLETED');
   expect(f.parent.requests.slice(3).map(m=>m.at(-1)?.content)).toEqual(['A','B']);
   expect(f.native.getCompactionRecovery()).toBeNull();
   expect(f.run.getStatusSnapshot().recoverableBlock).toBeNull();
   // QR-002: B's small observation is no growth over the failed attempt, so no second attempt.
   expect(f.compress).toHaveBeenCalledTimes(1);
   expect(f.rows.filter(content=>content==='A')).toHaveLength(1);
  }finally{await f.close()}
 },30000);
 it('buffers held/terminal facts before dispatch ACK without duplicate forwarding, and ignores during-recovery credit',async()=>{
  const f=await createRecoveryFixture();
  try {
   const send=f.backend.dispatchUserInput.bind(f.backend);let releaseAck!:()=>void;
   vi.spyOn(f.backend,'dispatchUserInput').mockImplementationOnce(async input=>{const result=await send(input);await new Promise<void>(resolve=>{releaseAck=resolve});return result;});
   f.compress.mockRejectedValueOnce(new Error('first'));
   await f.submit(ORIGINAL_A,'A');await eventually(()=>f.native.getCompactionRecovery()?.state==='awaiting_user' && !!releaseAck);
   const epoch=f.native.getCompactionRecovery()!.failureEpoch;
   let reject!:(e:Error)=>void;f.compress.mockImplementationOnce(()=>new Promise((_,r)=>{reject=r}));
   await f.submit('B');await eventually(()=>!!reject);await f.submit('C');reject(new Error('second'));
   await eventually(()=>f.native.getCompactionRecovery()!.failureEpoch>epoch);
   expect(f.compress).toHaveBeenCalledTimes(2);expect(f.parent.requests).toHaveLength(3);
   expect(f.registry.getRecord(f.run.runId,'A')?.state).toBe('ADMITTED');
   await f.submit('D');await eventually(()=>f.parent.requests.length===4);
   releaseAck();await eventually(()=>f.parent.requests.length===7 && f.run.getInputStateSnapshot().entries.length===0);
   expect(f.parent.requests.slice(3).map(m=>m.at(-1)?.content)).toEqual([ORIGINAL_A,'B','C','D']);
   expect(f.rows.filter(content=>content===ORIGINAL_A)).toHaveLength(1);
   expect(f.compress).toHaveBeenCalledTimes(3);
  }finally{await f.close()}
 },30000);

});
