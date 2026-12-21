import { OpenAICompatibleLLM } from './openai-compatible-llm.js';
import { LLMModel } from '../models.js';
import { LLMConfig } from '../utils/llm-config.js';
import { LLMProvider } from '../providers.js';
import type { ProviderApiKeyResolver } from '../../secrets/provider-api-key-resolver.js';
import { providerAddressThrough, type LLMEndpoint } from '../llm-endpoint.js';
import { resolveQwenBaseUrl } from '../qwen-provider-config.js';

export class QwenLLM extends OpenAICompatibleLLM {
  constructor(model: LLMModel, config: LLMConfig, apiKeyResolver?: ProviderApiKeyResolver, endpoint?: LLMEndpoint) {
    super(
      model,
      (keyBaseUrl) => providerAddressThrough(resolveQwenBaseUrl(keyBaseUrl), endpoint),
      config, apiKeyResolver, LLMProvider.QWEN,
    );
  }
}
