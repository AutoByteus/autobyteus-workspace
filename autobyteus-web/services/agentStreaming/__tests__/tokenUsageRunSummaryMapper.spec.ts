import { describe, expect, it } from 'vitest';
import { codexRowAnswer, localRowAnswer, runSummaryAnswer, runSummaryInEvent, unpricedRowAnswer, usageRowAnswer } from '~/test-support/usageFigures';
import { liveRunSummary, toRunSummary, toRuntimeModelUsage } from '../tokenUsageRunSummaryMapper';

describe('usage from the node', () => {
  it('reads the same figures from an event and from an answer', () => {
    const usage = { runtimeModels: [usageRowAnswer(), codexRowAnswer(), unpricedRowAnswer(), localRowAnswer()] as never, revision: 4 };
    expect(liveRunSummary(runSummaryInEvent(usage))).toEqual(toRunSummary(runSummaryAnswer(usage)));
  });

  it('gives each part its tokens, price and cost', () => {
    expect(toRuntimeModelUsage(usageRowAnswer()).parts).toEqual({
      uncachedInput: { tokens: 100_000, cost: 0.2, unitPrice: 2 },
      cacheRead: { tokens: 250_000, cost: 0.05, unitPrice: 0.2 },
      cacheWrite5m: { tokens: 40_000, cost: 0.1, unitPrice: 2.5 },
      cacheWrite1h: { tokens: 10_000, cost: 0.09, unitPrice: 9 },
      output: { tokens: 7_000, cost: 0.07, unitPrice: 10 },
      thinking: { tokens: 2_000, cost: 0.02, unitPrice: 10 },
    });
  });

  it('shows the cache writes whose lifetime the runtime did not tell as their own part', () => {
    const parts = toRuntimeModelUsage(usageRowAnswer({
      cacheCreationInputTokens: 60_000, estimatedApiCacheCreationInputCost: 0.25,
      unitPrices: { ...usageRowAnswer().unitPrices, cacheCreationInput: { status: 'single', pricePerMillion: 6 } },
    })).parts;
    expect(parts.cacheWrite).toMatchObject({ tokens: 10_000, unitPrice: 6 });
    expect(parts.cacheWrite?.cost).toBeCloseTo(0.06);
  });

  it('says that a price varied, and has no cost where there is no price', () => {
    const varied = toRuntimeModelUsage(usageRowAnswer({ unitPrices: { ...usageRowAnswer().unitPrices, output: { status: 'mixed', pricePerMillion: null } } }));
    expect(varied.parts.output).toEqual({ tokens: 7_000, cost: 0.07, unitPrice: 'varies' });
    const unpriced = toRuntimeModelUsage(unpricedRowAnswer());
    expect(unpriced).toMatchObject({ cost: null, priceStatus: 'no_price', missingPriceReasons: ['no_public_price'] });
    expect(unpriced.parts).toEqual({ uncachedInput: { tokens: 60_000, cost: null, unitPrice: null }, output: { tokens: 2_000, cost: null, unitPrice: null } });
  });

  it('names the key that paid, and says when its name is not known', () => {
    expect(toRuntimeModelUsage(usageRowAnswer()).organization).toEqual({ id: 'key-company', label: 'Company', state: 'named' });
    expect(toRuntimeModelUsage(usageRowAnswer({ organization: { id: 'k', label: null, state: 'unreadable' } })).organization).toEqual({ id: 'k', label: null, state: 'unreadable' });
    expect(toRuntimeModelUsage(codexRowAnswer()).organization).toBeNull();
  });
});
