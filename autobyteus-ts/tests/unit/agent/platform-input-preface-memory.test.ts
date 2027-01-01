import fs from 'node:fs';
import { RawTraceItem } from '../../../src/memory/models/raw-trace-item.js';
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
import {
  platformInputPrefaceMetadata,
  noticeTextShownWithInput,
  readPlatformInputPreface,
  stripPlatformInputPreface,
} from '../../../src/agent/message/platform-input-preface-metadata.js';
import { buildLLMUserMessage } from '../../../src/agent/message/multimodal-message-builder.js';
import { presentAsNoticeMetadata } from '../../../src/agent/message/present-as-notice-metadata.js';
import { SenderType } from '../../../src/agent/sender-type.js';
import { BaseLLM } from '../../../src/llm/base.js';
import { LLMModel } from '../../../src/llm/models.js';
import { LLMProvider } from '../../../src/llm/providers.js';
import { LLMConfig } from '../../../src/llm/utils/llm-config.js';
import { MessageRole, type Message } from '../../../src/llm/utils/messages.js';
import { CompleteResponse, ChunkResponse } from '../../../src/llm/utils/response-types.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { MEMORY_MESSAGE_PROVENANCE_METADATA_KEY } from '../../../src/memory/working-context-provenance.js';
import { assembleTestRequest, UNKNOWN_MEDIA_FACTS } from '../../helpers/assemble-test-request.js';

class DummyLLM extends BaseLLM {
  protected async _sendMessagesToLLM(_messages: Message[]): Promise<CompleteResponse> {
    return new CompleteResponse({ content: 'ok' });
  }
  protected async *_streamMessagesToLLM(_messages: Message[]): AsyncGenerator<ChunkResponse, void, unknown> {
    yield new ChunkResponse({ content: 'ok', is_complete: true });
  }
}

const NOTICE = '[Platform notice — skill updated]\nRe-read /skills/code-review/SKILL.md.';
const SENDER = 'system.skill_update_notifier';
const tempDirs: string[] = [];

const setup = () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'preface-memory-'));
  tempDirs.push(tempDir);
  const memoryManager = new MemoryManager({ store: new FileMemoryStore(tempDir, 'agent_preface') });
  const model = new LLMModel({ name: 'dummy', value: 'dummy', canonicalName: 'dummy', provider: LLMProvider.OPENAI });
  const context = new AgentContext('agent_preface', new AgentConfig('name', 'role', 'desc', new DummyLLM(model, new LLMConfig())),
    new AgentRuntimeState('agent_preface'));
  const turn = new AgentTurn('turn_0001');
  context.state.memoryManager = memoryManager;
  context.state.activeTurn = turn;
  return { memoryManager, context, turn };
};

/** Runs the ingest step and then the request assembly for one input, as the native turn does. */
const ingestAndAssemble = async (message: AgentInputUserMessage) => {
  const { memoryManager, context, turn } = setup();
  const event = { agentInputUserMessage: message } as any;
  await new MemoryIngestInputProcessor().process(message, context, event);
  await assembleTestRequest(new LLMRequestAssembler(memoryManager, UNKNOWN_MEDIA_FACTS),
    buildLLMUserMessage(message),
    { turnId: turn.turnId, requestId: `${turn.turnId}:llm:1`, inputRawTraceIds: turn.inputRawTraceIdsOf(event) },
    'System prompt',
    [],
  );
  const traces = memoryManager.listTurnRawTracesOrdered().filter((trace) => trace.turnId === turn.turnId);
  const userEntry = memoryManager.getWorkingContextMessages().find((entry) => entry.role === MessageRole.USER)!;
  return { traces, userEntry };
};

