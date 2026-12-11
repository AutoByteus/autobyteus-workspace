import { Message, MessageRole, ToolCallPayload } from '../../llm/utils/messages.js';
import { TRANSCRIPT_FRAME_TEXT } from './compaction-content-builder.js';
import type { CompactionPlanningBudget } from './compaction-planning-budget.js';
import { COMPACTION_SUMMARY_PROMPT } from './compaction-summary-prompt.js';
import {
  calibratedMessagesTokens,
  EstimatedMessageBudgetStrategy,
  type MessageBudgetStrategy,
} from './message-budget-strategy.js';
import type { CompactionPlanShape } from './working-context-compaction-proposal.js';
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

/**
 * Nothing a compaction can do makes the request fit (deterministic for these inputs): even keeping
 * no recent messages the request exceeds the input budget, or one history message alone
 * (`oversizedMessage`, its description) is larger than a summary request can carry.
 */
export class CompactionCannotFitError extends CompactionPlanningError {
  constructor(
    readonly requiredTokens: number,
    readonly inputBudgetTokens: number,
    readonly oversizedMessage: string | null = null,
  ) {
    super('cannot_fit', oversizedMessage
      ? `One history message (${oversizedMessage}) needs ${requiredTokens} tokens, more than a summary request `
        + `within the input budget of ${inputBudgetTokens} tokens can carry.`
      : `The system prompt, tool schemas and current tool step need ${requiredTokens} tokens `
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
   * When the compactable history is larger than one summary request can carry, compacts only its
   * oldest units that fit and keeps the newer ones unchanged (`partial`, SR-005).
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
    let planShape: CompactionPlanShape = mandatoryTokens >= input.planningBudget.postCompactionTargetTokens
      ? 'no_recent'
      : 'normal';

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
    const transcriptCapacity = input.planningBudget.inputBudgetTokens
      - calibratedMessagesTokens(TRANSCRIPT_FRAME_MESSAGES, input.planningBudget)
      - budget.replacementMemoryReserveTokens;
    if (this.sumCosts(partition.compactableUnits, budget.costByUnitId) > transcriptCapacity) {
      const oldest = this.selectOldestPrefix(partition.compactableUnits, budget.costByUnitId, transcriptCapacity);
      if (!oldest.some((unit) => unit.rawTraceIds.length > 0)) {
        const oversized = partition.compactableUnits[oldest.length]!;
        throw new CompactionCannotFitError(
          budget.costByUnitId[oversized.id] ?? 0,
          input.planningBudget.inputBudgetTokens,
          describeUnit(oversized),
        );
      }
      planShape = 'partial';
      retainedRecentUnits = [...partition.compactableUnits.slice(oldest.length), ...retainedRecentUnits];
      partition = this.partition(units, protectedIds, retainedRecentUnits);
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

  /** The oldest units whose summed cost fits `capacity`, in order. */
  private selectOldestPrefix(
    units: WorkingContextMessageUnit[],
    costByUnitId: Record<string, number>,
    capacity: number,
  ): WorkingContextMessageUnit[] {
    const selected: WorkingContextMessageUnit[] = [];
    let remaining = capacity;
    for (const unit of units) {
      const cost = costByUnitId[unit.id] ?? 0;
      if (cost > remaining) break;
      selected.push(unit);
      remaining -= cost;
    }
    return selected;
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

/** The fixed part of a transcript summary request: its system prompt and the frame around the history. */
const TRANSCRIPT_FRAME_MESSAGES = [
  new Message(MessageRole.SYSTEM, { content: COMPACTION_SUMMARY_PROMPT }),
  new Message(MessageRole.USER, { content: TRANSCRIPT_FRAME_TEXT }),
];

const describeUnit = (unit: WorkingContextMessageUnit): string => {
  if (unit.kind === 'compacted_memory') return 'the earlier compaction summary';
  const toolCall = unit.messages.find((message) => message.tool_payload instanceof ToolCallPayload)?.tool_payload;
  if (toolCall instanceof ToolCallPayload) {
    return `the call and result of tool '${toolCall.toolCalls[0]?.name ?? 'unknown'}'`;
  }
  return unit.messages[0]?.role === MessageRole.ASSISTANT ? 'an assistant message' : 'a user message';
};
