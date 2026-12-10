import type { BaseLLM, LLMInvocationOptions } from '../../llm/base.js';
import type { LLMModel } from '../../llm/models.js';
import type { LLMConfig } from '../../llm/utils/llm-config.js';
import { resolveRequestMaxOutputTokens } from '../../llm/utils/max-output-tokens.js';
import { Message, MessageRole } from '../../llm/utils/messages.js';
import type { LlmTokenUsageObservation } from '../../llm/utils/llm-token-usage-observation.js';
import { sanitizeMediaInputMessages } from '../../llm/utils/media-input-sanitizer.js';
import { completionStatusOf } from '../../llm/utils/llm-response-finish.js';
import { CompactionInvocationError, type CompactionExecutionMetadata, type CompactionSummaryMode } from '../../memory/compaction/compaction-execution.js';
import type { ConversationSummaryPort, SummaryAttemptResult, SummaryRequestIdentity } from '../../memory/compaction/conversation-summary-port.js';
import { calibratedMessagesTokens, estimateToolSchemaTokens } from '../../memory/compaction/message-budget-strategy.js';
import type { CompactionPlanningBudget } from '../../memory/compaction/compaction-planning-budget.js';
import type { AgentExternalEventNotifier } from '../events/notifiers.js';
import type { LlmRequestCapacity } from '../token-budget.js';
import { conversationRequestKwargs, conversationRequestOptions } from './conversation-request.js';

/** A known agent output limit below this is raised for summary requests (REQ-009). */
export const SUMMARY_OUTPUT_TOKEN_FLOOR = 16_384;

export type LlmPhaseSummaryPortInput = Readonly<{
  agentId: string;
  llm: BaseLLM;
  /** The exact tool schemas the agent's conversation requests send. */
  tools: ReadonlyArray<Record<string, unknown>>;
  requestCapacity: LlmRequestCapacity | null;
  notifier: AgentExternalEventNotifier | null;
}>;

/** The id of one summary attempt in its execution metadata. */
export const compactionInvocationId = (identity: SummaryRequestIdentity): string =>
  `compaction_${identity.operationId}_${identity.attempt}`;

/**
 * The ceiling `L` of the raised summary output limit, or `null` for no override (REQ-009).
 * Only a known agent limit `R` below the floor is raised, to the floor bounded by the model
 * maximum and a quarter of the context, and never below `R`. An unknown or high limit is kept.
 * Each request then sends `L` fitted to the room its own input leaves (`summaryOutputLimit`).
 */
export const resolveSummaryOutputTokenOverride = (
  model: LLMModel, config: LLMConfig, contextCapacity: number | null,
): number | null => {
  const agentLimit = resolveRequestMaxOutputTokens(model, config);
  if (agentLimit === null || agentLimit >= SUMMARY_OUTPUT_TOKEN_FLOOR) return null;
  const raised = Math.min(SUMMARY_OUTPUT_TOKEN_FLOOR, model.maxOutputTokens ?? SUMMARY_OUTPUT_TOKEN_FLOOR,
    contextCapacity !== null ? Math.floor(contextCapacity / 4) : SUMMARY_OUTPUT_TOKEN_FLOOR);
  return Math.max(agentLimit, raised);
};

/**
 * `ConversationSummaryPort` on the agent's own LLM. The cached request is the agent's conversation
 * request (same sanitized messages, tools, settings and cache scope) plus the instruction. Every
 * attempt is one provider call (`single_attempt`); its usage is reported as an `autobyteus_compaction` usage event.
 */
export class LlmPhaseSummaryPort implements ConversationSummaryPort {
  /** The agent's own resolved output limit `R`. */
  private readonly agentOutputLimit: number | null;
  /** The ceiling `L`, or `null` when there is no override. */
  private readonly outputLimitCeiling: number | null;

  constructor(private readonly input: LlmPhaseSummaryPortInput) {
    this.agentOutputLimit = resolveRequestMaxOutputTokens(input.llm.model, input.llm.config);
    this.outputLimitCeiling = resolveSummaryOutputTokenOverride(input.llm.model, input.llm.config,
      input.requestCapacity?.effectiveContextCapacity ?? null);
  }

  usesCachedSummary(): boolean {
    return this.input.llm.model.compactionSummaryMode === 'cached_conversation';
  }

  /** The cached request is accepted with the agent's own input budget. */
  fitsInputBudget(messages: readonly Message[], extraText: string, budget: CompactionPlanningBudget): boolean {
    const capacity = this.input.requestCapacity;
    return capacity !== null && this.estimateCachedRequest(messages, extraText, budget) <= capacity.inputBudget;
  }

  /** What the cached request sends: the messages and the appended instruction (calibrated), and its tool schemas. */
  private estimateCachedRequest(messages: readonly Message[], instruction: string, budget: CompactionPlanningBudget): number {
    return calibratedMessagesTokens([...messages, new Message(MessageRole.USER, { content: instruction })], budget)
      + estimateToolSchemaTokens(this.input.tools);
  }

