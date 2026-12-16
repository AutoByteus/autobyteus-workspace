import { describe, expect, it, vi } from 'vitest';
import { LLMRequestAssembler } from '../../../src/agent/llm-request-assembler.js';
import { computeLlmRequestPrefixDigest } from '../../../src/agent/llm-request-prefix-digest.js';
import { Message, MessageRole, ToolCallPayload, ToolResultPayload } from '../../../src/llm/utils/messages.js';
import { WorkingContext } from '../../../src/memory/working-context.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { OpenAIChatRenderer } from '../../../src/llm/prompt-renderers/openai-chat-renderer.js';
import { RawTraceItem } from '../../../src/memory/models/raw-trace-item.js';
import { LLMUserMessage } from '../../../src/llm/user-message.js';
import { CompleteResponse } from '../../../src/llm/utils/response-types.js';
import { ToolInvocation } from '../../../src/agent/tool-invocation.js';
import { ToolResultEvent } from '../../../src/agent/events/agent-events.js';
import { assembleTestRequest, UNKNOWN_MEDIA_FACTS } from '../../helpers/assemble-test-request.js';
import { WorkingContextFinalizer, createNaturalUserMessageProvenance } from '../../../src/memory/working-context-finalizer.js';
import { getWorkingContextMessageProvenance } from '../../../src/memory/working-context-provenance.js';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

class FakeMemoryManager {
  workingContext = new WorkingContext();
  bindRetainedReasoningToRequestPrefix = vi.fn((_digest: string) => false);
  private recoverySequence = 0;
  ensureWorkingContextToolProtocolSafeForNextLlm = vi.fn(() => ({
    messages: this.workingContext.buildMessages(),
    didRepair: false,
    repairs: [],
  }));

  getWorkingContextMessages(): Message[] {
    return this.workingContext.buildMessages();
  }

  ensureWorkingContextSystemMessage(content: string): boolean {
    if (this.getWorkingContextMessages().length) return false;
    this.workingContext.appendMessage(new Message(MessageRole.SYSTEM, { content }));
    return true;
  }

  appendWorkingContextUserMessage(message: Message): void {
    this.workingContext.appendMessage(message);
  }

  replaceWorkingContext(context: WorkingContext): void {
    this.workingContext = context.copy();
  }

  captureLlmRequestRecoverySnapshot = vi.fn((identity: { turnId: string; requestId: string }) => ({
    snapshotId: `fake_recovery_${++this.recoverySequence}`,
    turnId: identity.turnId,
    requestId: identity.requestId,
    workingContext: this.workingContext.copy(),
    compactionRequired: false,
    pendingCompactionRequest: null,
  }));

  restoreLlmRequestRecoverySnapshot = vi.fn((snapshot: { workingContext: WorkingContext }) => {
    this.workingContext = snapshot.workingContext.copy();
  });
}

