import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AgentConfig } from '../../../../src/agent/context/agent-config.js';
import { AgentFactory } from '../../../../src/agent/factory/agent-factory.js';
import { AgentInputUserMessage } from '../../../../src/agent/message/agent-input-user-message.js';
import { InterAgentMessage } from '../../../../src/agent/message/inter-agent-message.js';
import { SenderType } from '../../../../src/agent/sender-type.js';
import { AgentStatus } from '../../../../src/agent/status/status-enum.js';
import { BaseLLM } from '../../../../src/llm/base.js';
import { LLMModel } from '../../../../src/llm/models.js';
import { LLMProvider } from '../../../../src/llm/providers.js';
import { LLMConfig } from '../../../../src/llm/utils/llm-config.js';
import { Message } from '../../../../src/llm/utils/messages.js';
import { ChunkResponse, CompleteResponse } from '../../../../src/llm/utils/response-types.js';
import { buildFinish } from '../../../../src/llm/utils/llm-response-finish.js';
import { buildLlmTokenUsageObservation } from '../../../../src/llm/utils/llm-token-usage-observation.js';
import { EventType } from '../../../../src/events/event-types.js';
import {COMPACTION_SUMMARY_INSTRUCTION,COMPACTION_SUMMARY_PROMPT} from '../../../../src/memory/compaction/compaction-summary-prompt.js';
import {COMPACTION_SUMMARY_HEADINGS} from '../../../../src/memory/compaction/compaction-summary-parser.js';
import {createEnabledMemoryCompactionConfiguration} from '../../../../src/memory/compaction/memory-compaction-configuration.js';
import {CompactionPolicy} from '../../../../src/memory/policies/compaction-policy.js';
import {resetAgentFactory,waitForCondition,waitForStatus} from './runtime-test-harness.js';
import { CompactionAttempts } from '../../../helpers/compaction-summary-request.js';
type SummaryRequest = { attempt: number; messages: Array<Record<string, unknown>>; kwargs: Record<string, unknown>; options: Record<string, unknown> };
/** The agent's own LLM: agent requests are recorded in `requests`; compaction summary requests are answered by `respondToSummary`. */
class RecordingMainLLM extends BaseLLM {
  readonly requests: Array<Array<Record<string, unknown>>> = [];
  readonly summaryRequests: SummaryRequest[] = [];
  readonly respondToSummary = vi.fn(async (_attempt: number): Promise<string> => taggedSummary);
  private readonly attempts = new CompactionAttempts();

  constructor(
    model: LLMModel,
    config: LLMConfig,
    private readonly promptTokensByCall: Array<number | null>
  ) {
    super(model, config);
  }

  protected async _sendMessagesToLLM(messages: Message[]): Promise<CompleteResponse> {
    const callIndex = this.recordRequest(messages);
    return new CompleteResponse(this.buildResponsePayload(callIndex));
  }

  protected async *_streamMessagesToLLM(messages: Message[], kwargs: Record<string, unknown> = {}, options: Record<string, unknown> = {}): AsyncGenerator<ChunkResponse, void, unknown> {
    const attempt = this.attempts.observe(messages, options.signal as AbortSignal | null | undefined);
    if (attempt) {
      const request = { attempt, messages: messages.map((message) => message.toDict()), kwargs, options };
      this.summaryRequests.push(request);
      const content = await this.respondToSummary(request.attempt);
      yield new ChunkResponse({ content, is_complete: true, usage: buildLlmTokenUsageObservation({ inputTokens: 50, outputTokens: 20, totalTokens: 70, rawUsage: null }) });
      return;
    }
    const callIndex = this.recordRequest(messages);
    yield new ChunkResponse({
      ...this.buildResponsePayload(callIndex),
      is_complete: true
    });
  }

  private recordRequest(messages: Message[]): number {
    this.requests.push(messages.map((message) => message.toDict()));
    return this.requests.length;
  }

  private buildResponsePayload(callIndex: number): ConstructorParameters<typeof ChunkResponse>[0] {
    const promptTokens = callIndex - 1 < this.promptTokensByCall.length
      ? this.promptTokensByCall[callIndex - 1]!
      : 1;
    return {
      content: `assistant-turn-${callIndex}`,
      usage: buildLlmTokenUsageObservation({
        inputTokens: promptTokens,
        outputTokens: 1,
        totalTokens: promptTokens === null ? null : promptTokens + 1,
        rawUsage: null,
      }),
    };
  }
}