  /**
   * The limit one summary request sends (SR-010): `max(R, min(L, context − E − margin))` for an
   * input estimate `E`, unbounded by room when the context is unknown; `null` without an override.
   * An accepted input (`E ≤ inputBudget`) leaves room ≥ R, so input + output stays within
   * `context − margin`, as for the agent's own requests.
   */
  private summaryOutputLimit(estimatedInputTokens: number): number | null {
    const ceiling = this.outputLimitCeiling;
    if (ceiling === null || this.agentOutputLimit === null) return null;
    const capacity = this.input.requestCapacity;
    if (capacity === null || capacity.effectiveContextCapacity === null) return ceiling;
    const room = capacity.effectiveContextCapacity - estimatedInputTokens - capacity.safetyMarginTokens;
    return Math.max(this.agentOutputLimit, Math.min(ceiling, room));
  }

  private withOutputLimit(options: LLMInvocationOptions, estimatedInputTokens: number): LLMInvocationOptions {
    const limit = this.summaryOutputLimit(estimatedInputTokens);
    return limit === null ? options : { ...options, maxOutputTokens: limit };
  }

  async requestCachedSummary(messages: readonly Message[], instruction: string,
    identity: SummaryRequestIdentity, signal: AbortSignal): Promise<SummaryAttemptResult> {
    const sanitized = await sanitizeMediaInputMessages([...messages], this.input.llm.model.multimodalCapabilities);
    return this.send('cached', [...sanitized.outboundMessages, new Message(MessageRole.USER, { content: instruction })],
      conversationRequestKwargs(this.input.tools),
      this.withOutputLimit(conversationRequestOptions({ signal, turnId: identity.executionTurnId, retryMode: 'single_attempt' }),
        this.estimateCachedRequest(messages, instruction, identity.budget)),
      identity, signal);
  }

  async requestTranscriptSummary(systemPrompt: string, content: string,
    identity: SummaryRequestIdentity, signal: AbortSignal): Promise<SummaryAttemptResult> {
    const messages = [
      new Message(MessageRole.SYSTEM, { content: systemPrompt }),
      new Message(MessageRole.USER, { content }),
    ];
    const capacity = this.input.requestCapacity;
    if (!capacity) throw new CompactionInvocationError('input_capacity_unavailable', 'Compactor input capacity is unavailable.');
    // The transcript renders the same history as text: its calibrated estimate is conservative.
    const estimate = calibratedMessagesTokens(messages, identity.budget);
    if (estimate > capacity.inputBudget) {
      throw new CompactionInvocationError('input_budget_exceeded', 'Selected compaction history exceeds the compactor input budget.');
    }
    return this.send('transcript', messages, {},
      this.withOutputLimit({ signal, turnId: identity.executionTurnId, retryMode: 'single_attempt' }, estimate), identity, signal);
  }

  private async send(mode: CompactionSummaryMode, messages: Message[], kwargs: Record<string, unknown>,
    options: LLMInvocationOptions, identity: SummaryRequestIdentity, signal: AbortSignal): Promise<SummaryAttemptResult> {
    const { llm } = this.input;
    let metadata: CompactionExecutionMetadata = {
      mode, modelIdentifier: llm.model.modelIdentifier, provider: String(llm.model.provider),
      invocationId: compactionInvocationId(identity), completionStatus: 'unknown', completionReason: null, usage: null,
    };
    try {
      let content = '';
      let hasToolCalls = false;
      for await (const chunk of llm.streamMessages(messages, kwargs, options)) {
        signal.throwIfAborted();
        if (chunk.content) content += chunk.content;
        if (chunk.tool_calls?.length) hasToolCalls = true;
        if (chunk.is_complete) {
          if (chunk.usage) metadata = { ...metadata, usage: chunk.usage };
          if (chunk.finish) {
            metadata = { ...metadata, completionStatus: completionStatusOf(chunk.finish), completionReason: chunk.finish.providerReason };
          }
        }
      }
      if (metadata.usage) this.reportUsage(metadata.usage, identity);
      return { content, hasToolCalls, metadata };
    } catch (error) {
      throw new CompactionInvocationError(signal.aborted ? 'cancelled' : (error as { code?: string })?.code ?? 'generation_failure',
        error instanceof Error ? error.message : String(error), metadata, error);
    }
  }

  private reportUsage(usage: LlmTokenUsageObservation, identity: SummaryRequestIdentity): void {
    const llmCallId = `${identity.executionTurnId}:compaction:${identity.operationId}:${identity.attempt}`;
    try {
      this.input.notifier?.notifyAgentTokenUsageUpdated({
        usage,
        turn_id: identity.executionTurnId,
        llm_call_id: llmCallId,
        runtime_kind: 'autobyteus',
        ingestion_kind: 'autobyteus_compaction',
        idempotency_key: `${this.input.agentId}:${llmCallId}`,
        // The context-fill reading stays with the agent's own requests.
        latest_prompt_tokens: null,
        effective_context_window_tokens: this.input.requestCapacity?.effectiveContextCapacity ?? null,
        context_window_usage_percent: null,
      });
    } catch { /* Metering never alters the attempt outcome. */ }
  }
}