const linkedTraceIds = (entry: Message): string[] => {
  const ids: string[] = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        if (key === 'rawTraceIds' && Array.isArray(item)) ids.push(...item.map(String));
        else visit(item);
      }
    }
  };
  visit(entry.metadata?.[MEMORY_MESSAGE_PROVENANCE_METADATA_KEY]);
  return ids;
};

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('platform input preface metadata', () => {
  const skill = { content: NOTICE, senderId: SENDER, noticeId: 'n1' };
  const handover = { content: 'Hand-over', senderId: 'system.runtime_handover', noticeId: 'n2', recordAsNotice: false };

  it('round-trips the ordered list, writing only the non-default recording flag', () => {
    const metadata = platformInputPrefaceMetadata({ notices: [handover, skill], originalContent: 'Continue.' });
    expect(metadata).toEqual({ platform_input_preface: { original_content: 'Continue.', notices: [
      { content: handover.content, sender_id: handover.senderId, notice_id: 'n2', record_as_notice: false },
      { content: NOTICE, sender_id: SENDER, notice_id: 'n1' },
    ] } });
    expect(readPlatformInputPreface(metadata)).toEqual({
      originalContent: 'Continue.', notices: [handover, { ...skill, recordAsNotice: true }],
    });
  });

  it('rejects a missing input, an empty list or a malformed notice anywhere in the list', () => {
    const entry = { content: NOTICE, sender_id: SENDER, notice_id: 'n1' };
    for (const notices of [null, [], [entry, null], [{ ...entry, notice_id: '' }], [{ ...entry, sender_id: ' ' }],
      [entry, { ...entry, content: '' }], [{ ...entry, record_as_notice: 'false' }]]) {
      expect(readPlatformInputPreface({ platform_input_preface: { notices, original_content: 'Go.' } })).toBeNull();
    }
    expect(readPlatformInputPreface({ platform_input_preface: { notices: [entry], original_content: null } })).toBeNull();
    expect(readPlatformInputPreface({})).toBeNull();
  });

  it('shows only the hand-over text with the input', () => {
    expect(noticeTextShownWithInput([handover, skill])).toBe(handover.content);
    expect(noticeTextShownWithInput([skill])).toBeUndefined();
  });

  it('strips all notices, keeping processor changes unless the prefix was rewritten', () => {
    const preface = { notices: [handover, skill], originalContent: 'Do the task.' };
    expect(stripPlatformInputPreface('Hand-over\n\n' + NOTICE + '\n\nProcessed.', preface)).toBe('Processed.');
    expect(stripPlatformInputPreface('Rewritten entirely.', preface)).toBe('Do the task.');
  });
});

