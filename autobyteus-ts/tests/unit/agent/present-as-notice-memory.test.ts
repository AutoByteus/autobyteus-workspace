import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentConfig } from '../../../src/agent/context/agent-config.js';
import { AgentRuntimeState } from '../../../src/agent/context/agent-runtime-state.js';
import { AgentContext } from '../../../src/agent/context/agent-context.js';
import { AgentTurn } from '../../../src/agent/agent-turn.js';
import { AgentInputUserMessage } from '../../../src/agent/message/agent-input-user-message.js';
import { MemoryIngestInputProcessor } from '../../../src/agent/input-processor/memory-ingest-input-processor.js';
import { LLMRequestAssembler } from '../../../src/agent/llm-request-assembler.js';
import { platformInputPrefaceMetadata } from '../../../src/agent/message/platform-input-preface-metadata.js';
import { presentAsNoticeMetadata, readPresentAsNotice } from '../../../src/agent/message/present-as-notice-metadata.js';
import { peerOwnerMetadata, readPeerOwnerNode } from '../../../src/agent/message/peer-owner-metadata.js';
import { RawTraceItem } from '../../../src/memory/models/raw-trace-item.js';
import { buildLLMUserMessage } from '../../../src/agent/message/multimodal-message-builder.js';
import { SenderType } from '../../../src/agent/sender-type.js';
import { BaseLLM } from '../../../src/llm/base.js';
import { LLMModel } from '../../../src/llm/models.js';
import { LLMProvider } from '../../../src/llm/providers.js';
import { LLMConfig } from '../../../src/llm/utils/llm-config.js';
import { MessageRole, type Message } from '../../../src/llm/utils/messages.js';
import { CompleteResponse, ChunkResponse } from '../../../src/llm/utils/response-types.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { assembleTestRequest, UNKNOWN_MEDIA_FACTS } from '../../helpers/assemble-test-request.js';

class DummyLLM extends BaseLLM {
  protected async _sendMessagesToLLM(_messages: Message[]): Promise<CompleteResponse> {
    return new CompleteResponse({ content: 'ok' });
  }
  protected async *_streamMessagesToLLM(_messages: Message[]): AsyncGenerator<ChunkResponse, void, unknown> {
    yield new ChunkResponse({ content: 'ok', is_complete: true });
  }
}

const HANDOVER = '[System: runtime hand-over]\nRead work_journal_000001.md completely.';
const CONTINUE = 'Continue the task where it was left off.';
const SENDER = 'system.usage_limit';
const tempDirs: string[] = [];

