import { describe,it,expect,vi,afterEach } from 'vitest';
import { createRecoveryFixture,eventually,ORIGINAL_A } from '../recovery-native-fixture.js';

afterEach(()=>vi.restoreAllMocks());
describe('supported recovery lifecycle races with native runtime and server FIFO',()=>{
 it('root shutdown fences queued input and interrupts held A before quiescence, without consuming a retry',async()=>{
  const f=await createRecoveryFixture();
  try {
   f.compress.mockRejectedValueOnce(new Error('held'));
   await f.submit(ORIGINAL_A,'A');await eventually(()=>f.native.getCompactionRecovery()?.state==='awaiting_user');
   const block=f.native.getCompactionRecovery()!;
   const fenced=await f.run.fenceInputAndInterruptForRootShutdown();
   expect(fenced).toMatchObject({accepted:true});
   expect((await f.submit('B')).ack.accepted).toBe(false);
   expect(f.parent.requests).toHaveLength(3);expect(f.compress).toHaveBeenCalledOnce();
   expect(f.run.getInputStateSnapshot().entries).toEqual([]);
   await f.run.terminate();
   expect(await f.backend.compactionRecovery.authorize({block,userAdmissionId:'late'})).toBe('stopped');
   expect(f.compress).toHaveBeenCalledOnce();
  }finally{await f.close()}
 },30000);
});
