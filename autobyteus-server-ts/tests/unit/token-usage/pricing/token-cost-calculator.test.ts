import { describe, expect, it } from 'vitest';
import { createTokenUsageUpdatedPayload } from '../../../../src/agent-execution/domain/agent-run-token-usage.js';
import { TokenCostCalculator } from '../../../../src/token-usage/pricing/token-cost-calculator.js';
import type { ResolvedTokenPricingPolicy } from '../../../../src/token-usage/pricing/token-pricing-policy.js';

const basePrice: ResolvedTokenPricingPolicy = {
  pricing_policy_key: 'price:test',
  price_config_id: 'price:test',
  model_provider: 'OPENAI',
  model_identifier: 'gpt-test',
  model_value: 'gpt-test',
  canonical_name: 'gpt-test',
  currency: 'USD',
  input_price_per_million: 2,
  output_price_per_million: 10,
  cached_input_read_price_per_million: null,
  cached_input_write_price_per_million: null,
  cached_input_write_5m_price_per_million: null,
  cached_input_write_1h_price_per_million: null,
  input_price_tiers: [],
  pricing_status: 'trusted',
  trusted_dimensions: {
    input: true,
    output: true,
    cached_input_read: false,
    cached_input_write: false,
    cached_input_write_5m: false,
    cached_input_write_1h: false,
  },
  missing_reason: null,
  source: 'autobyteus_model_catalog',
  effective_from: null,
  effective_to: null,
  version: null,
};

const astraPrice: ResolvedTokenPricingPolicy = {
  ...basePrice,
  pricing_policy_key: 'autobyteus_model_catalog:OPENAI:gpt-6-astra',
  price_config_id: 'autobyteus_model_catalog:OPENAI:gpt-6-astra',
  model_identifier: 'gpt-6-astra',
  model_value: 'gpt-6-astra',
  canonical_name: 'gpt-6-astra',
  input_price_per_million: 10,
  output_price_per_million: 50,
  cached_input_read_price_per_million: 1,
  cached_input_write_price_per_million: 12.5,
  trusted_dimensions: {
    input: true,
    output: true,
    cached_input_read: true,
    cached_input_write: true,
    cached_input_write_5m: false,
    cached_input_write_1h: false,
  },
  input_price_tiers: [
    {
      tier_id: 'standard_le_272k',
      max_input_tokens: 272_000,
      input_price_per_million: 10,
      output_price_per_million: 50,
      cached_input_read_price_per_million: 1,
      cached_input_write_price_per_million: 12.5,
      cached_input_write_5m_price_per_million: null,
      cached_input_write_1h_price_per_million: null,
      trusted_dimensions: {
        input: true,
        output: true,
        cached_input_read: true,
        cached_input_write: true,
        cached_input_write_5m: false,
        cached_input_write_1h: false,
      },
    },
    {
      tier_id: 'long_context_gt_272k',
      max_input_tokens: null,
      input_price_per_million: 20,
      output_price_per_million: 75,
      cached_input_read_price_per_million: 2,
      cached_input_write_price_per_million: 25,
      cached_input_write_5m_price_per_million: null,
      cached_input_write_1h_price_per_million: null,
      trusted_dimensions: {
        input: true,
        output: true,
        cached_input_read: true,
        cached_input_write: true,
        cached_input_write_5m: false,
        cached_input_write_1h: false,
      },
    },
  ],
};

const buildPayload = (overrides: Record<string, unknown> = {}) => createTokenUsageUpdatedPayload({
  runId: 'run-cost-test',
  payload: {
    idempotency_key: `cost:${Math.random()}`,
    runtime_kind: 'autobyteus',
    ingestion_kind: 'autobyteus_llm_phase',
    usage_scope: 'per_call',
    reported_input_tokens: 1000,
    reported_output_tokens: 250,
    reported_total_tokens: 1250,
    input_token_semantic: 'gross_includes_cache',
    accounting_input_tokens: 1000,
    accounting_output_tokens: 250,
    accounting_total_tokens: 1250,
    standard_input_tokens: 1000,
    cache_state: 'not_reported',
    model_provider: 'OPENAI',
    model_identifier: 'gpt-test',
    ...overrides,
  },
});

