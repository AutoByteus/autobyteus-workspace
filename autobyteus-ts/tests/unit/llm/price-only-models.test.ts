import { describe, expect, it } from 'vitest';
import { LLMFactory } from '../../../src/llm/llm-factory.js';
import { PRICE_ONLY_MODELS } from '../../../src/llm/price-only-models.js';
import { LLMProvider } from '../../../src/llm/providers.js';
import { supportedModelDefinitions } from '../../../src/llm/supported-model-definitions.js';

const priceOf = (modelProvider: LLMProvider, modelIdentifier: string) =>
  LLMFactory.getModelPricingInfo({ modelProvider, modelIdentifier });

describe('models that only a runtime offers', () => {
  it('are priced and cannot be chosen', async () => {
    const offered = new Set(supportedModelDefinitions.flatMap(({ name, value, canonicalName }) => [name, value, canonicalName]));
    for (const { name } of PRICE_ONLY_MODELS) {
      expect(offered.has(name), name).toBe(false);
      await expect(LLMFactory.requireCurrentModelIdentifier(name), name).rejects.toThrow();
    }
  });

  it('each name one official page and the day it was read, once', () => {
    expect(new Set(PRICE_ONLY_MODELS.map(({ provider, name }) => `${provider}/${name}`)).size).toBe(PRICE_ONLY_MODELS.length);
    for (const { sourcePage, readOn } of PRICE_ONLY_MODELS) {
      expect(sourcePage).toMatch(/^https:\/\//);
      expect(readOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it.each([
    ['claude-fable-5-2', 8, 40, 0.2, 10, 16],
    ['claude-opus-5-6', 4, 20, 0.2, 5, 8],
    ['claude-sonnet-5-6', 2, 10, 0.1, 2.5, 4],
    ['claude-haiku-4-5', 1, 5, 0.1, 1.25, 2],
  ])('prices %s with both kinds of cache writes', async (name, input, output, read, write5m, write1h) => {
    await expect(priceOf(LLMProvider.ANTHROPIC, name)).resolves.toMatchObject({
      pricing_status: 'trusted', currency: 'USD', price_config_id: `autobyteus_model_catalog:ANTHROPIC:${name}`,
      input_price_per_million: input, output_price_per_million: output, cached_input_read_price_per_million: read,
      cached_input_write_5m_price_per_million: write5m, cached_input_write_1h_price_per_million: write1h,
    });
  });

  it.each([
    [LLMProvider.OPENAI, 'gpt-6.2-astra', [[272_000, 8, 40, 0.4, 10], [null, 16, 60, 0.8, 20]]],
    [LLMProvider.OPENAI, 'gpt-6.1-sol', [[272_000, 2, 10, 0.1, 2.5], [null, 4, 15, 0.2, 5]]],
    [LLMProvider.GEMINI, 'gemini-3.1-pro', [[200_000, 2, 12, 0.2, null], [null, 4, 18, 0.4, null]]],
    [LLMProvider.GROK, 'grok-4.6', [[199_999, 2, 6, 0.5, null], [null, 4, 12, 1, null]]],
  ] as const)('prices %s %s by prompt size', async (provider, name, steps) => {
    const price = await priceOf(provider, name);
    expect(price.input_price_tiers.map((tier) => [tier.max_input_tokens, tier.input_price_per_million, tier.output_price_per_million,
      tier.cached_input_read_price_per_million, tier.cached_input_write_price_per_million])).toEqual(steps);
  });

  it('says that a known model has no public price, and that an unknown one is not known', async () => {
    await expect(priceOf(LLMProvider.GEMINI, 'gemini-3.7-flash')).resolves.toMatchObject({
      pricing_status: 'missing', missing_reason: 'no_public_price', canonical_name: 'gemini-3.7-flash', input_price_per_million: null,
    });
    await expect(priceOf(LLMProvider.GEMINI, 'gemini-made-up')).resolves.toMatchObject({ missing_reason: 'model_not_found' });
    // The same name at another provider is another model.
    await expect(priceOf(LLMProvider.OPENAI_COMPATIBLE, 'claude-fable-5-2')).resolves.toMatchObject({ missing_reason: 'model_not_found' });
  });
});
