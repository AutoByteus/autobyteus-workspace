import { stubProviderClient } from '../../../helpers/stub-provider-client.js';
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LLMRequestAssembler } from '../../../../src/agent/llm-request-assembler.js';
import { ToolResultEvent } from '../../../../src/agent/events/agent-events.js';
import { ToolInvocation } from '../../../../src/agent/tool-invocation.js';
import { DeepSeekLLM } from '../../../../src/llm/api/deepseek-llm.js';
import { LlmStreamingResponseHandler } from '../../../../src/agent/streaming/handlers/llm-streaming-response-handler.js';
import { LLMModel } from '../../../../src/llm/models.js';
import { LLMProvider } from '../../../../src/llm/providers.js';
import { LLMUserMessage } from '../../../../src/llm/user-message.js';
import { LLMConfig } from '../../../../src/llm/utils/llm-config.js';
import { CompleteResponse, ChunkResponse } from '../../../../src/llm/utils/response-types.js';
import { Message, MessageRole, ToolCallPayload, ToolResultPayload } from '../../../../src/llm/utils/messages.js';
import { MemoryManager } from '../../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../../src/memory/store/file-store.js';
import { providerApiKeyResolver } from '../../../unit/provider-api-key-resolver-test-helpers.js';
import { liveProviderTest } from '../../../../../test-support/test-vault/test-vault.js';
import { assembleTestRequest } from '../../../helpers/assemble-test-request.js';

const live = liveProviderTest('DeepSeek');

const TURN_ID = 'turn_test';

const buildModel = () =>
  new LLMModel({
    name: 'deepseek-v4-flash',
    value: 'deepseek-v4-flash',
    canonicalName: 'deepseek-v4-flash',
    provider: LLMProvider.DEEPSEEK
  });

const buildThinkingModel = () =>
  new LLMModel({
    name: 'deepseek-v4-pro',
    value: 'deepseek-v4-pro',
    canonicalName: 'deepseek-v4-pro',
    provider: LLMProvider.DEEPSEEK
  });

const TOOL_SCHEMA = {
  type: 'function',
  function: {
    name: 'echo_number',
    description: 'Returns the provided number',
    parameters: {
      type: 'object',
      properties: {
        number: { type: 'number' }
      },
      required: ['number'],
      additionalProperties: false
    }
  }
};

const WEATHER_TOOL_SCHEMA = {
  type: 'function',
  function: {
    name: 'get_weather',
    description: 'Returns a deterministic weather summary for the requested location and date',
    parameters: {
      type: 'object',
      properties: {
        location: { type: 'string' },
        date: { type: 'string' }
      },
      required: ['location', 'date'],
      additionalProperties: false
    }
  }
};

const runOptionalToolCallContinuation = async (llm: DeepSeekLLM): Promise<void> => {
  const toolPromptMessages = [
    new Message(MessageRole.SYSTEM, { content: 'You are a tool-using assistant.' }),
    new Message(MessageRole.USER, {
      content: 'Use echo_number with number 42 if a tool call is needed; otherwise explain why no tool is needed.'
    })
  ];
  const parser = new LlmStreamingResponseHandler({ turnId: TURN_ID, toolCallsEnabled: true });
  let assistantText = '';
  for await (const chunk of llm.streamMessages(toolPromptMessages, {
    tools: [TOOL_SCHEMA]
  })) {
    assistantText += chunk.content ?? '';
    parser.feed(chunk);
  }
  parser.finalize();

  const invocations = parser.getAllInvocations();
  if (!invocations.length) {
    expect(assistantText.trim().length).toBeGreaterThan(0);
    return;
  }

  const continuationMessages = [
    ...toolPromptMessages,
    new Message(MessageRole.ASSISTANT, {
      content: null,
      tool_payload: new ToolCallPayload(
        invocations.map((invocation) => ({
          id: invocation.id,
          name: invocation.name,
          arguments: invocation.arguments
        }))
      )
    }),
    ...invocations.map(
      (invocation) =>
        new Message(MessageRole.TOOL, {
          content: null,
          tool_payload: new ToolResultPayload(invocation.id, invocation.name, { number: 42, ok: true })
        })
    ),
    new Message(MessageRole.USER, {
      content: 'All tool results are available. Provide one short final sentence.'
    })
  ];

  const continuationResponse = await llm.sendMessages(continuationMessages);
  expect(typeof continuationResponse.content).toBe('string');
  expect((continuationResponse.content ?? '').trim().length).toBeGreaterThan(0);
};