describe('TokenCostCalculator', () => {
  const calculator = new TokenCostCalculator();

  it('calculates estimated API input/output/total costs only for trusted dimensions', () => {
    const enriched = calculator.applyPolicy(buildPayload(), basePrice);

    expect(enriched.api_cost_status).toBe('estimated');
    expect(enriched.cost_basis).toBe('api_price_estimate');
    expect(enriched.estimated_api_input_cost).toBe(0.002);
    expect(enriched.estimated_api_output_cost).toBe(0.0025);
    expect(enriched.estimated_api_total_cost).toBe(0.0045000000000000005);
    expect(enriched.pricing_status).toBe('trusted');
    expect(enriched.pricing_snapshot_json).toMatchObject({ pricing_policy_key: 'price:test' });
  });

  it('keeps missing/default-zero pricing token-only instead of showing zero estimated cost', () => {
    const enriched = calculator.applyPolicy(buildPayload(), {
      ...basePrice,
      pricing_policy_key: null,
      price_config_id: null,
      currency: null,
      input_price_per_million: null,
      output_price_per_million: null,
      pricing_status: 'missing',
      trusted_dimensions: {
        input: false,
        output: false,
        cached_input_read: false,
        cached_input_write: false,
        cached_input_write_5m: false,
        cached_input_write_1h: false,
      },
      missing_reason: 'pricing_config_absent',
      source: null,
    });

    expect(enriched.api_cost_status).toBe('price_missing');
    expect(enriched.cost_basis).toBeNull();
    expect(enriched.estimated_api_input_cost).toBeNull();
    expect(enriched.estimated_api_output_cost).toBeNull();
    expect(enriched.estimated_api_total_cost).toBeNull();
    expect(enriched.pricing_missing_reason).toBe('pricing_config_absent');
  });

  it('marks cache-priced rows partial when standard prices are trusted but cache prices are absent', () => {
    const enriched = calculator.applyPolicy(buildPayload({
      accounting_input_tokens: 1000,
      standard_input_tokens: 600,
      cache_read_input_tokens: 400,
      cache_creation_input_tokens: null,
    }), basePrice);

    expect(enriched.api_cost_status).toBe('partial_price_missing');
    expect(enriched.pricing_missing_reason).toBe('dimension_missing');
    expect(enriched.estimated_api_standard_input_cost).toBe(0.0012);
    expect(enriched.estimated_api_cache_read_input_cost).toBeNull();
    expect(enriched.estimated_api_output_cost).toBe(0.0025);
    expect(enriched.estimated_api_total_cost).toBe(0.0037);
  });

  it('uses billable output tokens for output cost and reports reasoning as a subcost without double counting', () => {
    const enriched = calculator.applyPolicy(buildPayload({
      accounting_output_tokens: 3,
      billable_output_tokens: 115,
      reasoning_output_tokens: 112,
    }), basePrice);

    expect(enriched.api_cost_status).toBe('estimated');
    expect(enriched.estimated_api_output_cost).toBe(0.00115);
    expect(enriched.estimated_api_reasoning_output_cost).toBe(0.00112);
    expect(enriched.estimated_api_total_cost).toBe(0.00315);
  });

  it('prices cache creation input when the cache-write dimension is trusted', () => {
    const enriched = calculator.applyPolicy(buildPayload({
      accounting_input_tokens: 1000,
      standard_input_tokens: 700,
      cache_creation_input_tokens: 300,
    }), {
      ...basePrice,
      cached_input_write_price_per_million: 1,
      trusted_dimensions: {
        ...basePrice.trusted_dimensions,
        cached_input_write: true,
      },
    });

    expect(enriched.api_cost_status).toBe('estimated');
    expect(enriched.estimated_api_standard_input_cost).toBe(0.0014);
    expect(enriched.estimated_api_cache_creation_input_cost).toBe(0.0003);
    expect(enriched.estimated_api_input_cost).toBeCloseTo(0.0017);
    expect(enriched.estimated_api_output_cost).toBe(0.0025);
    expect(enriched.estimated_api_total_cost).toBeCloseTo(0.0042);
  });

  it('marks positive cache creation tokens partial when cache-write pricing is missing', () => {
    const enriched = calculator.applyPolicy(buildPayload({
      accounting_input_tokens: 1000,
      standard_input_tokens: 700,
      cache_creation_input_tokens: 300,
    }), basePrice);

    expect(enriched.api_cost_status).toBe('partial_price_missing');
    expect(enriched.pricing_missing_reason).toBe('dimension_missing');
    expect(enriched.estimated_api_standard_input_cost).toBe(0.0014);
    expect(enriched.estimated_api_cache_creation_input_cost).toBeNull();
    expect(enriched.estimated_api_input_cost).toBe(0.0014);
    expect(enriched.estimated_api_output_cost).toBe(0.0025);
    expect(enriched.estimated_api_total_cost).toBe(0.0039);
  });

  it('prices cache read input when the cache dimension is trusted', () => {
    const enriched = calculator.applyPolicy(buildPayload({
      accounting_input_tokens: 1000,
      standard_input_tokens: 600,
      cache_read_input_tokens: 400,
    }), {
      ...basePrice,
      cached_input_read_price_per_million: 0.2,
      trusted_dimensions: {
        ...basePrice.trusted_dimensions,
        cached_input_read: true,
      },
    });

    expect(enriched.api_cost_status).toBe('estimated');
    expect(enriched.estimated_api_standard_input_cost).toBe(0.0012);
    expect(enriched.estimated_api_cache_read_input_cost).toBe(0.00008);
    expect(enriched.estimated_api_input_cost).toBeCloseTo(0.00128);
  });

  it('prices every Claude Opus 5.5 cache component at its catalog rate (AC-006)', () => {
    const million = 1_000_000;
    const enriched = calculator.applyPolicy(buildPayload({
      model_provider: 'ANTHROPIC',
      model_identifier: 'claude-opus-5-5',
      input_token_semantic: 'base_excludes_cache',
      reported_input_tokens: million,
      accounting_input_tokens: 4 * million,
      accounting_output_tokens: million,
      accounting_total_tokens: 5 * million,
      standard_input_tokens: million,
      cache_read_input_tokens: million,
      cache_creation_input_tokens: 2 * million,
      cache_creation_5m_input_tokens: million,
      cache_creation_1h_input_tokens: million,
      cache_state: 'positive',
    }), {
      ...basePrice,
      model_provider: 'ANTHROPIC',
      model_identifier: 'claude-opus-5-5',
      model_value: 'claude-opus-5-5',
      canonical_name: 'claude-opus-5-5',
      input_price_per_million: 4,
      output_price_per_million: 20,
      cached_input_read_price_per_million: 0.2,
      cached_input_write_price_per_million: 5,
      cached_input_write_5m_price_per_million: 5,
      cached_input_write_1h_price_per_million: 8,
      trusted_dimensions: {
        input: true, output: true, cached_input_read: true, cached_input_write: true,
        cached_input_write_5m: true, cached_input_write_1h: true,
      },
    });

    expect(enriched.api_cost_status).toBe('estimated');
    expect(enriched.estimated_api_standard_input_cost).toBe(4);
    expect(enriched.estimated_api_cache_read_input_cost).toBeCloseTo(0.2);
    expect(enriched.estimated_api_cache_creation_5m_input_cost).toBe(5);
    expect(enriched.estimated_api_cache_creation_1h_input_cost).toBe(8);
    expect(enriched.estimated_api_cache_creation_input_cost).toBe(13);
    expect(enriched.estimated_api_input_cost).toBeCloseTo(17.2);
    expect(enriched.estimated_api_output_cost).toBe(20);
    expect(enriched.estimated_api_total_cost).toBeCloseTo(37.2);
  });

  it("chooses a turn total's price step by the prompt of one call (AC-028)", () => {
    const turn = { usage_scope: 'per_turn', reports_model_call: false, standard_input_tokens: 750_000, accounting_input_tokens: 750_000 };
    const step = (tokens: Record<string, unknown>) => calculator.applyPolicy(buildPayload(tokens), astraPrice).selected_pricing_tier_id;

    const ofFiveCalls = calculator.applyPolicy(buildPayload({ ...turn, model_calls_in_total: 5 }), astraPrice);
    expect(ofFiveCalls).toMatchObject({ selected_pricing_tier_id: 'standard_le_272k', input_price_per_million: 10 });
    expect(ofFiveCalls.estimated_api_standard_input_cost).toBeCloseTo(7.5, 12);

    expect(step({ ...turn, model_calls_in_total: 2 })).toBe('long_context_gt_272k');
    // The runtime does not say how many calls it made: the total decides.
    expect(step(turn)).toBe('long_context_gt_272k');
    expect(step({ ...turn, model_calls_in_total: 0 })).toBe('long_context_gt_272k');
  });

  it('selects input-size pricing tiers from event input tokens', () => {
    const tieredPrice: ResolvedTokenPricingPolicy = {
      ...basePrice,
      input_price_tiers: [
        {
          tier_id: 'le_512k',
          max_input_tokens: 512000,
          input_price_per_million: 0.3,
          output_price_per_million: 1.2,
          cached_input_read_price_per_million: 0.06,
          cached_input_write_price_per_million: null,
          cached_input_write_5m_price_per_million: null,
          cached_input_write_1h_price_per_million: null,
          trusted_dimensions: {
            input: true,
            output: true,
            cached_input_read: true,
            cached_input_write: false,
            cached_input_write_5m: false,
            cached_input_write_1h: false,
          },
        },
        {
          tier_id: 'gt_512k',
          max_input_tokens: null,
          input_price_per_million: 0.6,
          output_price_per_million: 2.4,
          cached_input_read_price_per_million: 0.12,
          cached_input_write_price_per_million: null,
          cached_input_write_5m_price_per_million: null,
          cached_input_write_1h_price_per_million: null,
          trusted_dimensions: {
            input: true,
            output: true,
            cached_input_read: true,
            cached_input_write: false,
            cached_input_write_5m: false,
            cached_input_write_1h: false,
          },
        },
      ],
    };

    const enriched = calculator.applyPolicy(buildPayload({
      accounting_input_tokens: 600000,
      accounting_output_tokens: 1000,
      accounting_total_tokens: 601000,
      standard_input_tokens: 600000,
    }), tieredPrice);

    expect(enriched.input_price_per_million).toBe(0.6);
    expect(enriched.output_price_per_million).toBe(2.4);
    expect(enriched.pricing_snapshot_json).toMatchObject({ selected_tier_id: 'gt_512k' });
    expect(enriched.estimated_api_input_cost).toBe(0.36);
    expect(enriched.estimated_api_output_cost).toBe(0.0024);
  });

  it.each([
    [272_000, 72_000, 'standard_le_272k', 10, 1, 12.5, 50, 2, 0.05, 2.05],
    [272_001, 72_001, 'long_context_gt_272k', 20, 2, 25, 75, 4.000025, 0.075, 4.075025],
  ] as const)(
    'applies Astra full-request pricing at %i accounting input tokens',
    (accountingInput, cacheCreationInput, tierId, inputPrice, cacheReadPrice, cacheWritePrice, outputPrice, inputCost, outputCost, totalCost) => {
      const enriched = calculator.applyPolicy(buildPayload({
        model_identifier: 'gpt-6-astra',
        accounting_input_tokens: accountingInput,
        accounting_output_tokens: 1_000,
        accounting_total_tokens: accountingInput + 1_000,
        standard_input_tokens: 100_000,
        cache_read_input_tokens: 100_000,
        cache_creation_input_tokens: cacheCreationInput,
      }), astraPrice);

      expect(enriched.api_cost_status).toBe('estimated');
      expect(enriched.input_price_per_million).toBe(inputPrice);
      expect(enriched.cached_input_read_price_per_million).toBe(cacheReadPrice);
      expect(enriched.cached_input_write_price_per_million).toBe(cacheWritePrice);
      expect(enriched.output_price_per_million).toBe(outputPrice);
      expect(enriched.pricing_snapshot_json).toMatchObject({ selected_tier_id: tierId });
      expect(enriched.estimated_api_input_cost).toBeCloseTo(inputCost);
      expect(enriched.estimated_api_output_cost).toBeCloseTo(outputCost);
      expect(enriched.estimated_api_total_cost).toBeCloseTo(totalCost);
    },
  );

  it.each([
    // 60k uncached + 50k cache read = 110k gross → long-prompt tier.
    [60_000, 50_000, 0, 'prompt_gt_100k', 0.5, 0.05, 0.625, 2.5, 0.0325, 0.0025],
    // Exactly 100k gross (50k uncached + 50k cache read) stays on the short-prompt tier.
    [50_000, 50_000, 0, 'prompt_le_100k', 0.1, 0.01, 0.125, 0.5, 0.0055, 0.0005],
    // 40k uncached + 30k cache read + 30,001 5m cache write = 100,001 gross → long-prompt tier.
    [40_000, 30_000, 30_001, 'prompt_gt_100k', 0.5, 0.05, 0.625, 2.5, 0.040250625, 0.0025],
    // 40k uncached + 30k cache read + 30k 5m cache write = 100k gross → short-prompt tier.
    [40_000, 30_000, 30_000, 'prompt_le_100k', 0.1, 0.01, 0.125, 0.5, 0.00805, 0.0005],
  ] as const)(
    'selects the Claude Haiku 5.5 tier from cache-inclusive gross input (%i uncached + %i cache read + %i cache write)',
    (standardInput, cacheReadInput, cacheWriteInput, tierId, inputPrice, cacheReadPrice, cacheWritePrice, outputPrice, inputCost, outputCost) => {
      const trusted = {
        input: true, output: true, cached_input_read: true, cached_input_write: true,
        cached_input_write_5m: true, cached_input_write_1h: true,
      };
      const haikuTier = (
        tier_id: string, max_input_tokens: number | null, input: number, output: number,
        read: number, write5m: number, write1h: number,
      ) => ({
        tier_id, max_input_tokens,
        input_price_per_million: input, output_price_per_million: output,
        cached_input_read_price_per_million: read, cached_input_write_price_per_million: write5m,
        cached_input_write_5m_price_per_million: write5m, cached_input_write_1h_price_per_million: write1h,
        trusted_dimensions: trusted,
      });
      const grossInput = standardInput + cacheReadInput + cacheWriteInput;
      const enriched = calculator.applyPolicy(buildPayload({
        model_provider: 'ANTHROPIC',
        model_identifier: 'claude-haiku-5-5',
        input_token_semantic: 'base_excludes_cache',
        reported_input_tokens: standardInput,
        accounting_input_tokens: grossInput,
        accounting_output_tokens: 1_000,
        accounting_total_tokens: grossInput + 1_000,
        standard_input_tokens: standardInput,
        cache_read_input_tokens: cacheReadInput,
        cache_creation_input_tokens: cacheWriteInput,
        cache_creation_5m_input_tokens: cacheWriteInput,
        cache_creation_1h_input_tokens: 0,
        cache_state: 'positive',
      }), {
        ...basePrice,
        model_provider: 'ANTHROPIC',
        model_identifier: 'claude-haiku-5-5',
        model_value: 'claude-haiku-5-5',
        canonical_name: 'claude-haiku-5-5',
        input_price_per_million: 0.1,
        output_price_per_million: 0.5,
        cached_input_read_price_per_million: 0.01,
        cached_input_write_price_per_million: 0.125,
        cached_input_write_5m_price_per_million: 0.125,
        cached_input_write_1h_price_per_million: 0.2,
        trusted_dimensions: trusted,
        input_price_tiers: [
          haikuTier('prompt_le_100k', 100_000, 0.1, 0.5, 0.01, 0.125, 0.2),
          haikuTier('prompt_gt_100k', null, 0.5, 2.5, 0.05, 0.625, 1),
        ],
      });

      expect(enriched.api_cost_status).toBe('estimated');
      expect(enriched.pricing_snapshot_json).toMatchObject({ selected_tier_id: tierId });
      expect(enriched.input_price_per_million).toBe(inputPrice);
      expect(enriched.cached_input_read_price_per_million).toBe(cacheReadPrice);
      expect(enriched.cached_input_write_5m_price_per_million).toBe(cacheWritePrice);
      expect(enriched.output_price_per_million).toBe(outputPrice);
      expect(enriched.estimated_api_input_cost).toBeCloseTo(inputCost, 10);
      expect(enriched.estimated_api_output_cost).toBeCloseTo(outputCost, 10);
    },
  );

});