const summary = COMPACTION_SUMMARY_HEADINGS.map(h=>`## ${h}\n- Preserve scope. No deployment approved. /repo/check.ts remains unrun.`).join('\n\n');
const taggedSummary = `<compaction_summary>\n${summary}\n</compaction_summary>`;
// One failed compaction operation = 2 cached + 3 transcript attempts. A user retry reuses the operation id.
const ATTEMPTS_PER_FAILED_OPERATION = 5;
describe('compaction on the agent\'s own model, narrow runtime integration',()=>{
 beforeEach(()=>{resetAgentFactory();vi.spyOn(console,'debug').mockImplementation(()=>undefined);});
 afterEach(()=>{resetAgentFactory();vi.restoreAllMocks();});
 it.each([false,true])('continues with one summary; explicit user retry=%s',async(failFirst)=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'direct-runtime-'));
  const main=new RecordingMainLLM(new LLMModel({name:'parent',value:'parent',canonicalName:'parent',provider:LLMProvider.OPENAI,maxContextTokens:12000,activeContextTokens:12000,compactionSummaryMode:'cached_conversation'}),new LLMConfig({maxTokens:200,compactionRatio:0.5,safetyMarginTokens:10}),[200,200,200,7000,200]);
  if(failFirst) main.respondToSummary.mockImplementation(async()=>main.summaryRequests.length<=ATTEMPTS_PER_FAILED_OPERATION?'invalid':taggedSummary);
  const config=new AgentConfig('test','tester','direct compaction',main);config.memoryDir=dir;
  config.memoryCompaction=createEnabledMemoryCompactionConfiguration(new CompactionPolicy());
  const agent=new AgentFactory().createAgent(config);const events:any[]=[];const usage:any[]=[];
  try{
   agent.start();expect(await waitForStatus(agent.context,status=>status===AgentStatus.IDLE)).toBe(true);
   agent.context.statusManager?.notifier.subscribe(EventType.AGENT_COMPACTION_STATUS_UPDATED,(event)=>events.push(event));
   agent.context.statusManager?.notifier.subscribe(EventType.AGENT_TOKEN_USAGE_UPDATED,(event)=>usage.push(event));
   for(let i=1;i<=3;i++){
    await agent.postUserMessage(new AgentInputUserMessage(`Seed ${i}: ${'context '.repeat(1100)}`));
    expect(await waitForCondition(()=>main.requests.length===i&&agent.currentStatus===AgentStatus.IDLE&&agent.context.state.activeTurn===null,10000)).toBe(true);
   }
   await agent.postUserMessage(new AgentInputUserMessage('Complete this turn and compact.'));
   expect(await waitForCondition(()=>events.some(e=>e.phase===(failFirst?'failed':'completed'))&&agent.context.state.activeTurn===null,15000)).toBe(true);
   if(failFirst){
    // 2 cached + 3 transcript attempts on the agent's own model, each one call. After a final answer
    // a failure never holds (DS-004): no block, the operation is cleared, the next turn runs.
    expect(main.summaryRequests.map(({attempt})=>attempt)).toEqual([1,2,3,4,5]);
    expect(main.summaryRequests.slice(2).every(({messages})=>messages[0]?.content===COMPACTION_SUMMARY_PROMPT)).toBe(true);
    expect(main.requests).toHaveLength(4);
    expect(agent.context.state.memoryManager?.getPendingCompactionGate().kind).toBe('none');
    expect(agent.getCompactionRecovery()).toBeNull();
   }
   await agent.postUserMessage(new AgentInputUserMessage('Continue with the approved scope.'));
   expect(await waitForCondition(()=>main.requests.length===5&&agent.currentStatus===AgentStatus.IDLE,10000)).toBe(true);
   if(failFirst){
    // The next turn's request fits, so no new attempt runs before it (QR-002: it waits for growth).
    expect(main.summaryRequests).toHaveLength(ATTEMPTS_PER_FAILED_OPERATION);
    expect(events.filter(e=>e.phase==='completed')).toHaveLength(0);
    expect(agent.context.state.memoryManager!.hasPendingCompaction()).toBe(false);
    return;
   }
   expect(main.summaryRequests).toHaveLength(1);
   // The successful summary is the cached request: the agent's last conversation request, unchanged, plus its reply and the instruction.
   const cached=main.summaryRequests.at(-1)!;
   expect(cached.attempt).toBe(1);
   expect(cached.options).toMatchObject({promptCacheScope:'conversation',retryMode:'single_attempt'});
   // REQ-009: the agent's 200-token limit is raised for summary requests to min(16,384, context 12,000 / 4) = 3,000.
   expect(main.summaryRequests.map(({options})=>options.maxOutputTokens)).toEqual(main.summaryRequests.map(()=>3000));
   expect(cached.messages.at(-1)).toMatchObject({role:'user',content:COMPACTION_SUMMARY_INSTRUCTION});
   expect(cached.messages.slice(0,main.requests[3]!.length)).toEqual(main.requests[3]);
   expect(usage.filter(e=>e.ingestion_kind==='autobyteus_compaction')).toHaveLength(main.summaryRequests.length);
   expect(events.filter(e=>e.phase==='completed')).toHaveLength(1);
   expect(new Set(events.map(e=>e.compaction_operation_id)).size).toBe(1);
   const manager=agent.context.state.memoryManager!;
   expect(manager.hasPendingCompaction()).toBe(false);
   // Compaction writes only the summary: no retired episodic/semantic item file appears anywhere in the memory folder.
   const written=(fs.readdirSync(dir,{recursive:true}) as string[]).map(file=>path.basename(file));
   expect(written.filter(file=>file==='episodic.jsonl'||file==='semantic.jsonl')).toEqual([]);
   expect(main.requests[4]?.some(message=>String(message.content).includes('No deployment approved'))).toBe(true);
  }finally{if(agent.isRunning)await agent.stop(2);await main.cleanup();fs.rmSync(dir,{recursive:true,force:true});}
 },30000);
});

