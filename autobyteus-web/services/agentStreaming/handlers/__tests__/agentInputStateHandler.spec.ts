import { describe,it,expect,vi } from 'vitest';
import { handleAgentInputState } from '../agentInputStateHandler';
import { handleAgentStatus } from '../agentStatusHandler';
import { beginLocalUserSubmission } from '~/services/runSubmission/localUserSubmission';
import { resolveAgentPrimaryAction } from '~/services/runSubmission/agentPrimaryAction';
import { parseServerMessage } from '../../protocol/messageParser';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
vi.mock('~/stores/runHistoryStore',()=>({useRunHistoryStore:()=>({applyRunNavigationEffect:vi.fn()})}));
const block={operationId:'operation',failureEpoch:1,heldTurnId:'A-turn',state:'awaiting_user' as const,code:'failed',message:'failed'};
const snapshot=(revision:number,entries:AgentInputStateDto['entries'],recovery:AgentInputStateDto['recoverableBlock']=block):AgentInputStateDto=>({run_instance_id:'live-1',revision,entries,recoverableBlock:recovery});
const entry=(id:string,state:'held'|'queued'|'forwarded'):AgentInputStateDto['entries'][number]=>({sequence:id==='A'?1:2,message_id:id,dedupe_key:`input:${id}`,turn_id:state==='queued'?null:`${id}-turn`,content:`real ${id}`,state,sender_type:'user', accepted_at: '2026-11-23T16:55:09.000Z',file_attachments:[{uri:'/workspace/plan.md',file_type:'Markdown',file_name:'plan.md'}]});
const context=()=>({state:{runId:'run',currentStatus:AgentStatus.Idle,recoverableBlock:null,inputProjection:null,conversation:{messages:[],updatedAt:''},pendingMessages:[],markEventMonitorPresentationChanged(){}},requirement:'real A',contextFilePaths:[],requestedSkillNames:[],submissionPending:false,get conversation(){return this.state.conversation}} as any);
describe('live compaction input projection',()=>{
 it('merges optimistic identity and admitted attachments, holds A without false completion and queues B without duplicate bubbles',()=>{
  const c=context();beginLocalUserSubmission(c,{ draft: { requirement: c.requirement, requestedSkillNames: c.requestedSkillNames ?? [], requestedMentions: c.requestedMentions ?? [] },text:'real A',attachments:[],navigationTarget:null,identity:{messageId:'A',dedupeKey:'input:A'}});
  c.conversation.messages.push({type:'ai',text:'',segments:[],isComplete:false,timestamp:new Date()});
  expect(handleAgentInputState(snapshot(1,[entry('A','held'),entry('B','queued')]),c)).toBe(true);
  // The pending tray (autobyteus-688 C-3), after the rows: the own send merged into its entry, no row of either.
  expect(c.conversation.messages.filter((m:any)=>m.type==='user')).toHaveLength(0);
  expect(c.state.pendingMessages).toHaveLength(2);
  expect(c.state.pendingMessages[0]).toMatchObject({messageId:'A',text:'real A',pendingInput:{state:'held'},contextFilePaths:[{locator:'/workspace/plan.md'}]});
  handleAgentStatus({status:'error',background_tasks_running:0, last_turn_failed: false,recoverableBlock:block},c);
  expect(c.conversation.messages[0].isComplete).toBe(false);
  expect(resolveAgentPrimaryAction({hasContext:true,status:c.state.currentStatus,submissionPending:false,interruptPending:false,isUploading:false,hasDraft:true})).toEqual({kind:'send',enabled:true});
  expect(handleAgentInputState(snapshot(1,[]),c)).toBe(false);
  handleAgentInputState(snapshot(2,[entry('A','forwarded'),entry('B','queued')],{...block,state:'recovering'}),c);
  expect(c.state.pendingMessages[0].pendingInput.state).toBe('forwarded');
  // Recovering is working again: Stop with nothing to send, Send with a draft (autobyteus-925).
  expect(resolveAgentPrimaryAction({hasContext:true,status:c.state.currentStatus,submissionPending:false,interruptPending:false,isUploading:false,hasDraft:false}).kind).toBe('interrupt');
  expect(resolveAgentPrimaryAction({hasContext:true,status:c.state.currentStatus,submissionPending:false,interruptPending:false,isUploading:false,hasDraft:true}).kind).toBe('send');
  // The input state no longer holds them: they leave the tray (A's row would have come with its turn).
  handleAgentInputState(snapshot(3,[],null),c);expect(c.state.pendingMessages).toEqual([]);
 });
 it('keeps earlier rows and shows the run-level error while a turn is held; a new runtime clears stale badges without replay',()=>{
  const c=context();c.conversation.messages=[{type:'user',messageId:'A',text:'real A',timestamp:new Date()},{type:'ai',text:'actual answer',segments:[],isComplete:true,timestamp:new Date()}];
  handleAgentInputState(snapshot(1,[entry('B','queued')],block),c);
  expect(c.state.currentStatus).toBe(AgentStatus.Error);expect(c.conversation.messages[0].pendingInput).toBeUndefined();
  expect(c.conversation.messages[1]).toMatchObject({text:'actual answer',isComplete:true});
  expect(c.state.pendingMessages.map((m:any)=>[m.messageId,m.pendingInput.state])).toEqual([['B','queued']]);
  handleAgentInputState({...snapshot(0,[],null),run_instance_id:'new-live'},c);
  expect(c.state.recoverableBlock).toBeNull();expect(c.state.pendingMessages).toEqual([]);
  expect(c.conversation.messages).toHaveLength(2);
 });
 it('strictly parses current state on the agent stream (a member\'s too: its own stream, autobyteus-688 C-6)',()=>{
  const payload=snapshot(1,[entry('A','held')]);
  expect(parseServerMessage(JSON.stringify({type:'AGENT_INPUT_STATE',payload}))).toEqual({type:'AGENT_INPUT_STATE',payload});
  expect(()=>parseServerMessage(JSON.stringify({type:'AGENT_INPUT_STATE',payload:{...payload,outbox:[]}}))).toThrow();
 });
});
