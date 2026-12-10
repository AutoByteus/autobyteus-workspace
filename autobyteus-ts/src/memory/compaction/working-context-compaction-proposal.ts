import type { Message } from '../../llm/utils/messages.js';
import type { WorkingContext } from '../working-context.js';
import type { CompactionPlanningBudget } from './compaction-planning-budget.js';

/**
 * `normal`: the plan keeps a recent suffix within the post-compaction target. `no_recent`: the
 * target is out of reach, so only the system prompt and the current tool step stay; the result
 * must still fit the input budget. `partial`: the history is larger than one summary request can
 * carry, so only its oldest units are compacted; the result must be smaller than before.
 */
export type CompactionPlanShape = 'normal' | 'no_recent' | 'partial';

export type CompactionBudgetAssessment = Readonly<{
  planningBudget: CompactionPlanningBudget;
  planShape: CompactionPlanShape;
  calibrationScale: number;
  estimatedCurrentWorkingContextTokens: number;
  requestOverheadTokens: number;
  requiredSystemTokens: number;
  protectedSuffixTokens: number;
  replacementMemoryReserveTokens: number;
  retainedRecentTokens: number;
  estimatedPlannedPromptTokens: number;
  estimatedFinalizedContextTokens: number | null;
}>;

export type WorkingContextCompactionProposal = {
  selectedNewRawTraceIds: string[];
  retainedMessages: Message[];
  summary: string;
  budgetAssessment: CompactionBudgetAssessment;
};

export type AcceptedWorkingContextCompaction = {
  compactionId: string;
  baselineFingerprint: string;
  selectedNewRawTraceIds: string[];
  finalizedContext: WorkingContext;
  budgetAssessment: CompactionBudgetAssessment;
};
