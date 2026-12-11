import { describe, expect, it } from 'vitest';
import { resolveCompactionPlanningBudget } from '../../../src/memory/compaction/compaction-planning-budget.js';
import { calibrationScale, projectRequestTokens } from '../../../src/memory/compaction/message-budget-strategy.js';

/** `projectRequestTokens` is the one place the request-size projection is written (DS-001). */
describe('projectRequestTokens', () => {
  const estimate = { messageEstimateTokens: 1_001, requestOverheadTokens: 300 };

  it('before the first observation, adds the overhead to the messages\' estimate (scale 1)', () => {
    expect(projectRequestTokens(estimate, null)).toBe(1_301);
  });

  it('calibrates the messages, not the overhead, by the latest observation', () => {
    // Observed 2,800 for a request of 300 overhead and 1,000 estimated message tokens: scale 2.5.
    const budget = resolveCompactionPlanningBudget(
      { inputBudget: 100_000, triggerThresholdTokens: 80_000 }, 2_800, { messageEstimateTokens: 1_000, requestOverheadTokens: 300 });
    expect(calibrationScale(budget)).toBe(2.5);
    expect(projectRequestTokens(estimate, budget)).toBe(300 + Math.ceil(2.5 * 1_001));
  });

  it('never scales below 1', () => {
    const budget = resolveCompactionPlanningBudget(
      { inputBudget: 100_000, triggerThresholdTokens: 80_000 }, 500, { messageEstimateTokens: 1_000, requestOverheadTokens: 300 });
    expect(projectRequestTokens(estimate, budget)).toBe(1_301);
  });
});
