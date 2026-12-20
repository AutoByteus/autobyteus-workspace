import { normalizeOpenAICompatibleEndpointBaseUrl } from './openai-compatible-endpoint-discovery.js';

export const DEFAULT_QWEN_BASE_URL =
  'https://dashscope-intl.aliyuncs.com/compatible-mode/v1';

/** The address of a Qwen key: its own, or the default when the key has none. */
export const resolveQwenBaseUrl = (keyBaseUrl: string | undefined): string =>
  normalizeOpenAICompatibleEndpointBaseUrl(keyBaseUrl?.trim() || DEFAULT_QWEN_BASE_URL);
