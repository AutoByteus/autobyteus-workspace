/**
 * Recognition of a provider's refusal of kept reasoning that no longer matches the history before it
 * (anthropic-thinking-prefix-binding, REQ-003, AC-003, R-001). The texts below are the wording Anthropic returned for the
 * founder's run and the overwrite probe (`evidence/probe-run3-overwrite-red.json` of the ticket); a provider that changes
 * its wording fails here first.
 * Run: `pnpm -C autobyteus-ts exec vitest run tests/unit/llm/errors/prefix-bound-reasoning-refusal.test.ts`
 */
import { describe, expect, it } from 'vitest';
import { isPrefixBoundReasoningRefusal } from '../../../../src/llm/errors/prefix-bound-reasoning-refusal.js';

const OBSERVED = 'messages.4.content.0: Invalid `signature` in `thinking` block. The block is bound to a different conversation. '
  + 'Remove the block, or set `thinking.block_binding.prefix_mismatch_behavior` to "drop_block". '
  + 'Content before this block differs from when it was created.';
const TOOLS_VARIANT = 'messages.2.content.0: Invalid `signature` in `thinking` block. The block is bound to a different conversation. '
  + 'The `tools` list differs from when it was created.';
const REDACTED_VARIANT = 'messages.6.content.0: Invalid `signature` in `redacted_thinking` block. The block is bound to a different conversation.';
const body = (message: string) => JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message } });

describe('isPrefixBoundReasoningRefusal', () => {
  it.each([
    ['the observed text', OBSERVED],
    ['the tools variant', TOOLS_VARIANT],
    ['a redacted_thinking block', REDACTED_VARIANT],
    ['the streaming error the SDK wrapper raises', `Error in Anthropic streaming: Error: 400 ${body(OBSERVED)}`],
    ['a different case and no backticks', 'messages.1.content.0: invalid signature in thinking block.'],
    ['only the binding sentence', 'The block is bound to a different conversation.'],
  ])('matches %s', (_label, message) => {
    expect(isPrefixBoundReasoningRefusal(new Error(message))).toBe(true);
  });

  it('matches a provider error whose own message is generic and whose body carries the text', () => {
    const error = Object.assign(new Error('400 invalid_request_error'), {
      status: 400,
      error: { type: 'invalid_request_error', message: OBSERVED },
    });

    expect(isPrefixBoundReasoningRefusal(error)).toBe(true);
  });

  it('matches a text in the response data of an HTTP client error', () => {
    const error = Object.assign(new Error('Request failed with status code 400'), {
      response: { status: 400, data: { error: { message: OBSERVED } } },
    });

    expect(isPrefixBoundReasoningRefusal(error)).toBe(true);
  });

  it('matches an error that wraps the provider error as its cause', () => {
    expect(isPrefixBoundReasoningRefusal(new Error('The stream failed', { cause: new Error(OBSERVED) }))).toBe(true);
  });

  it.each([
    ['a too-long prompt', 'prompt is too long: 1002286 tokens > 1000000 maximum'],
    ['an invalid image', 'messages.3.content.1.image.source.base64: image cannot be empty'],
    ['a max_tokens error', 'max_tokens: 100000 > 64000, which is the maximum allowed number of output tokens'],
    ['a thinking budget error', 'thinking.budget_tokens: Input should be greater than or equal to 1024'],
    ['a bare signature word', 'Invalid signature'],
    ['a rate limit', 'rate_limit_error: This request would exceed your organization\'s rate limit'],
    ['an overload', 'Overloaded'],
    ['an empty message', ''],
  ])('does not match %s', (_label, message) => {
    expect(isPrefixBoundReasoningRefusal(new Error(message))).toBe(false);
  });

  it.each([[null], [undefined], ['a plain string'], [42], [{}]])('does not match %j', (value) => {
    expect(isPrefixBoundReasoningRefusal(value)).toBe(false);
  });

  it('matches a plain string error that carries the text', () => {
    expect(isPrefixBoundReasoningRefusal(OBSERVED)).toBe(true);
  });
});
