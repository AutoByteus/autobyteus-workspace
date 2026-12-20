import { describe, expect, it } from 'vitest';
import { isRefusedApiKey, isRefusedApiKeyError } from '../../../../src/llm/errors/refused-api-key.js';

/** What each provider answered to a made-up key on its real model-call address, 2026-12-20 (F-41). */
const RECORDED: ReadonlyArray<readonly [string, number, string]> = [
  ['Gemini AI Studio', 400, '{"error":{"code":400,"message":"API key not valid.","details":[{"reason":"API_KEY_INVALID"}]}}'],
  ['xAI', 400, '{"code":"invalid-argument","error":"Incorrect API key provided: xx***xx."}'],
  ...['Vertex Express', 'Anthropic', 'OpenAI', 'DeepSeek', 'Mistral', 'Kimi', 'GLM', 'Qwen', 'MiniMax']
    .map((provider) => [provider, 401, '{"error":{"message":"unauthorized"}}'] as const),
];

describe('isRefusedApiKey', () => {
  it.each(RECORDED)('%s: status %i is a refusal of the key', (_provider, status, text) => {
    expect(isRefusedApiKey(status, text)).toBe(true);
  });

  it.each([
    [400, 'prompt is too long'],
    [403, 'You have no access to this model'],
    [429, 'Incorrect API key provided'],
    [500, 'API_KEY_INVALID'],
  ])('status %i with "%s" is not', (status, text) => {
    expect(isRefusedApiKey(status, text)).toBe(false);
  });
});

describe('isRefusedApiKeyError', () => {
  it('reads the error an adapter wraps, and the Mistral SDK\'s status name', () => {
    const refused = Object.assign(new Error('401 unauthorized'), { status: 401 });
    expect(isRefusedApiKeyError(new Error('Error in Anthropic API', { cause: refused }))).toBe(true);
    expect(isRefusedApiKeyError(Object.assign(new Error('x'), { statusCode: 401 }))).toBe(true);
  });

  it('does not mistake a missing key or a network failure for a refusal', () => {
    expect(isRefusedApiKeyError(new Error('API key not provided for OPENAI'))).toBe(false);
    expect(isRefusedApiKeyError(new TypeError('fetch failed'))).toBe(false);
    expect(isRefusedApiKeyError('401')).toBe(false);
  });
});