describe('native memory for an input carrying a platform notice (SR-004, N-1)', () => {
  it('records one system notice and the input unchanged, and links the combined working-context entry to both traces', async () => {
    const combined = new AgentInputUserMessage(`${NOTICE}\n\nPlease review PR 12.`, SenderType.USER, null, {
      message_id: 'msg-1',
      ...platformInputPrefaceMetadata({ originalContent: 'Please review PR 12.', notices: [{ content: NOTICE, senderId: SENDER, noticeId: 'notice-1' }] }),
    });
    const { traces, userEntry } = await ingestAndAssemble(combined);

    expect(traces.map((trace) => [trace.traceType, trace.content, trace.senderId])).toEqual([
      ['user', 'Please review PR 12.', null],
      ['system_task_notification', NOTICE, SENDER],
    ]);
    expect(traces[0]!.messageId).toBe('msg-1');
    expect(traces.map((item) => item.sourceEvent)).toEqual(['LLMUserMessageReadyEvent', 'PlatformNotice']);
    // autobyteus-526: the notice trace keeps the notice's one id (the same as on its published notice), stored too.
    expect(traces[1]!.messageId).toBe('notice-1');
    expect(traces[1]!.toDict().message_id).toBe('notice-1');
    expect(RawTraceItem.fromDict(traces[1]!.toDict()).messageId).toBe('notice-1');
    // The model saw both together.
    expect(userEntry.content).toBe(`${NOTICE}\n\nPlease review PR 12.`);
    // N-1: linked explicitly to exactly the notice trace and the user trace (content lookup cannot match).
    expect(linkedTraceIds(userEntry).sort()).toEqual([traces[0]!.id, traces[1]!.id].sort());
  });

  it('links all recorded notices and keeps only the hand-over on the input itself', async () => {
    const notices = [
      { noticeId: 'handover', senderId: 'system.runtime_handover', content: 'Read the journal.', recordAsNotice: false },
      { noticeId: 'tools', senderId: 'system.tool_list_update_notifier', content: 'New tools.' },
      { noticeId: 'skills', senderId: SENDER, content: NOTICE },
    ];
    const content = ['Read the journal.', 'New tools.', NOTICE, 'Go.'].join('\n\n');
    const message = new AgentInputUserMessage(content, SenderType.USER, [], {
      message_id: 'input', ...platformInputPrefaceMetadata({ originalContent: 'Go.', notices }),
    });
    const { traces, userEntry } = await ingestAndAssemble(message);
    expect(traces.map((item) => [item.messageId, item.content, item.preface])).toEqual([
      ['input', 'Go.', 'Read the journal.'], ['tools', 'New tools.', undefined], ['skills', NOTICE, undefined],
    ]);
    expect(userEntry.content).toBe(content);
    expect(linkedTraceIds(userEntry).sort()).toEqual(traces.map((item) => item.id).sort());
  });

  // autobyteus-654 I1: a notice the conversation shows another way (the runtime hand-over, whose marker is its row) is
  // not kept as its own trace; the model still reads it, and the working-context entry links the input trace only.
  it('records only the input of a preface tagged recordAsNotice: false; the model still reads both', async () => {
    const HANDOVER = '[System: runtime hand-over] Another agent worked on this run before you.';
    const combined = new AgentInputUserMessage(`${HANDOVER}\n\nCarry on.`, SenderType.USER, null, {
      message_id: 'msg-3',
      ...platformInputPrefaceMetadata({ originalContent: 'Carry on.', notices: [{ content: HANDOVER, senderId: 'system.runtime_handover', noticeId: 'n-3', recordAsNotice: false }] }),
    });
    const { traces, userEntry } = await ingestAndAssemble(combined);

    expect(traces.map((trace) => [trace.traceType, trace.content])).toEqual([['user', 'Carry on.']]);
    expect(userEntry.content).toBe(`${HANDOVER}\n\nCarry on.`);
    expect(linkedTraceIds(userEntry)).toEqual([traces[0]!.id]);
    // autobyteus-83 REQ-011: the input's trace keeps the hand-over it was read with, for "Show the full message".
    expect(traces[0]!.preface).toBe(HANDOVER);
    expect(RawTraceItem.fromDict(traces[0]!.toDict()).preface).toBe(HANDOVER);
  });

  // autobyteus-83 REQ-011: the same hand-over on an input presented as a notice (the continue notice after a switch).
  it('keeps the hand-over on the notice trace of an input presented as a notice', async () => {
    const HANDOVER = '[System: runtime hand-over] Another agent worked on this run before you.';
    const SENTENCE = 'Continue the task where it was left off.';
    const combined = new AgentInputUserMessage(`${HANDOVER}\n\n${SENTENCE}`, SenderType.SYSTEM, null, {
      message_id: 'notice-9',
      ...presentAsNoticeMetadata({ senderId: 'system.failed_turn_continue' }),
      ...platformInputPrefaceMetadata({ originalContent: SENTENCE, notices: [{ content: HANDOVER, senderId: 'system.runtime_handover', noticeId: 'n-9', recordAsNotice: false }] }),
    });
    const { traces } = await ingestAndAssemble(combined);

    expect(traces.map((trace) => [trace.traceType, trace.content, trace.senderId, trace.messageId, trace.preface])).toEqual([
      ['system_task_notification', SENTENCE, 'system.failed_turn_continue', 'notice-9', HANDOVER],
    ]);
    expect(RawTraceItem.fromDict(traces[0]!.toDict()).preface).toBe(HANDOVER);
  });

  it('a notice that is its own row leaves no preface on its input', async () => {
    const combined = new AgentInputUserMessage(`${NOTICE}\n\nPlease review PR 12.`, SenderType.USER, null,
      platformInputPrefaceMetadata({ originalContent: 'Please review PR 12.', notices: [{ content: NOTICE, senderId: SENDER, noticeId: 'notice-1' }] }));
    const { traces } = await ingestAndAssemble(combined);

    expect(traces.map((trace) => trace.preface)).toEqual([undefined, undefined]);
    expect('preface' in traces[0]!.toDict()).toBe(false);
  });

  it('records an input presented as a notice as one system notice and no user message', async () => {
    const notice = new AgentInputUserMessage(NOTICE, SenderType.SYSTEM, null,
      { message_id: 'notice-2', ...presentAsNoticeMetadata({ senderId: SENDER }) });
    const { traces, userEntry } = await ingestAndAssemble(notice);

    expect(traces.map((trace) => [trace.traceType, trace.messageId])).toEqual([['system_task_notification', 'notice-2']]);
    expect(userEntry.content).toBe(NOTICE);
    expect(linkedTraceIds(userEntry)).toEqual([traces[0]!.id]);
  });

  it('handles an untagged message exactly as before (one user trace, linked by content)', async () => {
    const { traces, userEntry } = await ingestAndAssemble(new AgentInputUserMessage('Plain input.'));

    expect(traces.map((trace) => [trace.traceType, trace.content])).toEqual([['user', 'Plain input.']]);
    expect(linkedTraceIds(userEntry)).toEqual([traces[0]!.id]);
  });
});
