import { describe, expect, it } from 'vitest';
import { classifyContextLengthRefusal } from '../../../../src/llm/errors/context-length-refusal.js';

const providerError = (message: string, extra: Record<string, unknown> = {}) => Object.assign(new Error(message), extra);

describe('classifyContextLengthRefusal (REQ-003)', () => {
  it.each([
    ['Anthropic', providerError('400 {"type":"error","error":{"type":"invalid_request_error","message":"prompt is too long: 1002286 tokens > 1000000 maximum"}}'),
      { promptTokens: 1_002_286, limitTokens: 1_000_000 }],
    ['Anthropic, nested error data', Object.assign(new Error('Request failed'), { status: 400,
      error: { type: 'invalid_request_error', message: 'prompt is too long: 215,000 tokens > 200,000 maximum' } }),
    { promptTokens: 215_000, limitTokens: 200_000 }],
    ['Gemini', providerError('[400 Bad Request] The input token count (1200000) exceeds the maximum number of tokens allowed (1048576).'),
      { promptTokens: 1_200_000, limitTokens: 1_048_576 }],
    ['OpenAI chat, messages', providerError("This model's maximum context length is 128000 tokens. However, your messages resulted in 130512 tokens. Please reduce the length of the messages.", { code: 'context_length_exceeded' }),
      { promptTokens: 130_512, limitTokens: 128_000 }],
    ['OpenAI chat, with completion', providerError("This model's maximum context length is 1048576 tokens. However, you requested 1049647 tokens (985647 in the messages, 64000 in the completion)."),
      { promptTokens: 985_647, limitTokens: 1_048_576 }],
    ['OpenAI Responses, wrapped without its code', providerError('Error in OPENAI Responses API streaming: Your input exceeds the context window of this model. Please adjust your input and try again.'),
      { promptTokens: null, limitTokens: null }],
    ['OpenAI code only', providerError('Bad request', { code: 'context_length_exceeded' }), { promptTokens: null, limitTokens: null }],
    ['context_window_exceeded finish reason', providerError('The request exceeded the model\'s context window.', { code: 'LLM_CONTEXT_WINDOW_EXCEEDED' }),
      { promptTokens: null, limitTokens: null }],
    ['a wrapped cause', new Error('Provider stream failed', { cause: providerError('prompt is too long: 300 tokens > 200 maximum') }),
      { promptTokens: 300, limitTokens: 200 }],
  ])('classifies %s', (_name, error, expected) => {
    expect(classifyContextLengthRefusal(error)).toEqual(expected);
  });

  it.each([
    ['a rate limit', providerError('429 Too Many Requests: rate limit reached', { status: 429 })],
    ['an image refusal', providerError('400 Could not process image', { code: 'invalid_image' })],
    ['an output limit', providerError('max_tokens is too large: 100000. This model supports at most 64000 completion tokens')],
    ['a non-error', 'socket hang up'],
  ])('does not classify %s', (_name, error) => {
    expect(classifyContextLengthRefusal(error)).toBeNull();
  });
});