describe('LLMRequestAssembler', () => {
  it('logs one warning when an unrecognisable image is omitted from the outbound copy', async () => {
    const assembler = new LLMRequestAssembler(new FakeMemoryManager() as any, {
      ...UNKNOWN_MEDIA_FACTS,
      imageSendLimits: { maxLongEdgePx: 2576, maxBase64Bytes: 5 * 1024 * 1024 },
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const request = await assembleTestRequest(
        assembler,
        new LLMUserMessage({ content: 'Look.', image_urls: ['data:image/jpeg;base64,PGh0bWw+'] }),
        { turnId: 'turn_image', requestId: 'turn_image:llm:1' }, 'System prompt', [],
      );
      expect(request.outboundMessages.at(-1)).toMatchObject({ content: 'Look.', image_urls: [] });
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        '[media-input] The image input was invalid or empty and was omitted from this request.',
      );
    } finally {
      warn.mockRestore();
    }
  });

  it('binds retained reasoning to the request prefix before compaction and again before the recovery checkpoint', async () => {
    const memoryManager = new FakeMemoryManager();
    const compaction = vi.fn(() => memoryManager.replaceWorkingContext(new WorkingContext([
      new Message(MessageRole.SYSTEM, { content: 'System prompt' }),
      new Message(MessageRole.SYSTEM, { content: 'Carried note' }),
      new Message(MessageRole.USER, { content: 'Earlier progress' }),
    ])));
    const tools = [{ name: 'read_file', description: 'Read a file', input_schema: { type: 'object' } }];
    const assembler = new LLMRequestAssembler(memoryManager as any, UNKNOWN_MEDIA_FACTS);

    assembler.prepareForRequest(tools, 'System prompt');
    compaction(); // LlmPhase runs the boundary's compaction step between the two.
    const request = await assembler.assembleRequest(
      [{ message: new LLMUserMessage({ content: 'next' }), rawTraceIds: null }], { turnId: 'turn_bind', requestId: 'turn_bind:llm:1' }, tools);

    const bind = memoryManager.bindRetainedReasoningToRequestPrefix;
    expect(bind.mock.calls.map(([digest]) => digest)).toEqual([
      computeLlmRequestPrefixDigest({ leadingSystem: [new Message(MessageRole.SYSTEM, { content: 'System prompt' })], tools }),
      computeLlmRequestPrefixDigest({
        leadingSystem: [
          new Message(MessageRole.SYSTEM, { content: 'System prompt' }),
          new Message(MessageRole.SYSTEM, { content: 'Carried note' }),
        ],
        tools,
      }),
    ]);
    const [beforeCompaction, afterCompaction] = bind.mock.invocationCallOrder;
    const compacted = compaction.mock.invocationCallOrder[0]!;
    expect(request.tools).toBe(tools);
    expect(beforeCompaction).toBeLessThan(compacted);
    expect(compacted).toBeLessThan(afterCompaction!);
    expect(afterCompaction).toBeLessThan(memoryManager.captureLlmRequestRecoverySnapshot.mock.invocationCallOrder[0]!);
  });
  it('removes thinking bound to a changed prefix before compaction captures its baseline (AC-006)', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-request-assembler-guard-'));
    try {
      const memoryManager = new MemoryManager({ store: new FileMemoryStore(tempDir, 'agent_guard') });
      const toolsV1 = [{ name: 'run_bash', description: 'Run a command.' }];
      const toolsV2 = [{ name: 'run_bash', description: 'Run a shell command (schema reloaded).' }];
      const identity = (turnId: string) => ({ turnId, requestId: `${turnId}:llm` });
      await assembleTestRequest(new LLMRequestAssembler(memoryManager, UNKNOWN_MEDIA_FACTS), new LLMUserMessage({ content: 'Start' }), identity('turn_1'), 'System prompt', toolsV1);
      memoryManager.ingestAssistantToolResponse(new CompleteResponse({ content: '', providerNativeAssistantTurn: { provider: 'anthropic', blocks: [
        { type: 'thinking', thinking: 'bound to toolsV1', signature: 'sig' },
        { type: 'tool_use', id: 'toolu_1', name: 'run_bash', input: { command: 'pwd' } },
      ] } }), [new ToolInvocation('run_bash', { command: 'pwd' }, 'toolu_1', 'turn_1')], 'turn_1');
      memoryManager.ingestToolResults([new ToolResultEvent('run_bash', { stdout: '/tmp' }, 'toolu_1', undefined, { command: 'pwd' }, 'turn_1')], 'turn_1');
      memoryManager.ingestAssistantResponse(new CompleteResponse({ content: 'Done.' }), 'turn_1', 'test');

      expect(JSON.stringify(memoryManager.getWorkingContextMessages())).toContain('"type":"thinking"');
      new LLMRequestAssembler(memoryManager, UNKNOWN_MEDIA_FACTS).prepareForRequest(toolsV2, 'System prompt');
      // What the boundary's compaction step would capture as its baseline.
      expect(JSON.stringify(memoryManager.getWorkingContextMessages())).not.toContain('"type":"thinking"');
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('appends the system prompt and user message without compaction', async () => {
    const memoryManager = new FakeMemoryManager();
    const assembler = new LLMRequestAssembler(memoryManager as any, UNKNOWN_MEDIA_FACTS);

    const request = await assembleTestRequest(assembler,
      new LLMUserMessage({ content: 'hello' }),
      { turnId: 'turn_0001', requestId: 'turn_0001:llm:1' },
      'System prompt',
      [],
    );

    expect(request.tools).toEqual([]);
    expect(request).not.toHaveProperty('renderedPayload');
    expect(memoryManager.getWorkingContextMessages().map((message) => message.role)).toEqual([MessageRole.SYSTEM, MessageRole.USER]);
    expect(request.outboundMessages).toEqual(memoryManager.getWorkingContextMessages());
    expect(memoryManager.ensureWorkingContextToolProtocolSafeForNextLlm).toHaveBeenCalledTimes(2);
    expect(request.recoverySnapshot).toMatchObject({
      turnId: 'turn_0001',
      requestId: 'turn_0001:llm:1',
    });
  });

  it('appends the current user message after the boundary compaction, before the recovery snapshot (REQ-013)', async () => {
    const memoryManager = new FakeMemoryManager();
    const assembler = new LLMRequestAssembler(memoryManager as any, UNKNOWN_MEDIA_FACTS);
    assembler.prepareForRequest([], 'System prompt');
    memoryManager.replaceWorkingContext(new WorkingContext([
      new Message(MessageRole.SYSTEM, { content: 'System prompt' }),
      new Message(MessageRole.USER, { content: 'Earlier progress:\n1. Durable summary' }),
    ]));
    const request = await assembler.assembleRequest(
      [{ message: new LLMUserMessage({ content: 'new input' }), rawTraceIds: null }], { turnId: 'turn_0002', requestId: 'turn_0002:llm:1' }, []);

    const canonical = memoryManager.getWorkingContextMessages();
    expect(canonical.map((message) => message.role)).toEqual([
      MessageRole.SYSTEM,
      MessageRole.USER,
      MessageRole.USER,
    ]);
    expect(canonical[1]?.content).toContain('Durable summary');
    expect(canonical[2]?.content).toBe('new input');
    expect(memoryManager.ensureWorkingContextToolProtocolSafeForNextLlm).toHaveBeenCalledTimes(2);
    expect(request.recoverySnapshot.workingContext.buildMessages().map(({ content }) => content)).toEqual([
      'System prompt',
      'Earlier progress:\n1. Durable summary',
      'new input',
    ]);
  });

  it('compacts and renders native tool history without appending a user message when the additional message is null', async () => {
    const memoryManager = new FakeMemoryManager();
    const compactedHistory = new WorkingContext([
      new Message(MessageRole.SYSTEM, { content: 'System prompt' }),
      new Message(MessageRole.ASSISTANT, {
        content: 'Checking the workspace.',
        tool_payload: new ToolCallPayload([
          { id: 'call_read', name: 'read_file', arguments: { path: '/tmp/a.txt' } },
        ]),
      }),
      new Message(MessageRole.TOOL, {
        tool_payload: new ToolResultPayload('call_read', 'read_file', 'retained evidence'),
      }),
    ]);
    const assembler = new LLMRequestAssembler(memoryManager as any, UNKNOWN_MEDIA_FACTS);
    assembler.prepareForRequest([], 'System prompt');
    memoryManager.replaceWorkingContext(compactedHistory);
    const request = await assembler.assembleRequest([], { turnId: 'turn_tool', requestId: 'turn_tool:llm:2' }, []);

    expect(memoryManager.getWorkingContextMessages()).toEqual(compactedHistory.buildMessages());
    expect(memoryManager.getWorkingContextMessages().map(({ role }) => role)).toEqual([
      MessageRole.SYSTEM,
      MessageRole.ASSISTANT,
      MessageRole.TOOL,
    ]);
    expect((await new OpenAIChatRenderer().render(request.outboundMessages) as any[]).map(({ role }) => role)).toEqual([
      'system',
      'assistant',
      'tool',
    ]);
    expect(memoryManager.captureLlmRequestRecoverySnapshot).toHaveBeenCalledWith({
      turnId: 'turn_tool',
      requestId: 'turn_tool:llm:2',
      acceptedInputsStart: null,
    });
    expect(memoryManager.ensureWorkingContextToolProtocolSafeForNextLlm).toHaveBeenCalledTimes(2);
  });

  it('repairs already-poisoned native tool-call history before OpenAI-compatible render', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-request-assembler-repair-'));
    try {
      const store = new FileMemoryStore(tempDir, 'agent_request_repair');
      store.add([
        new RawTraceItem({
          id: 'rt_call_missing',
          ts: 1,
          turnId: 'turn_old',
          seq: 1,
          traceType: 'tool_call',
          content: '',
          sourceEvent: 'PendingToolInvocationEvent',
          toolName: 'generate_image',
          toolCallId: 'call_missing',
          toolArgs: { prompt: 'draw a sheep' },
        }),
      ]);
      const memoryManager = new MemoryManager({ store });
      memoryManager.replaceWorkingContext(new WorkingContext([
        new Message(MessageRole.SYSTEM, { content: 'System prompt' }),
        new Message(MessageRole.ASSISTANT, {
          content: 'I will draw page two.',
          tool_payload: new ToolCallPayload([
            { id: 'call_missing', name: 'generate_image', arguments: { prompt: 'draw a sheep' } },
          ]),
        }),
        new Message(MessageRole.USER, { content: 'already failed continue attempt' }),
      ]));

      const request = await assembleTestRequest(new LLMRequestAssembler(memoryManager, UNKNOWN_MEDIA_FACTS),
        new LLMUserMessage({ content: 'please continue there was a shutdown' }),
        { turnId: 'turn_new', requestId: 'turn_new:llm:1' },
        'System prompt',
        [],
      );

      const rendered = await new OpenAIChatRenderer().render(request.outboundMessages) as any[];
      const assistantIndex = rendered.findIndex((message) => Array.isArray(message.tool_calls));
      expect(assistantIndex).toBeGreaterThanOrEqual(0);
      expect(rendered[assistantIndex + 1]).toMatchObject({
        role: 'tool',
        tool_call_id: 'call_missing',
      });
      expect(rendered[assistantIndex + 1].content).toContain(
        "operation did not complete or was interrupted before a result was recorded"
      );
      expect(rendered[assistantIndex + 2]).toMatchObject({ role: 'user' });
      expect(rendered[assistantIndex + 2].content).toContain('already failed continue attempt');
      expect(rendered[assistantIndex + 2].content).toContain('The user\'s current message is:');
      expect(rendered[assistantIndex + 2].content).toContain('please continue there was a shutdown');
      expect(rendered.at(-1)).toEqual(rendered[assistantIndex + 2]);
      expect(memoryManager.getWorkingContextMessages()[assistantIndex + 1]?.tool_payload).toBeInstanceOf(ToolResultPayload);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('takes no snapshot and leaves the post-compaction context unchanged when appending the input fails', async () => {
    const memoryManager = new FakeMemoryManager();
    memoryManager.replaceWorkingContext(new WorkingContext([
      new Message(MessageRole.SYSTEM, { content: 'System prompt' }),
      new Message(MessageRole.USER, { content: 'Pre-compaction M1' }),
    ]));
    vi.spyOn(memoryManager, 'appendWorkingContextUserMessage').mockImplementationOnce(() => {
      throw new Error('append failed');
    });
    const assembler = new LLMRequestAssembler(memoryManager as any, UNKNOWN_MEDIA_FACTS);
    assembler.prepareForRequest([], 'System prompt');
    memoryManager.replaceWorkingContext(new WorkingContext([
      new Message(MessageRole.SYSTEM, { content: 'System prompt' }),
      new Message(MessageRole.USER, { content: 'Accepted post-compaction M2' }),
    ]));

    await expect(assembler.assembleRequest(
      [{ message: new LLMUserMessage({ content: 'transient user input' }), rawTraceIds: null }], { turnId: 'turn_restore', requestId: 'turn_restore:llm:1' }, [],
    )).rejects.toThrow('append failed');

    expect(memoryManager.captureLlmRequestRecoverySnapshot).not.toHaveBeenCalled();
    expect(memoryManager.restoreLlmRequestRecoverySnapshot).not.toHaveBeenCalled();
    expect(memoryManager.getWorkingContextMessages().map(({ content }) => content)).toEqual([
      'System prompt',
      'Accepted post-compaction M2',
    ]);
  });

  describe('accepted inputs on a failed request (REQ-013)', () => {
    const withMemory = async (run: (memoryManager: MemoryManager) => Promise<void>) => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-request-assembler-accepted-'));
      try {
        await run(new MemoryManager({ store: new FileMemoryStore(tempDir, 'agent_accepted') }));
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    };
    const assembleThenFail = async (memoryManager: MemoryManager, input: LLMUserMessage, media?: 'keep') => {
      const assembler = new LLMRequestAssembler(memoryManager, UNKNOWN_MEDIA_FACTS);
      assembler.prepareForRequest([], 'System prompt');
      const request = await assembler.assembleRequest([{ message: input, rawTraceIds: null }], { turnId: 'turn_b', requestId: 'turn_b:llm:1' }, []);
      memoryManager.restoreLlmRequestRecoverySnapshot(request.recoverySnapshot, {
        reason: 'provider failed', sourceEvent: 'test', acceptedInputMedia: media,
      });
      return memoryManager.getWorkingContextMessages();
    };

    it('a failed request keeps the input as text without its media', async () => withMemory(async (memoryManager) => {
      const messages = await assembleThenFail(memoryManager,
        new LLMUserMessage({ content: 'Look at this.', image_urls: ['/tmp/b.png'], audio_urls: ['/tmp/b.mp3'] }));

      expect(messages.map(({ content }) => content)).toEqual(['System prompt', 'Look at this.']);
      expect(messages[1]).toMatchObject({ image_urls: [], audio_urls: [], video_urls: [] });
    }));

    it('a classified size refusal keeps the input with its media (acceptedInputMedia: keep)', async () => withMemory(async (memoryManager) => {
      const messages = await assembleThenFail(memoryManager,
        new LLMUserMessage({ content: 'Look at this.', image_urls: ['/tmp/b.png'] }), 'keep');

      expect(messages[1]).toMatchObject({ content: 'Look at this.', image_urls: ['/tmp/b.png'] });
    }));

    it('an input merged into an earlier user message loses only its own media', async () => withMemory(async (memoryManager) => {
      memoryManager.replaceWorkingContext(new WorkingContextFinalizer().finalize({ messages: [
        new Message(MessageRole.SYSTEM, { content: 'System prompt' }),
        createNaturalUserMessageProvenance(new Message(MessageRole.USER, { content: 'Earlier A.', image_urls: ['/tmp/a.png'] }),
          { kind: 'current_user', rawTraceIds: ['raw-a'], turnId: 'turn_a' }),
      ] }));

      const messages = await assembleThenFail(memoryManager,
        new LLMUserMessage({ content: 'Then B.', image_urls: ['/tmp/b1.png', '/tmp/b2.png'] }));

      expect(messages).toHaveLength(2);
      expect(messages[1]!.content).toContain('Earlier A.');
      expect(messages[1]!.content).toContain('Then B.');
      expect(messages[1]!.image_urls).toEqual(['/tmp/a.png']);
      // The provenance still describes the media: finalizing the context again accepts it.
      expect(() => new WorkingContextFinalizer().finalize({ messages })).not.toThrow();
      const provenance = getWorkingContextMessageProvenance(messages[1]!);
      expect(provenance?.kind === 'composed_user' && provenance.constituents.map((c) => c.kind === 'compacted_memory' ? null : c.imageRange))
        .toEqual([{ start: 0, end: 1 }, { start: 1, end: 1 }]);
    }));

    it('an assembly failure after the snapshot keeps the input without its media', async () => withMemory(async (memoryManager) => {
      const assembler = new LLMRequestAssembler(memoryManager, UNKNOWN_MEDIA_FACTS);
      assembler.prepareForRequest([], 'System prompt');
      vi.spyOn(memoryManager, 'ensureWorkingContextToolProtocolSafeForNextLlm').mockImplementationOnce(() => {
        throw new Error('render failed');
      });

      await expect(assembler.assembleRequest([{ message: new LLMUserMessage({ content: 'Look.', image_urls: ['/tmp/c.png'] }), rawTraceIds: null }],
        { turnId: 'turn_c', requestId: 'turn_c:llm:1' }, [])).rejects.toThrow('render failed');

      expect(memoryManager.getWorkingContextMessages().at(-1)).toMatchObject({ content: 'Look.', image_urls: [] });
    }));
  });
});