/** Ingests one input and assembles its request, as the native turn does. */
const ingestAndAssemble = async (message: AgentInputUserMessage) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'present-as-notice-'));
  tempDirs.push(tempDir);
  const memoryManager = new MemoryManager({ store: new FileMemoryStore(tempDir, 'agent_notice') });
  const model = new LLMModel({ name: 'dummy', value: 'dummy', canonicalName: 'dummy', provider: LLMProvider.OPENAI });
  const context = new AgentContext('agent_notice', new AgentConfig('name', 'role', 'desc', new DummyLLM(model, new LLMConfig())),
    new AgentRuntimeState('agent_notice'));
  const turn = new AgentTurn('turn_0001');
  context.state.memoryManager = memoryManager;
  context.state.activeTurn = turn;
  const event = { agentInputUserMessage: message } as any;
  await new MemoryIngestInputProcessor().process(message, context, event);
  await assembleTestRequest(new LLMRequestAssembler(memoryManager, UNKNOWN_MEDIA_FACTS), buildLLMUserMessage(message),
    { turnId: turn.turnId, requestId: `${turn.turnId}:llm:1`, inputRawTraceIds: turn.inputRawTraceIdsOf(event) },
    'System prompt', []);
  return {
    traces: memoryManager.listTurnRawTracesOrdered().filter((trace) => trace.turnId === turn.turnId),
    userEntry: memoryManager.getWorkingContextMessages().find((entry) => entry.role === MessageRole.USER)!,
  };
};

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('an input presented as a notice (autobyteus-646 R-10)', () => {
  it('round-trips the tag and rejects a malformed one', () => {
    expect(readPresentAsNotice(presentAsNoticeMetadata({ senderId: SENDER }))).toEqual({ senderId: SENDER, details: null });
    const details = { kind: 'sample', nested: { choice: 'new' } };
    expect(readPresentAsNotice(presentAsNoticeMetadata({ senderId: SENDER, details }))).toEqual({ senderId: SENDER, details });
    for (const invalid of [42, 'text', []]) {
      expect(readPresentAsNotice({ present_as_notice: { sender_id: SENDER, details: invalid } })).toEqual({ senderId: SENDER, details: null });
    }
    expect(readPresentAsNotice({ present_as_notice: { sender_id: ' ' } })).toBeNull();
    expect(readPresentAsNotice({ present_as_notice: 'x' })).toBeNull();
    expect(readPresentAsNotice({})).toBeNull();
  });

  it('with a preface combined in: two notice traces (the preface, then the input from its sender), no user trace; the model reads both', async () => {
    const details = { kind: 'sample', nested: { settings: { thinking: 'high' } } };
    const message = new AgentInputUserMessage(`${HANDOVER}\n\n${CONTINUE}`, SenderType.SYSTEM, null, {
      message_id: 'continue-1', ...presentAsNoticeMetadata({ senderId: SENDER, details }),
      ...platformInputPrefaceMetadata({ content: HANDOVER, senderId: 'system.runtime_handover', originalContent: CONTINUE, noticeId: 'handover-1' }),
    });
    const { traces, userEntry } = await ingestAndAssemble(message);
    expect(traces.map((trace) => [trace.traceType, trace.content, trace.senderId, trace.messageId])).toEqual([
      ['system_task_notification', HANDOVER, 'system.runtime_handover', 'handover-1'],
      ['system_task_notification', CONTINUE, SENDER, 'continue-1'],
    ]);
    expect(traces[0]!.toDict()).not.toHaveProperty('details');
    const stored = traces[1]!.toDict();
    expect(stored.details).toEqual(details);
    expect(RawTraceItem.fromDict(stored).details).toEqual(details);
    expect(RawTraceItem.fromDict({ ...stored, details: [] }).details).toBeUndefined();
    expect(userEntry.content).toBe(`${HANDOVER}\n\n${CONTINUE}`);
  });

  it('alone: one notice trace from its sender, and the model reads it', async () => {
    const message = new AgentInputUserMessage(CONTINUE, SenderType.SYSTEM, null, { message_id: 'continue-2', ...presentAsNoticeMetadata({ senderId: SENDER }) });
    const { traces, userEntry } = await ingestAndAssemble(message);
    expect(traces.map((trace) => [trace.traceType, trace.content, trace.senderId, trace.messageId])).toEqual([
      ['system_task_notification', CONTINUE, SENDER, 'continue-2'],
    ]);
    expect(userEntry.content).toBe(CONTINUE);
  });
});

describe('an input another node\'s owner wrote (autobyteus-677 REQ-003, S-5)', () => {
  it('round-trips the tag and rejects a malformed one', () => {
    expect(readPeerOwnerNode(peerOwnerMetadata({ nodeName: 'studio' }))).toBe('studio');
    expect(readPeerOwnerNode({ peer_owner: { node_name: ' ' } })).toBeNull();
    expect(readPeerOwnerNode({ peer_owner: 'studio' })).toBeNull();
    expect(readPeerOwnerNode({})).toBeNull();
  });

  it('is one user trace naming its node (stored as peer_owner_node); the model reads it as any input', async () => {
    const content = 'From the owner of node "studio":\n\nstatus?';
    const message = new AgentInputUserMessage(content, SenderType.USER, null, {
      input_origin: 'user_message', message_id: 'm-peer', dedupe_key: 'd-peer', ...peerOwnerMetadata({ nodeName: 'studio' }),
    });
    const { traces, userEntry } = await ingestAndAssemble(message);
    expect(traces.map((trace) => [trace.traceType, trace.content, trace.peerOwnerNode, trace.messageId])).toEqual([
      ['user', content, 'studio', 'm-peer'],
    ]);
    expect(traces[0]!.toDict()).toMatchObject({ trace_type: 'user', peer_owner_node: 'studio' });
    expect(userEntry.content).toBe(content);
  });

  it('the person\'s own input has no peer_owner_node; a trace of another type never carries it', () => {
    const own = new RawTraceItem({ id: 'u', ts: 1, turnId: 't', seq: 1, traceType: 'user', content: 'mine', sourceEvent: 'x' });
    expect(own.toDict()).not.toHaveProperty('peer_owner_node');
    const assistant = RawTraceItem.fromDict({ id: 'a', ts: 1, turn_id: 't', seq: 2, trace_type: 'assistant', content: 'ok', source_event: 'x', peer_owner_node: 'studio' });
    expect(assistant.peerOwnerNode).toBeUndefined();
    expect(assistant.toDict()).not.toHaveProperty('peer_owner_node');
    expect(RawTraceItem.fromDict({ id: 'p', ts: 1, turn_id: 't', seq: 3, trace_type: 'user', content: 'c', source_event: 'x', peer_owner_node: ' studio ' }).peerOwnerNode).toBe('studio');
  });
});
