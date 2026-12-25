import { LLMProvider } from './providers.js';
import { createGemini31ProPricing, createGeminiFlashPricing, createOpenAILongContextPricing, pricing } from './supported-model-pricing.js';
import type { TokenPricingConfig } from './utils/llm-config.js';

/**
 * Models that an agent runtime offers and this product does not: only their price is known here.
 * Nothing in this list can be chosen for a run; an entry in `supported-model-definitions.ts` can.
 */
export type PriceOnlyModel = {
  readonly provider: LLMProvider;
  /** The provider's own name of the model, without a runtime's additions. */
  readonly name: string;
  /** US dollars per million tokens, or that the provider publishes none. */
  readonly price: TokenPricingConfig | 'no_public_price';
  readonly sourcePage: string;
  readonly readOn: string;
};

const READ_ON = '2026-12-24';
const CLAUDE_PAGE = 'https://platform.claude.com/docs/en/about-claude/pricing';
const OPENAI_PAGE = 'https://developers.openai.com/api/docs/pricing';
const GEMINI_PAGE = 'https://aistudio.google.com/docs/pricing';
const GROK_PAGE = 'https://docs.grok.com/docs/models';

/** Anthropic asks 1.25 times the input price for a 5-minute cache write and twice for a 1-hour one. */
const claude = (name: string, input: number, output: number, cacheRead: number): PriceOnlyModel => ({
  provider: LLMProvider.ANTHROPIC,
  name,
  price: pricing(input, output, {
    pricingEffectiveDate: READ_ON,
    cachedInputReadTokenPricing: cacheRead,
    cachedInputWrite5mTokenPricing: input * 1.25,
    cachedInputWrite1hTokenPricing: input * 2,
  }),
  sourcePage: CLAUDE_PAGE,
  readOn: READ_ON,
});

const openai = (name: string, price: PriceOnlyModel['price']): PriceOnlyModel =>
  ({ provider: LLMProvider.OPENAI, name, price, sourcePage: OPENAI_PAGE, readOn: READ_ON });

const gemini = (name: string, price: PriceOnlyModel['price']): PriceOnlyModel =>
  ({ provider: LLMProvider.GEMINI, name, price, sourcePage: GEMINI_PAGE, readOn: READ_ON });

/** Google also asks for cache writes of Gemini 4 from 2027-01-12; Antigravity reports none. */
const gemini4 = (input: number, output: number, cacheRead: number): TokenPricingConfig =>
  pricing(input, output, { pricingEffectiveDate: READ_ON, cachedInputReadTokenPricing: cacheRead });

/** A prompt of 200,000 tokens or more costs twice as much. */
const grok = (name: string, input: number, output: number, cacheRead: number): PriceOnlyModel => ({
  provider: LLMProvider.GROK,
  name,
  price: pricing(input, output, {
    pricingEffectiveDate: READ_ON,
    cachedInputReadTokenPricing: cacheRead,
    inputTokenPricingTiers: [
      { tierId: 'prompt_lt_200k', maxInputTokens: 199_999, inputTokenPricing: input, outputTokenPricing: output, cachedInputReadTokenPricing: cacheRead },
      { tierId: 'prompt_ge_200k', maxInputTokens: null, inputTokenPricing: input * 2, outputTokenPricing: output * 2, cachedInputReadTokenPricing: cacheRead * 2 },
    ],
  }),
  sourcePage: GROK_PAGE,
  readOn: READ_ON,
});

export const PRICE_ONLY_MODELS: readonly PriceOnlyModel[] = [
  claude('claude-fable-5-2', 8, 40, 0.2),
  claude('claude-opus-5-6', 4, 20, 0.2),
  claude('claude-opus-4-8', 5, 25, 0.5),
  claude('claude-opus-4-7', 5, 25, 0.5),
  claude('claude-opus-4-6', 5, 25, 0.5),
  claude('claude-opus-4-5', 5, 25, 0.5),
  claude('claude-sonnet-5-6', 2, 10, 0.1),
  claude('claude-sonnet-4-6', 3, 15, 0.3),
  claude('claude-sonnet-4-5', 3, 15, 0.3),
  claude('claude-haiku-4-5', 1, 5, 0.1),

  openai('gpt-6.3-astra', createOpenAILongContextPricing(8, 40, READ_ON, { cachedInputReadTokenPricing: 0.4 })),
  openai('gpt-6.2-astra', createOpenAILongContextPricing(8, 40, READ_ON, { cachedInputReadTokenPricing: 0.4 })),
  openai('gpt-6.2-sol', createOpenAILongContextPricing(2, 10, READ_ON, { cachedInputReadTokenPricing: 0.1 })),
  openai('gpt-6.1-sol', createOpenAILongContextPricing(2, 10, READ_ON, { cachedInputReadTokenPricing: 0.1 })),
  openai('gpt-5.3-codex', pricing(1.75, 14, { pricingEffectiveDate: READ_ON, cachedInputReadTokenPricing: 0.175 })),
  openai('gpt-5.3-codex-spark', 'no_public_price'),
  openai('gpt-5.2', pricing(1.75, 14, { pricingEffectiveDate: READ_ON, cachedInputReadTokenPricing: 0.175 })),
  openai('gpt-oss-120b', 'no_public_price'),

  gemini('gemini-4-carbon', gemini4(4, 20, 0.2)),
  gemini('gemini-4-neon', gemini4(3, 15, 0.15)),
  gemini('gemini-4-hydrogen', gemini4(1.5, 7.5, 0.075)),
  gemini('gemini-4-argon', 'no_public_price'),
  gemini('gemini-helium', gemini4(1.5, 7.5, 0.075)),
  gemini('gemini-3.7-flash', 'no_public_price'),
  gemini('gemini-3.6-flash', createGeminiFlashPricing('gemini-3-6-flash', READ_ON)),
  gemini('gemini-3.1-pro', createGemini31ProPricing()),

  grok('grok-4.6', 2, 6, 0.5),
  grok('grok-4.5', 2, 6, 0.3),
];
