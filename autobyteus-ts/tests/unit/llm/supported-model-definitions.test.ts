import { beforeAll, describe, expect, it } from 'vitest';
import { LLMFactory, CurrentModelSelectionRequiredError } from '../../../src/llm/llm-factory.js';
import { LLMModel } from '../../../src/llm/models.js';
import { LLMProvider } from '../../../src/llm/providers.js';
import { supportedModelDefinitions } from '../../../src/llm/supported-model-definitions.js';
import { anthropicSupportedModelDefinitions } from '../../../src/llm/anthropic-supported-model-definitions.js';
import { pricing } from '../../../src/llm/supported-model-pricing.js';

describe('current supported model definitions', () => {
  beforeAll(() => {
    LLMFactory.resetForTests();
    (LLMFactory as unknown as { initialized: boolean }).initialized = true;
    for (const definition of supportedModelDefinitions) {
      LLMFactory.registerModel(new LLMModel(definition));
    }
  });

  it('declares image send limits for every Claude model and no other provider', () => {
    for (const row of supportedModelDefinitions) {
      expect(new LLMModel(row).imageSendLimits).toEqual(row.provider === LLMProvider.ANTHROPIC
        ? { maxLongEdgePx: 2576, maxBase64Bytes: 5 * 1024 * 1024 }
        : null);
    }
  });

  it('keeps one ordered aggregate and one contiguous Anthropic provider sublist', () => {
    expect(supportedModelDefinitions.map(({ name }) => name)).toEqual([
      'gpt-6.1-terra', 'gpt-6-astra', 'gpt-6-sol', 'gpt-6-luna',
      'gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.6-luna', 'gpt-5.5', 'gpt-5.4', 'gpt-5.4-mini',
      'mistral-large-3', 'devstral-2', 'grok-4.7',
      'claude-fable-5-1', 'claude-fable-5', 'claude-opus-5', 'claude-opus-5-5',
      'claude-sonnet-5-5', 'claude-sonnet-5', 'claude-haiku-5-5',
      'deepseek-v4-flash', 'deepseek-v4-pro', 'gemini-3.1-pro-preview', 'gemini-3.8-flash',
      'kimi-k3', 'qwen3.7-max', 'qwen3.8-max', 'DeepSeek V4 Pro (Qwen)',
      'DeepSeek V4 Flash 0731 (Qwen)', 'GLM-5.2 (Qwen)', 'qwen3-max', 'glm-5.3', 'minimax-m3',
    ]);
    expect(new Set(supportedModelDefinitions.map(({ name }) => name)).size).toBe(supportedModelDefinitions.length);
    expect(supportedModelDefinitions.slice(13, 20)).toEqual(anthropicSupportedModelDefinitions);
    expect(supportedModelDefinitions.filter(({ provider }) => provider === LLMProvider.ANTHROPIC))
      .toEqual(anthropicSupportedModelDefinitions);
    expect(pricing(1, 2).toDict()).toMatchObject({
      input_token_pricing: 1, output_token_pricing: 2, currency: 'USD',
      pricing_source: 'autobyteus_model_catalog', pricing_effective_date: '2026-06-25',
    });
  });

  it('registers exact GPT-6 Sol/Luna and Opus 5.5 identities, schemas and Standard prices', () => {
    for (const [id, input, output, cacheRead, cacheWrite] of [
      ['gpt-6-sol', 2, 10, 0.2, 2.5],
      ['gpt-6-luna', 0.1, 0.5, 0.01, 0.125],
    ] as const) {
      const rows = supportedModelDefinitions.filter((item) => item.value === id);
      expect(rows).toHaveLength(1);
      expect(rows[0]!.staticMetadata).toMatchObject({ maxContextTokens: 1_050_000, maxOutputTokens: 128_000 });
      expect(rows[0]!.configSchema?.toJsonSchema()).toMatchObject({ properties: {
        reasoning_effort: { default: 'medium', enum: ['none', 'low', 'medium', 'high', 'xhigh', 'max'] },
      } });
      expect(rows[0]!.defaultConfig.pricingConfig).toMatchObject({
        inputTokenPricing: input, outputTokenPricing: output,
        cachedInputReadTokenPricing: cacheRead, cachedInputWriteTokenPricing: cacheWrite,
      });
      expect(rows[0]!.defaultConfig.pricingConfig?.inputTokenPricingTiers[1]).toMatchObject({
        maxInputTokens: null, inputTokenPricing: input * 2, outputTokenPricing: output * 1.5,
      });
    }
    const opus = supportedModelDefinitions.filter((item) => item.value === 'claude-opus-5-5');
    expect(opus).toHaveLength(1);
    expect(opus[0]!.staticMetadata).toMatchObject({ maxContextTokens: 1_000_000, maxInputTokens: 1_000_000, maxOutputTokens: 128_000 });
    expect(opus[0]!.defaultConfig.pricingConfig).toMatchObject({
      inputTokenPricing: 4, outputTokenPricing: 20, cachedInputReadTokenPricing: 0.2,
      cachedInputWrite5mTokenPricing: 5, cachedInputWrite1hTokenPricing: 8,
    });
    expect(supportedModelDefinitions.filter((item) => item.value === 'gpt-6-astra')).toHaveLength(1);
    expect(supportedModelDefinitions.filter((item) => item.value === 'claude-opus-5')).toHaveLength(1);
  });

  it('prices Claude Sonnet 5 at the official Standard rates', () => {
    const sonnet = supportedModelDefinitions.filter((item) => item.value === 'claude-sonnet-5');
    expect(sonnet).toHaveLength(1);
    expect(sonnet[0]!.defaultConfig.pricingConfig).toMatchObject({
      inputTokenPricing: 2, outputTokenPricing: 10, cachedInputReadTokenPricing: 0.2,
      cachedInputWrite5mTokenPricing: 2.5, cachedInputWrite1hTokenPricing: 4,
    });
  });

  it('registers Claude Sonnet 5.5 and Haiku 5.5 with limits, thinking schemas and Standard prices', () => {
    for (const id of ['claude-sonnet-5-5', 'claude-haiku-5-5']) {
      const rows = supportedModelDefinitions.filter((item) => item.value === id);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ name: id, canonicalName: id, provider: LLMProvider.ANTHROPIC });
      expect(rows[0]!.staticMetadata).toMatchObject({
        maxContextTokens: 1_000_000, maxInputTokens: 1_000_000, maxOutputTokens: 128_000,
        multimodalCapabilities: { image: 'supported' },
      });
      const schema = rows[0]!.configSchema?.toJsonSchema() as { properties: Record<string, unknown> };
      expect(Object.keys(schema.properties).sort()).toEqual(['reasoning_effort', 'thinking_enabled']);
    }
    const [sonnet] = supportedModelDefinitions.filter((item) => item.value === 'claude-sonnet-5-5');
    expect(sonnet!.configSchema?.toJsonSchema()).toMatchObject({ properties: {
      thinking_enabled: { default: true },
    } });
    expect(sonnet!.defaultConfig.pricingConfig).toMatchObject({
      inputTokenPricing: 2, outputTokenPricing: 10, cachedInputReadTokenPricing: 0.1,
      cachedInputWrite5mTokenPricing: 2.5, cachedInputWrite1hTokenPricing: 4,
      pricingEffectiveDate: '2026-09-28', inputTokenPricingTiers: [],
    });

    const [haiku] = supportedModelDefinitions.filter((item) => item.value === 'claude-haiku-5-5');
    expect(haiku!.configSchema?.toJsonSchema()).toMatchObject({ properties: {
      thinking_enabled: { default: true },
    } });
    expect(haiku!.defaultConfig.pricingConfig).toMatchObject({
      inputTokenPricing: 0.1, outputTokenPricing: 0.5, cachedInputReadTokenPricing: 0.01,
      cachedInputWrite5mTokenPricing: 0.125, cachedInputWrite1hTokenPricing: 0.2,
      pricingEffectiveDate: '2026-10-07',
      inputTokenPricingTiers: [
        { tierId: 'prompt_le_100k', maxInputTokens: 100_000, inputTokenPricing: 0.1, outputTokenPricing: 0.5,
          cachedInputReadTokenPricing: 0.01, cachedInputWrite5mTokenPricing: 0.125, cachedInputWrite1hTokenPricing: 0.2 },
        { tierId: 'prompt_gt_100k', maxInputTokens: null, inputTokenPricing: 0.5, outputTokenPricing: 2.5,
          cachedInputReadTokenPricing: 0.05, cachedInputWrite5mTokenPricing: 0.625, cachedInputWrite1hTokenPricing: 1 },
      ],
    });
  });

  it('gives every Claude row Anthropic effort with all five levels and the API default', () => {
    const expectedDefaults: Record<string, string> = {
      'claude-fable-5-1': 'high', 'claude-fable-5': 'high', 'claude-opus-5': 'high', 'claude-opus-5-5': 'medium',
      'claude-sonnet-5-5': 'high', 'claude-sonnet-5': 'high', 'claude-haiku-5-5': 'medium',
    };
    expect(anthropicSupportedModelDefinitions.map(({ value }) => value).sort()).toEqual(Object.keys(expectedDefaults).sort());
    for (const { value, configSchema } of anthropicSupportedModelDefinitions) {
      expect(configSchema?.toJsonSchema(), value).toMatchObject({ properties: {
        reasoning_effort: { enum: ['low', 'medium', 'high', 'xhigh', 'max'], default: expectedDefaults[value] },
      } });
    }
  });

  it('offers a thinking switch, defaulting to On, only on rows whose thinking can be turned off (AC-002, AC-003)', () => {
    const switchRows = ['claude-opus-5', 'claude-sonnet-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'];
    for (const { value, configSchema } of anthropicSupportedModelDefinitions) {
      const properties = (configSchema?.toJsonSchema() as { properties: Record<string, { default?: unknown }> }).properties;
      if (switchRows.includes(value)) {
        expect(properties.thinking_enabled?.default, value).toBe(true);
      } else {
        expect(properties, value).not.toHaveProperty('thinking_enabled');
      }
    }
  });

  it('exposes no thinking display setting on any Claude row (AC-010)', () => {
    for (const { value, configSchema } of anthropicSupportedModelDefinitions) {
      const properties = (configSchema?.toJsonSchema() as { properties: Record<string, unknown> }).properties;
      expect(properties, value).not.toHaveProperty('thinking_display');
      expect(Object.keys(properties).every((key) => ['thinking_enabled', 'reasoning_effort'].includes(key)), value).toBe(true);
    }
  });

  it('removes Claude rows below generation 5 without aliasing them', async () => {
    for (const removed of ['claude-opus-4.8', 'claude-opus-4.7', 'claude-sonnet-4.6']) {
      expect(supportedModelDefinitions.some(({ name }) => name === removed)).toBe(false);
      await expect(LLMFactory.requireCurrentModelIdentifier(removed))
        .rejects.toBeInstanceOf(CurrentModelSelectionRequiredError);
    }
  });

  it('contains current named rows and removes the replaced curated identifiers', () => {
    const names = new Set(supportedModelDefinitions.map((definition) => definition.name));
    expect([...names]).toEqual(expect.arrayContaining([
      'grok-4.7', 'gemini-3.8-flash', 'kimi-k3', 'glm-5.3', 'minimax-m3',
    ]));
    expect([...names].some((name) => name === 'grok-4.5' || name === 'grok-4.6' || name === 'gemini-3.5-flash'
      || name === 'gemini-3.7-flash' || name === 'gemini-3-flash-preview'
      || name.startsWith('kimi-k2') || name === 'glm-5.2')).toBe(false);
  });

  it('uses current provider values and request schemas', () => {
    expect(supportedModelDefinitions.find((definition) => definition.name === 'minimax-m3')).toMatchObject({
      value: 'MiniMax-M3',
      provider: LLMProvider.MINIMAX,
    });
    expect(supportedModelDefinitions.find((definition) => definition.name === 'grok-4.7')?.configSchema?.toJsonSchema())
      .toMatchObject({ properties: { reasoning_effort: { enum: ['low', 'medium', 'high', 'xhigh'], default: 'high' } } });
    expect(supportedModelDefinitions.find((definition) => definition.name === 'gemini-3.8-flash')?.configSchema?.toJsonSchema())
      .toMatchObject({ properties: {
        thinking_level: { enum: ['low', 'medium', 'high'], default: 'medium' },
        include_thoughts: { default: false },
      } });
    expect(supportedModelDefinitions.find((definition) => definition.name === 'glm-5.3')?.configSchema?.toJsonSchema())
      .toMatchObject({ properties: { thinking_type: { enum: ['enabled'] }, reasoning_effort: { enum: ['low', 'high', 'max'] } } });
  });

  it('exposes the latest DeepSeek schedule and explicitly unprices unverified GLM deployment pricing', async () => {
    await expect(LLMFactory.getModelPricingInfo({ modelIdentifier: 'deepseek-v4-flash', modelProvider: LLMProvider.DEEPSEEK }))
      .resolves.toMatchObject({
        pricing_status: 'trusted',
        input_price_per_million: 0.22,
        output_price_per_million: 0.66,
        pricing_schedule_history: expect.arrayContaining([
          expect.objectContaining({ kind: 'fixed', scheduleId: 'deepseek-v4-before-2026-08-17', effectiveFrom: null }),
          expect.objectContaining({ kind: 'time_window', scheduleId: 'deepseek-v4-2026-08-17', effectiveFrom: '2026-08-16T16:00:00Z' }),
          expect.objectContaining({ kind: 'time_window', scheduleId: 'deepseek-v4-2026-08-23', effectiveFrom: '2026-08-22T16:00:00Z' }),
        ]),
      });
    await expect(LLMFactory.getModelPricingInfo({ modelIdentifier: 'glm-5.3', modelProvider: LLMProvider.GLM }))
      .resolves.toMatchObject({ pricing_status: 'missing', missing_reason: 'pricing_config_absent' });
  });

  it('exposes exact DeepSeek Pro prior flat rates in history', async () => {
    const pricing = await LLMFactory.getModelPricingInfo({ modelIdentifier: 'deepseek-v4-pro', modelProvider: LLMProvider.DEEPSEEK });
    const prior = pricing.pricing_schedule_history?.find((schedule) => schedule.kind === 'fixed');
    expect(prior?.kind === 'fixed' && [prior.period.cachedInputReadTokenPricing, prior.period.inputTokenPricing, prior.period.outputTokenPricing])
      .toEqual([0.003625, 0.435, 0.87]);
  });

  it('requires exact current AutoByteus identifiers without aliasing removed rows', async () => {
    await expect(LLMFactory.requireCurrentModelIdentifier('grok-4.7')).resolves.toBeUndefined();
    await expect(LLMFactory.requireCurrentModelIdentifier('grok-4.6'))
      .rejects.toBeInstanceOf(CurrentModelSelectionRequiredError);
    await expect(LLMFactory.requireCurrentModelIdentifier('grok-4.5'))
      .rejects.toBeInstanceOf(CurrentModelSelectionRequiredError);
    await expect(LLMFactory.requireCurrentModelIdentifier('gemini-3.8-flash')).resolves.toBeUndefined();
    await expect(LLMFactory.requireCurrentModelIdentifier('gemini-3.7-flash'))
      .rejects.toBeInstanceOf(CurrentModelSelectionRequiredError);
  });

  it('defines exact Gemini 3.8 identity, metadata, and fixed pricing history', async () => {
    const definitions = supportedModelDefinitions.filter((candidate) => candidate.name === 'gemini-3.8-flash');
    expect(definitions).toHaveLength(1);
    const [definition] = definitions;
    expect(definition).toMatchObject({
      name: 'gemini-3.8-flash',
      value: 'gemini-3.8-flash',
      canonicalName: 'gemini-3.8-flash',
      provider: LLMProvider.GEMINI,
      staticMetadata: {
        maxContextTokens: 1_048_576,
        maxInputTokens: 1_048_576,
        maxOutputTokens: 65_536,
        provenance: {
          sourceUrl: 'https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash',
          verifiedAt: '2026-09-02',
        },
      },
    });
    expect(definition?.defaultConfig.pricingConfig).toMatchObject({
      pricingSource: 'autobyteus_model_catalog',
      pricingEffectiveDate: '2026-09-02',
    });

    await expect(LLMFactory.getModelPricingInfo({
      modelIdentifier: 'gemini-3.8-flash',
      modelProvider: LLMProvider.GEMINI,
    })).resolves.toMatchObject({
      pricing_status: 'trusted',
      input_price_per_million: 0.75,
      output_price_per_million: 3.75,
      cached_input_read_price_per_million: 0.075,
      pricing_schedule_history: [
        {
          kind: 'fixed',
          scheduleId: 'gemini-3-8-flash-introductory-2026-09-02',
          effectiveFrom: null,
          period: expect.objectContaining({
            periodId: 'introductory',
            inputTokenPricing: 0.75,
            outputTokenPricing: 3.75,
            cachedInputReadTokenPricing: 0.075,
          }),
        },
        {
          kind: 'fixed',
          scheduleId: 'gemini-3-8-flash-standard-2027-01-01',
          effectiveFrom: '2027-01-01T00:00:00Z',
          period: expect.objectContaining({
            periodId: 'standard',
            inputTokenPricing: 1.5,
            outputTokenPricing: 7.5,
            cachedInputReadTokenPricing: 0.15,
          }),
        },
      ],
    });
  });

  it('prices Gemini 3.1 Pro Preview at the official per-prompt-size tiers', async () => {
    const definitions = supportedModelDefinitions.filter((candidate) => candidate.name === 'gemini-3.1-pro-preview');
    expect(definitions).toHaveLength(1);
    expect(definitions[0]?.defaultConfig.pricingConfig).toMatchObject({
      inputTokenPricing: 2,
      outputTokenPricing: 12,
      cachedInputReadTokenPricing: 0.2,
    });

    await expect(LLMFactory.getModelPricingInfo({
      modelIdentifier: 'gemini-3.1-pro-preview',
      modelProvider: LLMProvider.GEMINI,
    })).resolves.toMatchObject({
      pricing_status: 'trusted',
      input_price_per_million: 2,
      output_price_per_million: 12,
      cached_input_read_price_per_million: 0.2,
      input_price_tiers: [
        {
          tier_id: 'prompt_le_200k',
          max_input_tokens: 200_000,
          input_price_per_million: 2,
          output_price_per_million: 12,
          cached_input_read_price_per_million: 0.2,
        },
        {
          tier_id: 'prompt_gt_200k',
          max_input_tokens: null,
          input_price_per_million: 4,
          output_price_per_million: 18,
          cached_input_read_price_per_million: 0.4,
        },
      ],
    });
  });

  it('defines exact GPT-6.1 Terra metadata, reasoning schema, media capabilities and both pricing tiers', async () => {
    const definitions = supportedModelDefinitions.filter((candidate) => candidate.name === 'gpt-6.1-terra');
    expect(definitions).toHaveLength(1);
    const [definition] = definitions;
    expect(definition).toMatchObject({
      name: 'gpt-6.1-terra',
      value: 'gpt-6.1-terra',
      canonicalName: 'gpt-6.1-terra',
      provider: LLMProvider.OPENAI,
      staticMetadata: {
        maxContextTokens: 1_050_000,
        maxInputTokens: 922_000,
        maxOutputTokens: 128_000,
        multimodalCapabilities: { image: 'supported', audio: 'unsupported', video: 'unsupported' },
        provenance: {
          sourceUrl: 'https://developers.openai.com/api/docs/models/gpt-6.1-terra',
          verifiedAt: '2026-10-30',
        },
      },
    });
    expect(definition?.configSchema?.toJsonSchema()).toMatchObject({
      properties: {
        reasoning_effort: { default: 'medium', enum: ['none', 'low', 'medium', 'high', 'xhigh', 'max'] },
      },
    });
    expect(definition?.defaultConfig.pricingConfig).toMatchObject({
      pricingEffectiveDate: '2026-10-30',
      inputTokenPricing: 1,
      outputTokenPricing: 5,
      cachedInputReadTokenPricing: 0.05,
      cachedInputWriteTokenPricing: 1.25,
    });

    await expect(LLMFactory.getModelPricingInfo({
      modelIdentifier: 'gpt-6.1-terra',
      modelProvider: LLMProvider.OPENAI,
    })).resolves.toMatchObject({
      pricing_status: 'trusted',
      input_price_per_million: 1,
      output_price_per_million: 5,
      cached_input_read_price_per_million: 0.05,
      cached_input_write_price_per_million: 1.25,
      input_price_tiers: [
        {
          tier_id: 'standard_le_272k',
          max_input_tokens: 272_000,
          input_price_per_million: 1,
          output_price_per_million: 5,
          cached_input_read_price_per_million: 0.05,
          cached_input_write_price_per_million: 1.25,
        },
        {
          tier_id: 'long_context_gt_272k',
          max_input_tokens: null,
          input_price_per_million: 2,
          output_price_per_million: 7.5,
          cached_input_read_price_per_million: 0.1,
          cached_input_write_price_per_million: 2.5,
        },
      ],
    });
  });

  it('defines exact GPT-6 Astra metadata, direct schema, and complete Standard pricing tiers', async () => {
    const definitions = supportedModelDefinitions.filter((candidate) => candidate.name === 'gpt-6-astra');
    expect(definitions).toHaveLength(1);
    const [definition] = definitions;
    expect(definition).toMatchObject({
      name: 'gpt-6-astra',
      value: 'gpt-6-astra',
      canonicalName: 'gpt-6-astra',
      provider: LLMProvider.OPENAI,
      staticMetadata: {
        maxContextTokens: 1_050_000,
        maxInputTokens: null,
        maxOutputTokens: 128_000,
        provenance: {
          sourceUrl: 'https://developers.openai.com/api/docs/models/gpt-6-astra',
          verifiedAt: '2026-09-22',
        },
      },
    });
    expect(definition?.configSchema?.toJsonSchema()).toMatchObject({
      properties: {
        reasoning_effort: {
          default: 'medium',
          enum: ['low', 'medium', 'high', 'xhigh', 'max'],
        },
      },
    });
    expect(definition?.defaultConfig.pricingConfig).toMatchObject({
      pricingEffectiveDate: '2026-09-22',
      inputTokenPricing: 10,
      outputTokenPricing: 50,
      cachedInputReadTokenPricing: 1,
      cachedInputWriteTokenPricing: 12.5,
    });

    await expect(LLMFactory.getModelPricingInfo({
      modelIdentifier: 'gpt-6-astra',
      modelProvider: LLMProvider.OPENAI,
    })).resolves.toMatchObject({
      pricing_status: 'trusted',
      input_price_per_million: 10,
      output_price_per_million: 50,
      cached_input_read_price_per_million: 1,
      cached_input_write_price_per_million: 12.5,
      input_price_tiers: [
        {
          tier_id: 'standard_le_272k',
          max_input_tokens: 272_000,
          input_price_per_million: 10,
          output_price_per_million: 50,
          cached_input_read_price_per_million: 1,
          cached_input_write_price_per_million: 12.5,
        },
        {
          tier_id: 'long_context_gt_272k',
          max_input_tokens: null,
          input_price_per_million: 20,
          output_price_per_million: 75,
          cached_input_read_price_per_million: 2,
          cached_input_write_price_per_million: 25,
        },
      ],
    });
  });

  it.each([
    ['gpt-5.6-sol', 5, 30, 0.5, 6.25, 10, 45, 1, 12.5],
    ['gpt-5.6-terra', 2, 12, 0.2, 2.5, 4, 18, 0.4, 5],
    ['gpt-5.6-luna', 0.2, 1.2, 0.02, 0.25, 0.4, 1.8, 0.04, 0.5],
  ] as const)(
    'preserves %s pricing while reusing the generalized long-context constructor',
    async (modelIdentifier, input, output, cacheRead, cacheWrite, longInput, longOutput, longCacheRead, longCacheWrite) => {
      const definition = supportedModelDefinitions.find((candidate) => candidate.name === modelIdentifier);
      expect(definition?.defaultConfig.pricingConfig).toMatchObject({
        pricingEffectiveDate: '2026-07-30',
        inputTokenPricing: input,
        outputTokenPricing: output,
        cachedInputReadTokenPricing: cacheRead,
        cachedInputWriteTokenPricing: cacheWrite,
      });
      await expect(LLMFactory.getModelPricingInfo({
        modelIdentifier,
        modelProvider: LLMProvider.OPENAI,
      })).resolves.toMatchObject({
        input_price_per_million: input,
        output_price_per_million: output,
        cached_input_read_price_per_million: cacheRead,
        cached_input_write_price_per_million: cacheWrite,
        input_price_tiers: [
          expect.objectContaining({ tier_id: 'standard_le_272k', max_input_tokens: 272_000 }),
          expect.objectContaining({
            tier_id: 'long_context_gt_272k',
            max_input_tokens: null,
            input_price_per_million: longInput,
            output_price_per_million: longOutput,
            cached_input_read_price_per_million: longCacheRead,
            cached_input_write_price_per_million: longCacheWrite,
          }),
        ],
      });
    },
  );

  it('defines exact Claude Fable 5.1 metadata and cache-aware Standard pricing with an effort-only schema', async () => {
    const definitions = supportedModelDefinitions.filter((candidate) => candidate.name === 'claude-fable-5-1');
    expect(definitions).toHaveLength(1);
    const [definition] = definitions;
    expect(definition).toMatchObject({
      name: 'claude-fable-5-1',
      value: 'claude-fable-5-1',
      canonicalName: 'claude-fable-5-1',
      provider: LLMProvider.ANTHROPIC,
      staticMetadata: {
        maxContextTokens: 1_000_000,
        maxInputTokens: 1_000_000,
        maxOutputTokens: 128_000,
        provenance: {
          sourceUrl: 'https://platform.claude.com/docs/en/models/fable-5-1/overview',
          verifiedAt: '2026-09-22',
        },
      },
    });
    expect(definition?.configSchema?.toJsonSchema()).toEqual({
      type: 'object',
      properties: { reasoning_effort: expect.objectContaining({ enum: ['low', 'medium', 'high', 'xhigh', 'max'], default: 'high' }) },
      required: [],
    });
    expect(definition?.defaultConfig.pricingConfig).toMatchObject({
      pricingEffectiveDate: '2026-09-01',
      inputTokenPricing: 10,
      outputTokenPricing: 50,
      cachedInputReadTokenPricing: 0.25,
      cachedInputWrite5mTokenPricing: 12.5,
      cachedInputWrite1hTokenPricing: 20,
    });

    await expect(LLMFactory.getModelPricingInfo({
      modelIdentifier: 'claude-fable-5-1',
      modelProvider: LLMProvider.ANTHROPIC,
    })).resolves.toMatchObject({
      pricing_status: 'trusted',
      input_price_per_million: 10,
      output_price_per_million: 50,
      cached_input_read_price_per_million: 0.25,
      cached_input_write_5m_price_per_million: 12.5,
      cached_input_write_1h_price_per_million: 20,
    });

    await expect(LLMFactory.getModelPricingInfo({
      modelIdentifier: 'claude-fable-5',
      modelProvider: LLMProvider.ANTHROPIC,
    })).resolves.toMatchObject({ cached_input_read_price_per_million: 1 });
  });

  it.each([
    [LLMProvider.OPENAI, 'gpt-6'],
    [LLMProvider.OPENAI, 'astra'],
    [LLMProvider.ANTHROPIC, 'claude-fable-5.1'],
  ])('does not alias %s model identifier %s', async (provider, modelIdentifier) => {
    await expect(LLMFactory.getModelPricingInfo({ modelIdentifier, modelProvider: provider }))
      .resolves.toMatchObject({ pricing_status: 'missing', missing_reason: 'model_not_found' });
  });
});
