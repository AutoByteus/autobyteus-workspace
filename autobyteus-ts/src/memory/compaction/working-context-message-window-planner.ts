import type { Message } from '../../llm/utils/messages.js';
import type { CompactionPlanningBudget } from './compaction-planning-budget.js';
import {
  EstimatedMessageBudgetStrategy,
  type MessageBudgetStrategy,
} from './message-budget-strategy.js';
import { WorkingContextMessageUnitBuilder } from './working-context-message-unit-builder.js';
import type {
  MessageCompactionPlan,
  WorkingContextMessageUnit,
} from './working-context-message-unit.js';

export type CompactionPlanningFailureCode = 'cannot_fit' | 'no_compactable_prefix';

export class CompactionPlanningError extends Error {
  constructor(readonly code: CompactionPlanningFailureCode, message: string) {
    super(message);
    this.name = 'CompactionPlanningError';
  }
}

/** Even keeping no recent messages, the request cannot fit the input budget (deterministic for these inputs). */
export class CompactionCannotFitError extends CompactionPlanningError {
  constructor(readonly requiredTokens: number, readonly inputBudgetTokens: number) {
    super('cannot_fit', `The system prompt, tool schemas and current tool step need ${requiredTokens} tokens `
      + `with the summary reserve, which does not fit the input budget of ${inputBudgetTokens} tokens.`);
    this.name = 'CompactionCannotFitError';
  }
}

export type WorkingContextMessageWindowPlannerInput = {
  messages: Message[];
  planningBudget: CompactionPlanningBudget;
};

export class WorkingContextMessageWindowPlanner {
  constructor(
    private readonly unitBuilder: WorkingContextMessageUnitBuilder = new WorkingContextMessageUnitBuilder(),
    private readonly budgetStrategy: MessageBudgetStrategy = new EstimatedMessageBudgetStrategy(),
  ) {}

  /**
   * Plans against calibrated costs. When the system prompt, the current tool step, the tool
   * schemas and the summary reserve leave no room under the target, plans again keeping no recent
   * messages (`no_recent`); when they do not even fit the input budget, fails with `cannot_fit`.
   */
  plan(input: WorkingContextMessageWindowPlannerInput): MessageCompactionPlan {
    const units = this.unitBuilder.build(input.messages);
    const protectedSuffixUnits = this.resolveProtectedSuffixUnits(units);
    const budget = this.budgetStrategy.calculate({
      units,
      protectedSuffixUnits,
      planningBudget: input.planningBudget,
    });
    const mandatoryTokens = budget.requiredSystemTokens
      + budget.protectedSuffixTokens
      + budget.requestOverheadTokens
      + budget.replacementMemoryReserveTokens;
    if (mandatoryTokens >= input.planningBudget.inputBudgetTokens) {
      throw new CompactionCannotFitError(mandatoryTokens, input.planningBudget.inputBudgetTokens);
    }
    const planShape = mandatoryTokens >= input.planningBudget.postCompactionTargetTokens ? 'no_recent' : 'normal';

    const protectedIds = new Set(protectedSuffixUnits.map((unit) => unit.id));
    const retainedCandidateUnits = units.filter((unit) =>
      unit.kind !== 'system'
      && unit.kind !== 'compacted_memory'
      && !protectedIds.has(unit.id)
    );
    let retainedRecentUnits = planShape === 'no_recent' ? [] : this.selectRecentSuffix(
      retainedCandidateUnits,
      budget.costByUnitId,
      budget.recentSuffixBudgetTokens,
    );
    let partition = this.partition(units, protectedIds, retainedRecentUnits);
    while (
      !partition.compactableUnits.some((unit) => unit.rawTraceIds.length > 0)
      && retainedRecentUnits.length > 0
    ) {
      retainedRecentUnits = retainedRecentUnits.slice(1);
      partition = this.partition(units, protectedIds, retainedRecentUnits);
    }
    if (!partition.compactableUnits.some((unit) => unit.rawTraceIds.length > 0)) {
      throw new CompactionPlanningError(
        'no_compactable_prefix',
        'No settled natural working-context prefix with new raw traces can be compacted.',
      );
    }

    const retainedRecentTokens = this.sumCosts(retainedRecentUnits, budget.costByUnitId);
    const estimatedPlannedPromptTokens = mandatoryTokens + retainedRecentTokens;
    return {
      units,
      compactableUnits: partition.compactableUnits,
      retainedUnits: partition.retainedUnits,
      protectedSuffixUnits,
      retainedMessages: partition.retainedUnits.flatMap((unit) => unit.messages),
      rawTraceIdsToArchive: [
        ...new Set(partition.compactableUnits.flatMap((unit) => unit.rawTraceIds)),
      ],
      estimatedRetainedTokens: this.sumCosts(partition.retainedUnits, budget.costByUnitId),
      estimatedCompactedTokens: this.sumCosts(partition.compactableUnits, budget.costByUnitId),
      budgetAssessment: {
        planningBudget: input.planningBudget,
        planShape,
        calibrationScale: budget.calibrationScale,
        estimatedCurrentWorkingContextTokens: budget.estimatedCurrentWorkingContextTokens,
        requestOverheadTokens: budget.requestOverheadTokens,
        requiredSystemTokens: budget.requiredSystemTokens,
        protectedSuffixTokens: budget.protectedSuffixTokens,
        replacementMemoryReserveTokens: budget.replacementMemoryReserveTokens,
        retainedRecentTokens,
        estimatedPlannedPromptTokens,
        estimatedFinalizedContextTokens: null,
      },
    };
  }

  private resolveProtectedSuffixUnits(units: WorkingContextMessageUnit[]): WorkingContextMessageUnit[] {
    const lastUnit = units[units.length - 1];
    return lastUnit?.kind === 'tool_protocol_group' ? [lastUnit] : [];
  }

  private selectRecentSuffix(
    candidates: WorkingContextMessageUnit[],
    costByUnitId: Record<string, number>,
    requestedBudgetTokens: number,
  ): WorkingContextMessageUnit[] {
    const retained: WorkingContextMessageUnit[] = [];
    let remainingBudget = Math.max(0, requestedBudgetTokens);
    for (let index = candidates.length - 1; index >= 0; index -= 1) {
      const unit = candidates[index]!;
      const cost = costByUnitId[unit.id] ?? 0;
      if (cost > remainingBudget) break;
      retained.unshift(unit);
      remainingBudget -= cost;
    }
    return retained;
  }

  private partition(
    units: WorkingContextMessageUnit[],
    protectedIds: Set<string>,
    retainedRecentUnits: WorkingContextMessageUnit[],
  ): { compactableUnits: WorkingContextMessageUnit[]; retainedUnits: WorkingContextMessageUnit[] } {
    const retainedIds = new Set([
      ...retainedRecentUnits.map((unit) => unit.id),
      ...protectedIds,
    ]);
    return {
      compactableUnits: units.filter((unit) =>
        unit.kind !== 'system'
        && !protectedIds.has(unit.id)
        && !retainedIds.has(unit.id)),
      retainedUnits: units.filter((unit) => retainedIds.has(unit.id)),
    };
  }

  private sumCosts(units: WorkingContextMessageUnit[], costByUnitId: Record<string, number>): number {
    return units.reduce((sum, unit) => sum + (costByUnitId[unit.id] ?? 0), 0);
  }
}
