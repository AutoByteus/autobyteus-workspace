// CRR-011 probe (CR-006): the price of a Grok 2 turn that took a message while it wrote its answer.
// Copy to autobyteus-server-ts/tests/unit/token-usage/pricing/zz-review.test.ts and run it there with vitest.
// Real payload builder, accounting steps, price list and calculator. The usage has the shape of evidence/grok-edge-late.log
// (two model calls, `modelCalls` 1), with a conversation of 120,000 tokens instead of 14,000.
import { it } from 'vitest';
import { buildGrokBuildTurnUsagePayload } from '../../../../src/agent-execution/backends/grok/grok-build-usage.js';
import { createTokenUsageUpdatedPayload } from '../../../../src/agent-execution/domain/agent-run-token-usage.js';
import { TokenUsageComponentBasisResolver } from '../../../../src/token-usage/projections/token-usage-component-basis-resolver.js';
import { TokenUsageSnapshotDeltaNormalizer } from '../../../../src/token-usage/projections/token-usage-snapshot-delta-normalizer.js';
import { TokenCostCalculator } from '../../../../src/token-usage/pricing/token-cost-calculator.js';

const price = async (label: string, prompts: Array<{ input: number; output: number; modelCalls: number }>) => {
  let cost = 0; let calls = 0; const steps: unknown[] = [];
  for (const [i, p] of prompts.entries()) {
    const payload = buildGrokBuildTurnUsagePayload(
      { inputTokens: p.input, outputTokens: p.output, totalTokens: p.input + p.output, cachedReadTokens: 0, modelCalls: p.modelCalls },
      { hasCallUsage: false, turnId: 't', sessionId: 's', model: 'grok-4.7', callOrdinal: 0 } as never, `p${i}`)!;
    // As TokenUsageEventEnrichmentTransformer does it.
    const basis = new TokenUsageComponentBasisResolver().resolve(createTokenUsageUpdatedPayload({ runId: 'r', payload } as never));
    const priced = await new TokenCostCalculator().enrichCost(await new TokenUsageSnapshotDeltaNormalizer().normalizeAccountingDelta(basis));
    cost += priced.estimated_api_total_cost ?? NaN; calls += priced.model_calls_in_total ?? 0; steps.push(priced.selected_pricing_tier_id);
  }
  console.log('REVIEW', JSON.stringify({ label, calls, steps, cost: Number(cost.toFixed(4)) }));
};

it('prices a turn that took a late message', async () => {
  await price('base: the message is a prompt of its own', [{ input: 120_000, output: 500, modelCalls: 1 }, { input: 120_600, output: 500, modelCalls: 1 }]);
  await price('merged tree: one prompt, Grok names 1 call', [{ input: 240_600, output: 1_000, modelCalls: 1 }]);
  await price('the same with the true count', [{ input: 240_600, output: 1_000, modelCalls: 2 }]);
});