const ORIGINAL_A = `ORIGINAL A MUST STAY ${'z'.repeat(21_000)}`;
describe('live core recovery positions (no provider)', () => {
 beforeEach(() => { resetAgentFactory(); vi.spyOn(console, 'debug').mockImplementation(() => undefined); });
 afterEach(() => { resetAgentFactory(); vi.restoreAllMocks(); });
 it.each(['recover', 'interrupt', 'stop'] as const)('retains original unsent A, runs its pipeline once, and can %s', async action => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'held-core-'));
  const main = new RecordingMainLLM(new LLMModel({ name:'parent', value:'parent', canonicalName:'parent', provider:LLMProvider.OPENAI, maxContextTokens:12000, activeContextTokens:12000, compactionSummaryMode:'cached_conversation' }), new LLMConfig({ maxTokens:200, compactionRatio:0.5, safetyMarginTokens:10 }), [200,200,200]);
  const config = new AgentConfig('held','tester','scope',main); config.memoryDir=dir;
  config.memoryCompaction=createEnabledMemoryCompactionConfiguration(new CompactionPolicy());
  const agent = new AgentFactory().createAgent(config); const completed:any[]=[];
  try {
   agent.start(); expect(await waitForStatus(agent.context, s => s===AgentStatus.IDLE)).toBe(true);
   agent.context.statusManager!.notifier.subscribe(EventType.AGENT_TURN_COMPLETED, e => completed.push(e));
   const usageEvents:any[]=[];
   agent.context.statusManager!.notifier.subscribe(EventType.AGENT_TOKEN_USAGE_UPDATED, e => { usageEvents.push(e); });
   for (let i=0;i<3;i++) {
    await agent.postUserMessage(new AgentInputUserMessage(`Seed ${i} ${'context '.repeat(1100)}`));
    expect(await waitForCondition(() => main.requests.length===i+1 && agent.context.state.activeTurn===null,10000)).toBe(true);
   }
   const memory=agent.context.state.memoryManager!;
   // Every attempt of the first compaction operation fails.
   main.respondToSummary.mockImplementation(async () => { if (main.summaryRequests.length <= ATTEMPTS_PER_FAILED_OPERATION) throw new Error('fixture host failure'); return taggedSummary; });
   // A's request would not fit the input budget (11,790): the boundary requests a hard-cap compaction
   // (UC-002), and a failure holds the turn because its next request cannot fit (DS-004).
   await agent.postUserMessage(new AgentInputUserMessage(ORIGINAL_A));
   expect(await waitForCondition(() => Boolean(agent.getCompactionRecovery()?.heldTurnId) && agent.currentStatus===AgentStatus.ERROR,15000)).toBe(true);
   const original=agent.context.state.activeTurn!;
   expect(agent.getCompactionRecovery()).toMatchObject({ heldTurnId: original.turnId, state: 'awaiting_user' });
   expect(original).not.toBeNull(); expect(main.requests).toHaveLength(3); expect(completed).toHaveLength(3);
   const ingestions=vi.spyOn(memory,'ingestUserMessage');
   if(action==='recover') {
    await agent.postUserMessage(new AgentInputUserMessage('LATER B'));
    expect(await waitForCondition(() => main.requests.length===5 && agent.context.state.activeTurn===null,10000)).toBe(true);
    expect(completed).toHaveLength(5); expect(completed[3].turn_id).toBe(original.turnId);
    expect(ingestions).toHaveBeenCalledTimes(1); expect(ingestions.mock.calls[0][0].content).toBe('LATER B');
    expect(main.requests[3].at(-1)?.content).toBe(ORIGINAL_A); expect(main.requests[4].at(-1)?.content).toBe('LATER B');
    expect(main.summaryRequests).toHaveLength(ATTEMPTS_PER_FAILED_OPERATION + 1); expect(agent.getCompactionRecovery()).toBeNull();
    // AR-002: the blocked attempt consumed a call sequence; the retried call is still not a
    // continuation (compaction ran again above) and its call id is unique, not reused.
    const heldTurnCallIds = usageEvents.map((e) => e.llm_call_id).filter((id) => String(id).startsWith(`${original.turnId}:llm:`));
    // The successful compaction attempt is metered under its own compaction call id.
    expect(usageEvents.filter((e) => e.ingestion_kind === 'autobyteus_compaction').map((e) => e.llm_call_id))
      .toEqual([expect.stringMatching(new RegExp(`^${original.turnId}:compaction:.+:1$`))]);
    expect(heldTurnCallIds).toEqual([`${original.turnId}:llm:2`]);
    const allCallIds = usageEvents.map((e) => e.idempotency_key);
    expect(new Set(allCallIds).size).toBe(allCallIds.length);
   } else if(action==='interrupt') {
    await agent.interrupt();
    expect(await waitForCondition(() => agent.context.state.activeTurn===null,1000)).toBe(true);
    // The held turn ended: its block and operation end with it (retireTurn); nothing blocks the next turn.
    expect(agent.getCompactionRecovery()).toBeNull();
    expect(memory.hasPendingCompaction()).toBe(false);
    expect(main.requests).toHaveLength(3); expect(completed).toHaveLength(3);
   } else {
    await agent.stop(2); expect(agent.isRunning).toBe(false); expect(main.requests).toHaveLength(3); expect(completed).toHaveLength(3);
   }
  } finally { if(agent.isRunning) await agent.stop(2); fs.rmSync(dir,{recursive:true,force:true}); }
 },25000);
 it('an after-final failure completes consumed A once and starts prequeued B without a block (DS-004)', async () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'next-core-'));
  const main=new RecordingMainLLM(new LLMModel({name:'parent',value:'parent',canonicalName:'parent',provider:LLMProvider.OPENAI,maxContextTokens:12000,activeContextTokens:12000,compactionSummaryMode:'cached_conversation'}),new LLMConfig({maxTokens:200,compactionRatio:0.5,safetyMarginTokens:10}),[200,200,200,7000,200]);
  let rejectAttempt!:(error:Error)=>void;
  // The first attempt hangs until rejected; every attempt fails.
  main.respondToSummary.mockImplementation(async()=>{
   if(main.summaryRequests.length===1) return new Promise<string>((_,reject)=>{rejectAttempt=reject;});
   throw new Error('exhausted');
  });
  const config=new AgentConfig('next','tester','scope',main);config.memoryDir=dir;
  config.memoryCompaction=createEnabledMemoryCompactionConfiguration(new CompactionPolicy());
  const agent=new AgentFactory().createAgent(config);const answers:any[]=[];const completed:any[]=[];
  try {
   agent.start();expect(await waitForStatus(agent.context,s=>s===AgentStatus.IDLE)).toBe(true);
   agent.context.statusManager!.notifier.subscribe(EventType.AGENT_DATA_ASSISTANT_COMPLETE_RESPONSE,e=>answers.push(e));
   agent.context.statusManager!.notifier.subscribe(EventType.AGENT_TURN_COMPLETED,e=>completed.push(e));
   for(let i=0;i<3;i++) {
    await agent.postUserMessage(new AgentInputUserMessage(`Seed ${i} ${'context '.repeat(1100)}`));
    expect(await waitForCondition(()=>main.requests.length===i+1&&agent.context.state.activeTurn===null,10000)).toBe(true);
   }
   await agent.postUserMessage(new AgentInputUserMessage('CONSUMED A'));
   expect(await waitForCondition(()=>Boolean(rejectAttempt),10000)).toBe(true);
   const a=agent.context.state.activeTurn!.turnId;
   await agent.postUserMessage(new AgentInputUserMessage('PREQUEUED B'));
   rejectAttempt(new Error('exhausted'));
   expect(await waitForCondition(()=>main.requests.length===5&&agent.context.state.activeTurn===null,15000)).toBe(true);
   expect(agent.getCompactionRecovery()).toBeNull();
   expect(answers).toHaveLength(5);expect(answers[3].content).toBe('assistant-turn-4');
   expect(completed.filter(e=>e.turn_id===a)).toHaveLength(1);
   expect(main.requests[4].at(-1)?.content).toBe('PREQUEUED B');
   expect(main.summaryRequests).toHaveLength(ATTEMPTS_PER_FAILED_OPERATION);
  } finally {if(agent.isRunning)await agent.stop(2);fs.rmSync(dir,{recursive:true,force:true});}
 },30000);
});
