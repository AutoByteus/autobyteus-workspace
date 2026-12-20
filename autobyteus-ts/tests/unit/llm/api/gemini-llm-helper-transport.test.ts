import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GeminiLLM } from '../../../../src/llm/api/gemini-llm.js';
import { LLMModel } from '../../../../src/llm/models.js';
import { LLMProvider } from '../../../../src/llm/providers.js';
import { LLMConfig } from '../../../../src/llm/utils/llm-config.js';
import { Message, MessageRole } from '../../../../src/llm/utils/messages.js';
import { geminiRuntimeResolver, providerApiKeyResolver } from '../../provider-api-key-resolver-test-helpers.js';

/**
 * GeminiLLM owns its relay address (as every other LLM client does) and hands the Gemini client helper a plain base URL.
 * Over the real SDK the request URL cannot tell `providerAddressThrough` from the raw base (the SDK also drops a trailing
 * slash), so this test reads what GeminiLLM passes to the helper. The helper is doubled; the real one is covered by
 * `tests/unit/utils/gemini-helper.test.ts`.
 */
const createMock = vi.fn();

vi.mock('../../../../src/utils/gemini-helper.js', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../../../src/utils/gemini-helper.js')>(),
  createGeminiClient: (...args: unknown[]) => createMock(...args),
}));

const RELAY = 'http://127.0.0.1:45999/relay/fixture';
const GOOGLE = 'https://generativelanguage.googleapis.com';
const messages = [new Message(MessageRole.USER, { content: 'Synthetic fixture only.' })];

const llmWith = (endpoint?: { baseUrl: string }) => new GeminiLLM(
  new LLMModel({ name: 'fixture', value: 'fixture', canonicalName: 'fixture', provider: LLMProvider.GEMINI }),
  new LLMConfig({ maxTokens: 50 }),
  providerApiKeyResolver(),
  geminiRuntimeResolver(),
  endpoint,
);

const transportOfOneCall = async (llm: GeminiLLM, retryMode?: 'single_attempt') => {
  await expect(llm.sendMessages(messages, {}, retryMode ? { retryMode } : undefined)).rejects.toThrow('synthetic stop');
  expect(createMock).toHaveBeenCalledOnce();
  return createMock.mock.calls[0]![2] as { singleAttempt?: boolean; baseUrl?: string };
};

describe('what GeminiLLM hands the Gemini client helper', () => {
  beforeEach(() => {
    createMock.mockReset();
    createMock.mockReturnValue({
      client: { models: { generateContent: async () => { throw new Error('synthetic stop'); } } },
      runtimeInfo: { runtime: 'api_key', project: null, location: null },
    });
  });

  it('computes the address from its endpoint: the AI Studio origin replaced, trailing slashes dropped', async () => {
    expect(await transportOfOneCall(llmWith({ baseUrl: `${RELAY}/` }))).toStrictEqual({ singleAttempt: false, baseUrl: RELAY });
  });

  it('passes the single-attempt flag with the same address', async () => {
    expect(await transportOfOneCall(llmWith({ baseUrl: RELAY }), 'single_attempt')).toStrictEqual({ singleAttempt: true, baseUrl: RELAY });
  });

  it('passes an empty endpoint base as given (an empty string, not absent)', async () => {
    expect(await transportOfOneCall(llmWith({ baseUrl: '' }))).toStrictEqual({ singleAttempt: false, baseUrl: '' });
  });

  it('passes no base URL without an endpoint, not Google\'s own address', async () => {
    const transport = await transportOfOneCall(llmWith());
    expect(transport.baseUrl).toBeUndefined();
    expect(transport.baseUrl).not.toBe(GOOGLE);
    expect(transport.singleAttempt).toBe(false);
  });
});
