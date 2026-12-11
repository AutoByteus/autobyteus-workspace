import type { Message } from '../../llm/utils/messages.js';
import { ToolCallPayload, ToolResultPayload } from '../../llm/utils/messages.js';
import { formatToCleanString } from '../../utils/llm-output-formatter.js';
import type { CompactionPlanningBudget, CompactionRequestEstimate } from './compaction-planning-budget.js';
import type { WorkingContextMessageUnit } from './working-context-message-unit.js';

/** The estimate of one image in a request (an image costs far more than its URL text). */
export const IMAGE_ESTIMATE_TOKENS = 1_600;

export type MessageBudgetStrategyInput = {
  units: WorkingContextMessageUnit[];
  protectedSuffixUnits: WorkingContextMessageUnit[];
  planningBudget: CompactionPlanningBudget;
};

export type MessageBudgetStrategyResult = {
  /** Calibrated cost of each unit, in tokens consistent with the provider's last observed count. */
  costByUnitId: Record<string, number>;
  estimatedCurrentWorkingContextTokens: number;
  calibrationScale: number;
  requestOverheadTokens: number;
  requiredSystemTokens: number;
  protectedSuffixTokens: number;
  replacementMemoryReserveTokens: number;
  recentSuffixBudgetTokens: number;
};

export interface MessageBudgetStrategy {
  calculate(input: MessageBudgetStrategyInput): MessageBudgetStrategyResult;
}

/**
 * The one request-size estimate. A character estimate (chars/4 + 12 per message, images at
 * `IMAGE_ESTIMATE_TOKENS`) is scaled to the provider's last observed count (`calibrationScale`),
 * so content a compaction can remove is never counted as fixed overhead. Only the request's tool
 * schemas (`requestOverheadTokens`) are fixed.
 */
export class EstimatedMessageBudgetStrategy implements MessageBudgetStrategy {
  calculate(input: MessageBudgetStrategyInput): MessageBudgetStrategyResult {
    const budget = input.planningBudget;
    const scale = calibrationScale(budget);
    const costByUnitId: Record<string, number> = {};
    for (const unit of input.units) costByUnitId[unit.id] = Math.ceil(scale * estimateUnitTokens(unit));
    const requiredSystemTokens = sumUnitCosts(input.units.filter(({ kind }) => kind === 'system'), costByUnitId);
    const protectedSuffixTokens = sumUnitCosts(input.protectedSuffixUnits, costByUnitId);
    const mandatoryTokens = requiredSystemTokens + protectedSuffixTokens
      + budget.requestOverheadTokens + budget.replacementMemoryReserveTokens;
    return {
      costByUnitId,
      estimatedCurrentWorkingContextTokens: sumUnitCosts(input.units, costByUnitId),
      calibrationScale: scale,
      requestOverheadTokens: budget.requestOverheadTokens,
      requiredSystemTokens,
      protectedSuffixTokens,
      replacementMemoryReserveTokens: budget.replacementMemoryReserveTokens,
      recentSuffixBudgetTokens: Math.max(0, budget.postCompactionTargetTokens - mandatoryTokens),
    };
  }
}

/**
 * `max(1, (observed − requestOverhead) / observedMessageEstimate)` from the latest observation:
 * how many provider tokens one estimated token of the request's messages cost.
 */
export const calibrationScale = (budget: CompactionPlanningBudget): number => {
  if (budget.observedMessageEstimateTokens <= 0) return 1;
  return Math.max(1, (budget.observedPromptTokens - budget.requestOverheadTokens) / budget.observedMessageEstimateTokens);
};

/** The calibrated size of `messages` alone (no tool schemas). */
export const calibratedMessagesTokens = (messages: readonly Message[], budget: CompactionPlanningBudget): number =>
  Math.ceil(calibrationScale(budget) * estimateMessagesTokens(messages));

/**
 * The projected size of a request: its tool-schema overhead plus its messages' estimate, calibrated
 * by `budget` (the latest observation; scale 1 before the first one). The one place this formula lives.
 */
export const projectRequestTokens = (estimate: CompactionRequestEstimate, budget: CompactionPlanningBudget | null): number =>
  estimate.requestOverheadTokens + Math.ceil((budget ? calibrationScale(budget) : 1) * estimate.messageEstimateTokens);

export const estimateToolSchemaTokens = (tools: ReadonlyArray<Record<string, unknown>>): number =>
  tools.length ? Math.ceil(JSON.stringify(tools).length / 4) : 0;

export const estimateUnitTokens = (unit: WorkingContextMessageUnit): number =>
  estimateMessagesTokens(unit.messages);

export const estimateMessagesTokens = (messages: readonly Message[]): number =>
  messages.reduce((sum, message) => sum + estimateMessageTokens(message), 0);

const estimateMessageTokens = (message: Message): number => {
  const parts: string[] = [message.role];
  if (message.content) parts.push(message.content);
  if (message.reasoning_content) parts.push(message.reasoning_content);
  if (message.tool_payload instanceof ToolCallPayload) {
    parts.push(formatToCleanString(message.tool_payload.toolCalls));
  }
  if (message.tool_payload instanceof ToolResultPayload) {
    parts.push(formatToCleanString({
      toolName: message.tool_payload.toolName,
      toolResult: message.tool_payload.toolResult,
      toolError: message.tool_payload.toolError,
    }));
  }
  parts.push(...message.audio_urls, ...message.video_urls);
  return Math.max(16, Math.ceil(parts.join('\n').length / 4) + 12)
    + message.image_urls.length * IMAGE_ESTIMATE_TOKENS;
};

const sumUnitCosts = (
  units: readonly WorkingContextMessageUnit[],
  costByUnitId: Record<string, number>,
): number => units.reduce((sum, unit) => sum + (costByUnitId[unit.id] ?? 0), 0);