describe('DeepSeekLLM reasoning continuation payloads', () => {
  it('sends memory-preserved reasoning_content on assistant tool-call messages through the configured DeepSeekLLM path', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deepseek-reasoning-continuation-'));
    const createMock = vi.fn().mockResolvedValue({
      choices: [
        {
          message: {
            role: 'assistant',
            content: 'The forecast is sunny.',
            reasoning_content: 'The tool result contains the forecast.'
          }
        }
      ]
    });
    let llm: DeepSeekLLM | null = null;

    try {
      llm = new DeepSeekLLM(
        buildThinkingModel(),
        new LLMConfig({
          extraParams: {
            reasoning_effort: 'high',
            thinking_type: 'enabled'
          }
        }),
        providerApiKeyResolver('synthetic-deepseek-key')
      );
      (llm as any).providerClient = stubProviderClient({
        chat: {
          completions: {
            create: createMock
          }
        }
      });

      const manager = new MemoryManager({
        store: new FileMemoryStore(tempDir, 'agent_deepseek_reasoning_continuation')
      });
      const turnId = manager.startTurn();
      manager.appendWorkingContextUserMessage('How is the weather in Hangzhou tomorrow?');

      const invocation = new ToolInvocation(
        'get_weather',
        { location: 'Hangzhou', date: 'tomorrow' },
        'call_weather_1',
        turnId
      );
      manager.ingestToolIntents([invocation], turnId, {
        assistantContent: 'I will look up the weather first.',
        assistantReasoning: 'The user asks for current weather data, so I need the weather tool.'
      });
      manager.ingestToolResults(
        [new ToolResultEvent(
          'get_weather',
          { location: 'Hangzhou', date: 'tomorrow', forecast: 'sunny' },
          'call_weather_1',
          undefined,
          { location: 'Hangzhou', date: 'tomorrow' },
          turnId
        )],
        turnId
      );

      const assembler = new LLMRequestAssembler(manager, llm.model);
      const request = await assembleTestRequest(assembler, null, {
        turnId,
        requestId: 'request_deepseek_reasoning_continuation'
      } as any, undefined, [WEATHER_TOOL_SCHEMA]);

      await llm.sendMessages(request.outboundMessages, {
        tools: request.tools
      });

      expect(createMock).toHaveBeenCalledTimes(1);
      const [params] = createMock.mock.calls[0] ?? [];
      expect(params.model).toBe('deepseek-v4-pro');
      expect(params.reasoning_effort).toBe('high');
      expect(params.thinking).toEqual({ type: 'enabled' });
      expect(params).not.toHaveProperty('extra_body');
      expect(params.tools).toEqual([WEATHER_TOOL_SCHEMA]);
      expect(params).not.toHaveProperty('tool_choice');
      expect(params.messages).toHaveLength(3);
      expect(params.messages[0]).toMatchObject({
        role: 'user',
        content: 'How is the weather in Hangzhou tomorrow?'
      });
      expect(params.messages[1]).toMatchObject({
        role: 'assistant',
        content: 'I will look up the weather first.',
        reasoning_content: 'The user asks for current weather data, so I need the weather tool.',
        tool_calls: [
          {
            id: 'call_weather_1',
            type: 'function',
            function: {
              name: 'get_weather',
              arguments: JSON.stringify({ location: 'Hangzhou', date: 'tomorrow' })
            }
          }
        ]
      });
      expect(params.messages[2]).toMatchObject({
        role: 'tool',
        tool_call_id: 'call_weather_1',
        content: JSON.stringify({ location: 'Hangzhou', date: 'tomorrow', forecast: 'sunny' })
      });
    } finally {
      await llm?.cleanup();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});

live.describe('DeepSeekLLM Integration', () => {
  live.it('should successfully make a simple completion call', async () => {
    const llm = new DeepSeekLLM(buildModel(), new LLMConfig());
    const userMessage = new LLMUserMessage({ content: 'Hello, DeepSeek LLM!' });

    try {
      const response = await (llm as any)._sendUserMessageToLLM(userMessage, {});
      expect(response).toBeInstanceOf(CompleteResponse);
      expect(typeof response.content).toBe('string');
      expect(response.content.length).toBeGreaterThan(0);
    } finally {
      await llm.cleanup();
    }
  }, 120000);

  live.it('should stream response incrementally', async () => {
    const llm = new DeepSeekLLM(buildModel(), new LLMConfig());
    const userMessage = new LLMUserMessage({ content: 'Please write a short greeting.' });
    const receivedTokens: string[] = [];
    let completeResponse = '';

    try {
      for await (const chunk of (llm as any)._streamUserMessageToLLM(userMessage, {})) {
        expect(chunk).toBeInstanceOf(ChunkResponse);
        if (chunk.content) {
          receivedTokens.push(chunk.content);
          completeResponse += chunk.content;
        }
      }

      expect(receivedTokens.length).toBeGreaterThan(0);
      expect(completeResponse.length).toBeGreaterThan(0);
    } finally {
      await llm.cleanup();
    }
  }, 120000);

  live.it('should support public sendUserMessage', async () => {
    const llm = new DeepSeekLLM(buildModel(), new LLMConfig());
    const userMessageText = 'Can you summarize the following text: The quick brown fox jumps over the lazy dog.';
    const userMessage = new LLMUserMessage({ content: userMessageText });

    try {
      const response = await llm.sendUserMessage(userMessage);
      expect(response).toBeInstanceOf(CompleteResponse);
      expect(typeof response.content).toBe('string');
      expect(response.content.length).toBeGreaterThan(0);
    } finally {
      await llm.cleanup();
    }
  }, 120000);

  live.it('should support public streamUserMessage', async () => {
    const llm = new DeepSeekLLM(buildModel(), new LLMConfig());
    const userMessageText = 'Please list three benefits of using Python.';
    const userMessage = new LLMUserMessage({ content: userMessageText });
    const receivedTokens: string[] = [];
    let completeResponse = '';

    try {
      for await (const chunk of llm.streamUserMessage(userMessage)) {
        expect(chunk).toBeInstanceOf(ChunkResponse);
        if (chunk.content) {
          receivedTokens.push(chunk.content);
          completeResponse += chunk.content;
        }
      }

      expect(receivedTokens.length).toBeGreaterThan(0);
      expect(completeResponse.length).toBeGreaterThan(0);
    } finally {
      await llm.cleanup();
    }
  }, 120000);

  live.it('should accept tools without forced tool_choice and continue if the model chooses a tool call', async () => {
    const llm = new DeepSeekLLM(buildModel(), new LLMConfig());
    try {
      await runOptionalToolCallContinuation(llm);
    } finally {
      await llm.cleanup();
    }
  }, 120000);
});
