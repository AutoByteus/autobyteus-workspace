import { describe, expect, it } from 'vitest';
import { DEFAULT_QWEN_BASE_URL, resolveQwenBaseUrl } from '../../../src/llm/qwen-provider-config.js';

describe('Qwen provider configuration', () => {
  it('uses the default address for a key without its own', () => {
    expect(resolveQwenBaseUrl(undefined)).toBe(DEFAULT_QWEN_BASE_URL);
    expect(resolveQwenBaseUrl('   ')).toBe(DEFAULT_QWEN_BASE_URL);
  });

  it('normalizes a key\'s address and rejects one that is not HTTP(S)', () => {
    expect(resolveQwenBaseUrl(' https://regional.example.com/compatible-mode/v1/ '))
      .toBe('https://regional.example.com/compatible-mode/v1');
    expect(() => resolveQwenBaseUrl('ftp://regional.example.com/v1'))
      .toThrow('baseUrl must use http:// or https://');
  });
});
