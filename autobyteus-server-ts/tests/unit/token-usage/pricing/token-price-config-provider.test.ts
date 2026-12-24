import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LLMFactory } from 'autobyteus-ts';
import { LMStudioModelProvider } from 'autobyteus-ts/llm/lmstudio-provider.js';
import { OllamaModelProvider } from 'autobyteus-ts/llm/ollama-provider.js';
import { TokenPriceConfigProvider } from '../../../../src/token-usage/pricing/token-price-config-provider.js';

const ENV_KEYS = [
  'ANTHROPIC_API_KEY',
  'KIMI_API_KEY',
  'MISTRAL_API_KEY',
  'GEMINI_API_KEY',
  'VERTEX_AI_API_KEY',
] as const;

describe('TokenPriceConfigProvider catalog policies', () => {
  const originalEnv = new Map<string, string | undefined>();

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      originalEnv.set(key, process.env[key]);
      delete process.env[key];
    }

    vi.spyOn(OllamaModelProvider, 'discoverAndRegister').mockResolvedValue(0);
    vi.spyOn(LMStudioModelProvider, 'discoverAndRegister').mockResolvedValue(0);
    LLMFactory.resetForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    LLMFactory.resetForTests();

    for (const key of ENV_KEYS) {
      const value = originalEnv.get(key);
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    originalEnv.clear();
  });

  it.each([
    ['claude-fable-5-1', 10, 50, 0.25, 12.5, 20],
    ['claude-fable-5', 10, 50, 1, 12.5, 20],
    ['claude-opus-5', 5, 25, 0.5, 6.25, 10],
    ['claude-sonnet-5', 2, 10, 0.2, 2.5, 4],
  ] as const)(
    'exposes cache-aware Anthropic pricing dimensions for %s to server token-pricing consumers',
    async (modelIdentifier, input, output, cacheRead, cacheWrite5m, cacheWrite1h) => {
      const policy = await new TokenPriceConfigProvider().resolvePolicy({
        runtime_kind: 'autobyteus',
        model_provider: 'ANTHROPIC',
        model_identifier: modelIdentifier,
        model_value: null,
        observed_at: '2026-07-07T00:00:00.000Z',
      });

      expect(policy).toMatchObject({
        pricing_policy_key: `autobyteus_model_catalog:ANTHROPIC:${modelIdentifier}`,
        price_config_id: `autobyteus_model_catalog:ANTHROPIC:${modelIdentifier}`,
        model_provider: 'ANTHROPIC',
        model_identifier: modelIdentifier,
        canonical_name: modelIdentifier,
        currency: 'USD',
        pricing_status: 'trusted',
        input_price_per_million: input,
        output_price_per_million: output,
        cached_input_read_price_per_million: cacheRead,
        cached_input_write_5m_price_per_million: cacheWrite5m,
        cached_input_write_1h_price_per_million: cacheWrite1h,
        trusted_dimensions: {
          input: true,
          output: true,
          cached_input_read: true,
          cached_input_write_5m: true,
          cached_input_write_1h: true,
        },
      });
    },
  );

  it('exposes exact GPT-6 Astra Standard and long-context policy dimensions', async () => {
    const policy = await new TokenPriceConfigProvider().resolvePolicy({
      runtime_kind: 'codex_app_server',
      model_provider: 'OPENAI',
      model_identifier: 'gpt-6-astra',
      model_value: 'gpt-6-astra',
      observed_at: '2026-09-22T00:00:00.000Z',
    });

    expect(policy).toMatchObject({
      pricing_policy_key: 'autobyteus_model_catalog:OPENAI:gpt-6-astra',
      price_config_id: 'autobyteus_model_catalog:OPENAI:gpt-6-astra',
      model_provider: 'OPENAI',
      model_identifier: 'gpt-6-astra',
      model_value: 'gpt-6-astra',
      canonical_name: 'gpt-6-astra',
      currency: 'USD',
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
      trusted_dimensions: {
        input: true,
        output: true,
        cached_input_read: true,
        cached_input_write: true,
      },
    });
  });

  it.each([
    ['gpt-6-sol', 2, 10, 0.2, 2.5],
    ['gpt-6-luna', 0.1, 0.5, 0.01, 0.125],
  ] as const)(
    'resolves exact %s Standard and whole-request long-context rates for direct API usage',
    async (modelIdentifier, input, output, cacheRead, cacheWrite) => {
      const policy = await new TokenPriceConfigProvider().resolvePolicy({
        runtime_kind: 'autobyteus',
        model_provider: 'OPENAI',
        model_identifier: modelIdentifier,
        model_value: null,
        observed_at: '2026-09-23T00:00:00.000Z',
      });

      expect(policy).toMatchObject({
        pricing_policy_key: `autobyteus_model_catalog:OPENAI:${modelIdentifier}`,
        pricing_status: 'trusted',
        input_price_per_million: input,
        output_price_per_million: output,
        cached_input_read_price_per_million: cacheRead,
        cached_input_write_price_per_million: cacheWrite,
        input_price_tiers: [
          { tier_id: 'standard_le_272k', max_input_tokens: 272_000,
            input_price_per_million: input, output_price_per_million: output,
            cached_input_read_price_per_million: cacheRead,
            cached_input_write_price_per_million: cacheWrite },
          { tier_id: 'long_context_gt_272k', max_input_tokens: null,
            input_price_per_million: input * 2, output_price_per_million: output * 1.5,
            cached_input_read_price_per_million: cacheRead * 2,
            cached_input_write_price_per_million: cacheWrite * 2 },
        ],
        trusted_dimensions: { input: true, output: true, cached_input_read: true, cached_input_write: true },
      });
    },
  );

  it('resolves exact Opus 5.5 Standard and cache-write-duration rates for direct API usage', async () => {
    const policy = await new TokenPriceConfigProvider().resolvePolicy({
      runtime_kind: 'autobyteus',
      model_provider: 'ANTHROPIC',
      model_identifier: 'claude-opus-5-5',
      model_value: null,
      observed_at: '2026-09-23T00:00:00.000Z',
    });

    expect(policy).toMatchObject({
      pricing_policy_key: 'autobyteus_model_catalog:ANTHROPIC:claude-opus-5-5',
      pricing_status: 'trusted',
      input_price_per_million: 4,
      output_price_per_million: 20,
      cached_input_read_price_per_million: 0.2,
      cached_input_write_5m_price_per_million: 5,
      cached_input_write_1h_price_per_million: 8,
      trusted_dimensions: {
        input: true, output: true, cached_input_read: true,
        cached_input_write_5m: true, cached_input_write_1h: true,
      },
    });
  });

  it.each([
    ['OPENAI', 'gpt-6'],
    ['OPENAI', 'astra'],
    ['ANTHROPIC', 'claude-fable-5.1'],
  ] as const)('keeps unsupported alias %s/%s unpriced', async (modelProvider, modelIdentifier) => {
    const policy = await new TokenPriceConfigProvider().resolvePolicy({
      runtime_kind: 'autobyteus',
      model_provider: modelProvider,
      model_identifier: modelIdentifier,
      model_value: null,
      observed_at: '2026-09-22T00:00:00.000Z',
    });

    expect(policy).toMatchObject({
      pricing_status: 'missing',
      missing_reason: 'model_not_found',
      pricing_policy_key: `autobyteus_model_catalog:${modelProvider}:${modelIdentifier}`,
      input_price_per_million: null,
      output_price_per_million: null,
    });
  });

  const antigravity = (model: string, observedAt = '2026-12-24T00:00:00.000Z') => new TokenPriceConfigProvider().resolvePolicy({
    runtime_kind: 'antigravity_cli',
    model_provider: model.startsWith('claude-') ? 'ANTHROPIC' : model.startsWith('gpt-') ? 'OPENAI' : 'GEMINI',
    model_identifier: model,
    model_value: model,
    observed_at: observedAt,
  });

  it.each([
    ['gemini-3.8-flash-low', 'GEMINI:gemini-3.8-flash', 0.75, 3.75],
    ['gemini-3.6-flash-high', 'GEMINI:gemini-3.6-flash', 0.75, 3.75],
    ['gemini-4-neon-medium', 'GEMINI:gemini-4-neon', 3, 15],
    ['gemini-4-carbon-xhigh', 'GEMINI:gemini-4-carbon', 4, 20],
    ['gemini-4-hydrogen-low', 'GEMINI:gemini-4-hydrogen', 1.5, 7.5],
    ['gemini-helium-xhigh', 'GEMINI:gemini-helium', 1.5, 7.5],
    ['gemini-3.1-pro-high', 'GEMINI:gemini-3.1-pro', 2, 12],
    ['claude-opus-5-5-medium', 'ANTHROPIC:claude-opus-5-5', 4, 20],
    ['claude-opus-4-6-thinking', 'ANTHROPIC:claude-opus-4-6', 5, 25],
  ])('prices the Antigravity id %s as its model', async (model, priced, input, output) => {
    await expect(antigravity(model)).resolves.toMatchObject({
      pricing_status: 'trusted', price_config_id: `autobyteus_model_catalog:${priced}`,
      input_price_per_million: input, output_price_per_million: output,
    });
  });

  it.each(['gemini-3.7-flash-low', 'gemini-4-argon-high', 'gpt-oss-120b-medium'])('says that %s has no public price', async (model) => {
    await expect(antigravity(model)).resolves.toMatchObject({ pricing_status: 'missing', missing_reason: 'no_public_price' });
  });

  it("applies Google's 2027 price to a Flash model that Antigravity offers", async () => {
    await expect(antigravity('gemini-3.6-flash-low', '2027-01-01T00:00:00Z')).resolves.toMatchObject({
      input_price_per_million: 1.5, output_price_per_million: 7.5, cached_input_read_price_per_million: 0.15,
    });
  });

  it('takes the effort off an Antigravity id only', async () => {
    await expect(new TokenPriceConfigProvider().resolvePolicy({
      runtime_kind: 'autobyteus', model_provider: 'GEMINI', model_identifier: 'gemini-3.8-flash-low', model_value: null,
      observed_at: '2026-12-24T00:00:00.000Z',
    })).resolves.toMatchObject({ pricing_status: 'missing', missing_reason: 'model_not_found' });
  });

  it('does not guess Gemini 3.8 pricing when the observation time is invalid', async () => {
    const policy = await new TokenPriceConfigProvider().resolvePolicy({
      runtime_kind: 'autobyteus',
      model_provider: 'GEMINI',
      model_identifier: 'gemini-3.8-flash',
      model_value: 'gemini-3.8-flash',
      observed_at: 'not-a-timestamp',
    });

    expect(policy).toMatchObject({
      pricing_status: 'missing',
      missing_reason: 'pricing_schedule_time_invalid',
      input_price_per_million: null,
      output_price_per_million: null,
      cached_input_read_price_per_million: null,
      pricing_schedule_id: null,
      pricing_schedule_period_id: null,
    });
  });

  it.each([
    [
      '2026-12-31T23:59:59.999Z',
      'gemini-3-8-flash-introductory-2026-09-02',
      'introductory', 0.75, 3.75, 0.075, null,
    ],
    [
      '2027-01-01T00:00:00.000Z',
      'gemini-3-8-flash-standard-2027-01-01',
      'standard', 1.5, 7.5, 0.15, '2027-01-01T00:00:00Z',
    ],
  ] as const)(
    'selects Gemini 3.8 pricing from the observation time at %s',
    async (observedAt, scheduleId, periodId, input, output, cacheRead, effectiveFrom) => {
      const policy = await new TokenPriceConfigProvider().resolvePolicy({
        runtime_kind: 'autobyteus',
        model_provider: 'GEMINI',
        model_identifier: 'gemini-3.8-flash',
        model_value: 'gemini-3.8-flash',
        observed_at: observedAt,
      });

      expect(policy).toMatchObject({
        pricing_status: 'trusted',
        input_price_per_million: input,
        output_price_per_million: output,
        cached_input_read_price_per_million: cacheRead,
        cached_input_write_price_per_million: null,
        pricing_schedule_id: scheduleId,
        pricing_schedule_period_id: periodId,
        pricing_schedule_effective_from: effectiveFrom,
        pricing_schedule_window_timezone: null,
        trusted_dimensions: {
          input: true,
          output: true,
          cached_input_read: true,
          cached_input_write: false,
          cached_input_write_5m: false,
          cached_input_write_1h: false,
        },
      });
      expect(policy.pricing_policy_key).toContain(`:${scheduleId}:${periodId}`);
    },
  );

  it.each([
    ['2026-01-01T02:00:00.000Z', 'flat', 0.14, 0.28, 0.0028],
    ['2025-01-01T05:00:00.000Z', 'flat', 0.14, 0.28, 0.0028],
  ] as const)('selects the effective DeepSeek V4 pricing period (%s)', async (observedAt, period, input, output, cacheRead) => {
    const policy = await new TokenPriceConfigProvider().resolvePolicy({
      runtime_kind: 'autobyteus',
      model_provider: 'DEEPSEEK',
      model_identifier: 'deepseek-v4-flash',
      model_value: null,
      observed_at: observedAt,
    });

    expect(policy).toMatchObject({
      pricing_status: 'trusted',
      input_price_per_million: input,
      output_price_per_million: output,
      cached_input_read_price_per_million: cacheRead,
      pricing_schedule_id: period === 'flat' ? 'deepseek-v4-before-2026-08-17' : 'deepseek-v4-2026-08-17',
      pricing_schedule_period_id: period,
      pricing_schedule_effective_from: period === 'flat' ? null : '2026-08-16T16:00:00Z',
      pricing_schedule_window_timezone: period === 'flat' ? null : 'UTC',
    });
    expect(policy.pricing_policy_key).toContain(`:${period === 'flat' ? 'deepseek-v4-before-2026-08-17' : 'deepseek-v4-2026-08-17'}:${period}`);
  });

  it('uses exact DeepSeek Pro prior flat rates and flat provenance', async () => {
    const policy = await new TokenPriceConfigProvider().resolvePolicy({
      runtime_kind: 'autobyteus', model_provider: 'DEEPSEEK', model_identifier: 'deepseek-v4-pro',
      model_value: null, observed_at: '2026-07-15T12:00:00Z',
    });
    expect(policy).toMatchObject({
      input_price_per_million: 0.435, output_price_per_million: 0.87,
      cached_input_read_price_per_million: 0.003625,
      pricing_schedule_id: 'deepseek-v4-before-2026-08-17',
      pricing_schedule_period_id: 'flat', pricing_schedule_effective_from: null,
      pricing_schedule_window_timezone: null, pricing_schedule_peak_days: null,
      pricing_schedule_peak_days_timezone: null,
    });
    expect(policy.pricing_policy_key).toContain(':deepseek-v4-before-2026-08-17:flat');
  });

  it.each([
    ['2026-08-29T02:00:00Z', 'deepseek-v4-2026-08-23', 'off_peak', 0.66, 1.98, 0.022],
    ['2026-08-26T02:00:00Z', 'deepseek-v4-2026-08-23', 'peak', 1.32, 3.96, 0.044],
  ] as const)('returns current selected provenance for %s', async (observedAt, scheduleId, period, input, output, cacheRead) => {
    const policy = await new TokenPriceConfigProvider().resolvePolicy({ runtime_kind: 'autobyteus', model_provider: 'DEEPSEEK', model_identifier: 'deepseek-v4-pro', model_value: null, observed_at: observedAt });
    expect(policy).toMatchObject({ pricing_status: 'trusted', input_price_per_million: input, output_price_per_million: output, cached_input_read_price_per_million: cacheRead, pricing_schedule_id: scheduleId, pricing_schedule_period_id: period, pricing_schedule_window_timezone: 'UTC', pricing_schedule_peak_days: [1, 2, 3, 4, 5], pricing_schedule_peak_days_timezone: 'Asia/Shanghai', pricing_schedule_effective_from: '2026-08-22T16:00:00Z' });
    expect(policy.pricing_policy_key).toContain(`:${scheduleId}:${period}`);
  });

  it('does not guess a DeepSeek price when the scheduled timestamp is invalid', async () => {
    const policy = await new TokenPriceConfigProvider().resolvePolicy({
      runtime_kind: 'autobyteus',
      model_provider: 'DEEPSEEK',
      model_identifier: 'deepseek-v4-pro',
      model_value: null,
      observed_at: 'not-a-timestamp',
    });

    expect(policy).toMatchObject({
      pricing_status: 'missing',
      missing_reason: 'pricing_schedule_time_invalid',
      input_price_per_million: null,
      output_price_per_million: null,
      cached_input_read_price_per_million: null,
      pricing_schedule_id: null,
      pricing_schedule_period_id: null,
      trusted_dimensions: { input: false, output: false, cached_input_read: false, cached_input_write: false, cached_input_write_5m: false, cached_input_write_1h: false },
    });
  });
});
