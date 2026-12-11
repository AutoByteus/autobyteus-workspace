import { resolveCompactionPlanningBudget } from '../../src/memory/compaction/compaction-planning-budget.js';

/** A planning budget whose calibration scale is 1 (no observation yet): estimates are used as they are. */
export const UNCALIBRATED_BUDGET = resolveCompactionPlanningBudget(
  { inputBudget: 1, triggerThresholdTokens: 1 }, 0, { messageEstimateTokens: 0, requestOverheadTokens: 0 });
