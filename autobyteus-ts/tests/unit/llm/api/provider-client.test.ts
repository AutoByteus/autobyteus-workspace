import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnthropicLLM } from '../../../../src/llm/api/anthropic-llm.js';
import { GeminiLLM } from '../../../../src/llm/api/gemini-llm.js';
import { MistralLLM } from '../../../../src/llm/api/mistral-llm.js';
import { OpenAICompatibleLLM } from '../../../../src/llm/api/openai-compatible-llm.js';
import { OpenAIResponsesLLM } from '../../../../src/llm/api/openai-responses-llm.js';
import { QwenLLM } from '../../../../src/llm/api/qwen-llm.js';
import { LLMModel } from '../../../../src/llm/models.js';
import { LLMProvider } from '../../../../src/llm/providers.js';
import { LLMConfig } from '../../../../src/llm/utils/llm-config.js';
import { Message, MessageRole } from '../../../../src/llm/utils/messages.js';
import { SecretValue } from '../../../../src/secrets/secret-value.js';
import type { ProviderApiKeyResolver } from '../../../../src/secrets/provider-api-key-resolver.js';

const model = (provider: LLMProvider) =>
  new LLMModel({ name: 'm', value: 'm', canonicalName: 'm', provider, maxOutputTokens: 100 } as never);
const messages = [new Message(MessageRole.USER, 'hello')];

/** A vault whose key in use can change between calls. */
const changeableKey = (first: string) => {
  let current: { key: SecretValue; baseUrl?: string } | Error = { key: SecretValue.fromString(first) };
  const refused: string[] = [];
  const resolver: ProviderApiKeyResolver = {
    resolve: async () => {
      if (current instanceof Error) throw current;
      return current.key;
    },
    baseUrlOf: (key) => !(current instanceof Error) && current.key === key ? current.baseUrl : undefined,
    noteRefused: async (key) => { refused.push(key.revealToTrustedConsumer()); },
  };
  return {
    resolver, refused,
    use: (key: string, baseUrl?: string) => { current = { key: SecretValue.fromString(key), baseUrl }; },
    fail: (error: Error) => { current = error; },
  };
};

const FAMILIES: Record<string, (resolver: ProviderApiKeyResolver) => AnthropicLLM | GeminiLLM | MistralLLM | OpenAICompatibleLLM | OpenAIResponsesLLM> = {
  anthropic: (resolver) => new AnthropicLLM(new LLMModel({ name: 'claude-opus-5', value: 'claude-opus-5', provider: LLMProvider.ANTHROPIC } as never), new LLMConfig({ maxTokens: 10 }), resolver),
  gemini: (resolver) => new GeminiLLM(model(LLMProvider.GEMINI), new LLMConfig(), resolver, async () => ({ kind: 'aiStudio' })),
  mistral: (resolver) => new MistralLLM(model(LLMProvider.MISTRAL), new LLMConfig(), resolver),
  compatible: (resolver) => new OpenAICompatibleLLM(model(LLMProvider.OPENAI), 'https://api.test/v1', new LLMConfig(), resolver, LLMProvider.OPENAI),
  responses: (resolver) => new OpenAIResponsesLLM(model(LLMProvider.OPENAI), 'https://api.test/v1', new LLMConfig(), resolver, LLMProvider.OPENAI),
};

const sentKeys: string[] = [];
const sentUrls: string[] = [];
const answerWith = (status: number, body: string) => vi.stubGlobal('fetch', vi.fn(async (input: Request | string | URL, init?: RequestInit) => {
  const request = input instanceof Request ? input : null;
  const headers = new Headers(init?.headers ?? request?.headers);
  sentKeys.push(headers.get('x-api-key') ?? headers.get('x-goog-api-key') ?? headers.get('authorization')?.slice('Bearer '.length) ?? '');
  sentUrls.push(request ? request.url : String(input));
  return new Response(body, { status, headers: { 'content-type': 'application/json' } });
}));

afterEach(() => {
  vi.unstubAllGlobals();
  sentKeys.length = 0;
  sentUrls.length = 0;
});

describe('native provider clients', () => {
  it.each(Object.keys(FAMILIES))('%s: the next call uses the key in use then, and a failed lookup is not kept', async (family) => {
    const vault = changeableKey('synthetic-first');
    const llm = FAMILIES[family]!(vault.resolver);
    answerWith(404, '{}');

    vault.fail(new Error('no key in use'));
    await expect(llm.sendMessages(messages)).rejects.toThrow('no key in use');
    expect(sentKeys).toEqual([]);

    vault.use('synthetic-second');
    await expect(llm.sendMessages(messages)).rejects.toThrow();
    vault.use('synthetic-third');
    await expect(llm.sendMessages(messages)).rejects.toThrow();
    expect(new Set(sentKeys)).toEqual(new Set(['synthetic-second', 'synthetic-third']));
    expect(vault.refused).toEqual([]);
  });

  it.each(Object.keys(FAMILIES))('%s: a refused key is reported before the call fails, sent or streamed', async (family) => {
    const vault = changeableKey('synthetic-refused');
    const llm = FAMILIES[family]!(vault.resolver);
    answerWith(...(family === 'gemini' ? [400, '{"error":{"code":400,"message":"API_KEY_INVALID"}}'] as const : [401, '{"error":{"message":"no"}}'] as const));

    await expect(llm.sendMessages(messages)).rejects.toThrow();
    expect(vault.refused).toEqual(['synthetic-refused']);

    await expect((async () => { for await (const _ of llm.streamMessages(messages)) { /* exhaust */ } })()).rejects.toThrow();
    await expect(llm.sendMessages(messages, {}, { retryMode: 'single_attempt' })).rejects.toThrow();
    expect(vault.refused).toHaveLength(3);
  });

  it('keeps one client while key and address stay the same', async () => {
    const llm = FAMILIES.compatible!(changeableKey('synthetic-same').resolver);
    const { providerClient } = llm as unknown as { providerClient: { get(): Promise<unknown> } };
    expect(await providerClient.get()).toBe(await providerClient.get());
  });

  it('a Qwen key is called at its own address, and both change together', async () => {
    const vault = changeableKey('unused');
    const llm = new QwenLLM(model(LLMProvider.QWEN), new LLMConfig(), vault.resolver);
    answerWith(404, '{}');
    vault.use('synthetic-regional', 'https://regional.test/v1');
    await expect(llm.sendMessages(messages)).rejects.toThrow();
    vault.use('synthetic-default');
    await expect(llm.sendMessages(messages)).rejects.toThrow();
    expect(sentKeys).toEqual(['synthetic-regional', 'synthetic-default']);
    expect(sentUrls).toEqual([
      'https://regional.test/v1/chat/completions',
      'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
    ]);
  });
});
