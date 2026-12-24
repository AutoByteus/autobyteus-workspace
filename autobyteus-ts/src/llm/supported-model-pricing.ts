import { TokenPricingConfig, type TokenPricingConfigInput } from './utils/llm-config.js';

export const pricing = (input: number, output: number, options: Omit<TokenPricingConfigInput, 'inputTokenPricing' | 'outputTokenPricing'> = {}) =>
  new TokenPricingConfig({
    currency: 'USD',
    pricingSource: 'autobyteus_model_catalog',
    pricingEffectiveDate: '2026-06-25',
    ...options,
    inputTokenPricing: input,
    outputTokenPricing: output,
  });

const roundCatalogPrice = (value: number): number => Number(value.toFixed(10));

/** Cache read defaults to 10% of input; a model with another published cache-read price passes it explicitly. */
export const createOpenAILongContextPricing = (
  input: number,
  output: number,
  pricingEffectiveDate: string,
  options: { cachedInputReadTokenPricing?: number } = {},
): TokenPricingConfig => {
  const cacheRead = roundCatalogPrice(options.cachedInputReadTokenPricing ?? input * 0.1);
  const cacheWrite = roundCatalogPrice(input * 1.25);
  return pricing(input, output, {
    pricingEffectiveDate,
    cachedInputReadTokenPricing: cacheRead,
    cachedInputWriteTokenPricing: cacheWrite,
    inputTokenPricingTiers: [
      {
        tierId: 'standard_le_272k',
        maxInputTokens: 272_000,
        inputTokenPricing: input,
        outputTokenPricing: output,
        cachedInputReadTokenPricing: cacheRead,
        cachedInputWriteTokenPricing: cacheWrite,
      },
      {
        tierId: 'long_context_gt_272k',
        maxInputTokens: null,
        inputTokenPricing: roundCatalogPrice(input * 2),
        outputTokenPricing: roundCatalogPrice(output * 1.5),
        cachedInputReadTokenPricing: roundCatalogPrice(cacheRead * 2),
        cachedInputWriteTokenPricing: roundCatalogPrice(cacheWrite * 2),
      },
    ],
  });
};

/** Google's rates of Gemini 3.1 Pro, by prompt size. */
export const createGemini31ProPricing = (): TokenPricingConfig => pricing(2.0, 12.0, {
  cachedInputReadTokenPricing: 0.2,
  inputTokenPricingTiers: [
    {
      tierId: 'prompt_le_200k',
      maxInputTokens: 200_000,
      inputTokenPricing: 2.0,
      outputTokenPricing: 12.0,
      cachedInputReadTokenPricing: 0.2,
    },
    {
      tierId: 'prompt_gt_200k',
      maxInputTokens: null,
      inputTokenPricing: 4.0,
      outputTokenPricing: 18.0,
      cachedInputReadTokenPricing: 0.4,
    },
  ],
});

/** Google's rates of the Gemini Flash models that cost the introductory price until 2027. */
export const createGeminiFlashPricing = (modelKey: string, introducedOn: string): TokenPricingConfig => {
  const trustedDimensions = {
    input: true, output: true, cachedInputRead: true, cachedInputWrite: false, cachedInputWrite5m: false, cachedInputWrite1h: false,
  };
  return pricing(0.75, 3.75, {
    cachedInputReadTokenPricing: 0.075,
    pricingEffectiveDate: introducedOn,
    pricingScheduleHistory: [
      {
        kind: 'fixed',
        scheduleId: `${modelKey}-introductory-${introducedOn}`,
        effectiveFrom: null,
        period: { periodId: 'introductory', inputTokenPricing: 0.75, outputTokenPricing: 3.75, cachedInputReadTokenPricing: 0.075, trustedDimensions },
      },
      {
        kind: 'fixed',
        scheduleId: `${modelKey}-standard-2027-01-01`,
        effectiveFrom: '2027-01-01T00:00:00Z',
        period: { periodId: 'standard', inputTokenPricing: 1.5, outputTokenPricing: 7.5, cachedInputReadTokenPricing: 0.15, trustedDimensions },
      },
    ],
  });
};
