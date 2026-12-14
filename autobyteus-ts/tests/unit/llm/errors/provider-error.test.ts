import { describe, expect, it } from 'vitest';
import { extractProviderErrorEvidence, providerErrorTexts } from '../../../../src/llm/errors/provider-error.js';
import { MissingApiKeyError } from '../../../../src/secrets/provider-api-key-error.js';

describe('provider error evidence', () => {
  it('preserves safe provider message and metadata while redacting credentials', () => {
    const evidence = extractProviderErrorEvidence({
      message: 'Quota rejected for token=secret-value',
      status: 429,
      code: 'insufficient_quota',
      request_id: 'req-123',
      response: { headers: { 'x-request-id': 'header-id' } },
    });

    expect(evidence).toEqual({
      message: 'Quota rejected for token=<redacted>',
      providerStatus: 429,
      providerCode: 'insufficient_quota',
      providerRequestId: 'req-123',
    });
  });

  it('uses an explicit missing-key setup error without exposing a secret', () => {
    const error = new MissingApiKeyError('GEMINI');
    expect(error.kind).toBe('missing_api_key');
    expect(error.message).toBe('API key not provided for GEMINI. Configure the GEMINI API key before sending a request.');
    expect(error.message).not.toContain('secret');
  });
});

describe('provider error texts', () => {
  it('lists every message an error carries: its own, its details, the provider\'s nested error and its cause', () => {
    const error = Object.assign(new Error('400 invalid_request_error'), {
      error: { message: 'nested provider message', details: 'a detail line' },
      response: { data: { error: { message: 'response body message' } } },
      cause: new Error('the cause'),
    });

    expect(providerErrorTexts(error)).toEqual([
      '400 invalid_request_error',
      'a detail line',
      'nested provider message',
      'response body message',
      'the cause',
    ]);
  });

  it('drops empty and non-text messages', () => {
    expect(providerErrorTexts({ message: 'only this', error: { message: '' }, cause: { message: 42 } })).toEqual(['only this']);
  });

  it('redacts credentials in the message like the evidence does', () => {
    expect(providerErrorTexts({ message: 'rejected token=secret-value' })).toEqual(['rejected token=<redacted>']);
  });

  it('carries the evidence fallback when the error has no message at all', () => {
    expect(providerErrorTexts({})).toEqual(['Provider request failed without an error message.']);
  });
});
