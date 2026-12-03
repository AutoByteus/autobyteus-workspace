import { parseTeamStreamServerMessage, type TeamStreamServerMessage } from "@autobyteus/team-stream-contracts";
import type { TeamAgentEvent, TeamTokenUsageDetails } from "../../agent-team-execution/domain/team-agent-event.js";
import type { TeamAgentExecutionBinding } from "../../agent-team-execution/domain/team-agent-execution-binding.js";
import { projectLiveTeamAgentStatusMessage } from "./team-agent-status-websocket-projector.js";

const tokenPayload = (change_sequence: number, agent_run_id: string, details: TeamTokenUsageDetails) => ({
  change_sequence,
  agent_run_id,
  usage_event_id: details.usageEventId,
  idempotency_key: details.idempotencyKey,
  observed_at: details.observedAt,
  turn_id: details.turnId,
  llm_call_id: details.llmCallId,
  model_provider: details.modelProvider,
  model_identifier: details.modelIdentifier,
  model_value: details.modelValue,
  usage_scope: details.usageScope,
  input_token_semantic: details.inputTokenSemantic,
  standard_input_tokens: details.standardInputTokens,
  cache_miss_input_tokens: details.cacheMissInputTokens,
  cache_read_input_tokens: details.cacheReadInputTokens,
  cache_creation_input_tokens: details.cacheCreationInputTokens,
  cache_creation_5m_input_tokens: details.cacheCreation5mInputTokens,
  cache_creation_1h_input_tokens: details.cacheCreation1hInputTokens,
  cache_state: details.cacheState,
  reasoning_output_tokens: details.reasoningOutputTokens,
  billable_output_tokens: details.billableOutputTokens,
  meter_delta_input_tokens: details.meterDeltaInputTokens,
  meter_delta_output_tokens: details.meterDeltaOutputTokens,
  meter_delta_total_tokens: details.meterDeltaTotalTokens,
  input_price_per_million: details.inputPricePerMillion,
  output_price_per_million: details.outputPricePerMillion,
  cached_input_read_price_per_million: details.cachedInputReadPricePerMillion,
  cached_input_write_price_per_million: details.cachedInputWritePricePerMillion,
  cached_input_write_5m_price_per_million: details.cachedInputWrite5mPricePerMillion,
  cached_input_write_1h_price_per_million: details.cachedInputWrite1hPricePerMillion,
  estimated_api_input_cost: details.estimatedApiInputCost,
  estimated_api_standard_input_cost: details.estimatedApiStandardInputCost,
  estimated_api_cache_read_input_cost: details.estimatedApiCacheReadInputCost,
  estimated_api_cache_creation_input_cost: details.estimatedApiCacheCreationInputCost,
  estimated_api_cache_creation_5m_input_cost: details.estimatedApiCacheCreation5mInputCost,
  estimated_api_cache_creation_1h_input_cost: details.estimatedApiCacheCreation1hInputCost,
  estimated_api_output_cost: details.estimatedApiOutputCost,
  estimated_api_reasoning_output_cost: details.estimatedApiReasoningOutputCost,
  estimated_api_total_cost: details.estimatedApiTotalCost,
  currency: details.currency,
  api_cost_status: details.apiCostStatus,
  missing_price_dimensions: [...details.missingPriceDimensions],
  pricing_policy_key: details.pricingPolicyKey,
  selected_pricing_tier_id: details.selectedPricingTierId,
  latest_prompt_tokens: details.latestPromptTokens,
  effective_context_window_tokens: details.effectiveContextWindowTokens,
  context_window_usage_percent: details.contextWindowUsagePercent,
  context_compaction_threshold_tokens: details.contextCompactionThresholdTokens,
  reports_model_call: details.reportsModelCall,
  output_throughput: details.outputThroughput,
  run_summary_after_event: details.runSummaryAfterEvent,
  quality_flags: [...details.qualityFlags],
});

/**
 * A member's frame on its Team's view: its status or its token usage (autobyteus-688 C-6). The view numbers no other
 * member event (`isTeamRunViewEvent`): its conversation is its own stream's.
 */
export const projectTeamAgentEventMessage = (
  execution: TeamAgentExecutionBinding,
  event: TeamAgentEvent,
  changeSequence: number,
): TeamStreamServerMessage => {
  switch (event.eventType) {
    case "AGENT_STATUS": return projectLiveTeamAgentStatusMessage({ execution, details: event.details, statusHint: event.statusHint }, changeSequence);
    case "TOKEN_USAGE_UPDATED": return parseTeamStreamServerMessage({ type: event.eventType, payload: tokenPayload(changeSequence, execution.agentRunId, event.details) });
    default: throw new Error(`A member's ${event.eventType} is not a Team view frame: its own stream sends it.`);
  }
};
