import { CompleteResponse, type ChunkResponse } from '../../llm/utils/response-types.js';
import type { LlmRequestCapacity } from '../token-budget.js';
import { BaseLLM } from '../../llm/base.js';
import { LlmResponseStreamCollector } from './llm-response-stream-collector.js';
import {
  LLMRequestAssembler, toWorkingContextUserMessage, type AcceptedRequestInput, type RequestPackage,
} from '../llm-request-assembler.js';
import { CompactionRuntimeSettingsResolver } from '../../memory/compaction/compaction-runtime-settings.js';
import { isAgentInterruptionError } from '../interruption/agent-interruption.js';
import { LlmCallCompaction } from './llm-phase-compaction.js';
import { conversationRequestKwargs, conversationRequestOptions } from './conversation-request.js';
import { resolveLlmRequestCapacity } from '../token-budget.js';
import type { AgentContext } from '../context/agent-context.js';
import type { AgentTurn } from '../agent-turn.js';
import { AgentInputPipeline, type AgentInputPipelineResult } from '../pipelines/agent-input-pipeline.js';
import { buildLLMUserMessage } from '../message/multimodal-message-builder.js';
import type { AgentExternalEventNotifier } from '../events/notifiers.js';
import type { ToolInvocation } from '../tool-invocation.js';
import type { LlmTokenUsageObservation } from '../../llm/utils/llm-token-usage-observation.js';
import { MissingApiKeyError } from '../../secrets/provider-api-key-error.js';
import { extractProviderErrorEvidence } from '../../llm/errors/provider-error.js';
import { classifyContextLengthRefusal } from '../../llm/errors/context-length-refusal.js';
import { isPrefixBoundReasoningRefusal } from '../../llm/errors/prefix-bound-reasoning-refusal.js';
import type { LlmResponseFinish } from '../../llm/utils/llm-response-finish.js';
import { resolveRequestMaxOutputTokens } from '../../llm/utils/max-output-tokens.js';
import { OUTPUT_LIMIT_DISCARDED_TOOL_CALL_ERROR } from './output-limit-recovery.js';
import { LlmCallTiming } from './llm-call-throughput.js';
import { estimateMessagesTokens, estimateToolSchemaTokens } from '../../memory/compaction/message-budget-strategy.js';
import type { CompactionRequestEstimate } from '../../memory/compaction/compaction-planning-budget.js';
import type { PendingCompactionOutcome } from '../../memory/compaction/pending-compaction-executor.js';
import { compactionCannotFitMessage } from './turn-failure-messages.js';
import type { LlmPhaseOutcome } from './llm-phase-outcome.js';

/** Content-filter and context-window stops throw a coded error; no tool runs. `settleFailed` takes the context-window one as a size refusal (DS-005). */
const buildResponseStopError = (finish: LlmResponseFinish): Error => {
  const providerReason = finish.providerReason ? ` (provider reason: ${finish.providerReason})` : '';
  return finish.reason === 'context_window_exceeded'
    ? Object.assign(new Error(`The response stopped: the request exceeded the model's context window${providerReason}.`), { code: 'LLM_CONTEXT_WINDOW_EXCEEDED' })
    : Object.assign(new Error(`The model refused, or a content filter stopped, the response${providerReason}. No tool was run.`), { code: 'LLM_RESPONSE_REFUSED' });
};

/** What a request carried, by the one request-size estimate: the calibration of its observation. */
const requestEstimateOf = (request: RequestPackage): CompactionRequestEstimate => ({
  messageEstimateTokens: estimateMessagesTokens(request.outboundMessages),
  requestOverheadTokens: estimateToolSchemaTokens(request.tools),
});

const resolveLatestPromptTokens = (usage: LlmTokenUsageObservation): number | null => {
  if (usage.input_tokens === null) return null;
  if (usage.input_token_semantic === 'base_excludes_cache') {
    return usage.input_tokens +
      (usage.cache_read_input_tokens ?? 0) +
      (usage.cache_creation_input_tokens ?? 0);
  }
  return usage.input_tokens;
};

const percentOf = (numerator: number | null, denominator: number | null | undefined): number | null => {
  if (numerator === null || !denominator || denominator <= 0) return null;
  return (numerator / denominator) * 100;
};

/** One LLM call (one request attempt): what every step of the call needs. */
type LlmCall = {
  agentId: string;
  context: AgentContext;
  turn: AgentTurn;
  notifier: AgentExternalEventNotifier | null;
  llm: BaseLLM;
  memoryManager: NonNullable<AgentContext['state']['memoryManager']>;
  callSequence: number;
  callId: string;
  requestCapacity: LlmRequestCapacity | null;
  toolCallsEnabled: boolean;
  /** The request carries `search_tools`/`call_tool`: a `call_tool` call becomes the real tool's invocation. */
  toolSearchEnabled: boolean;
  toolSchemas: Array<Record<string, unknown>>;
  compaction: LlmCallCompaction | null;
  assembler: LLMRequestAssembler;
  systemPrompt: string | null;
  /** The request's recovery snapshot was committed or restored. */
  recoverySettled: boolean;
  /** The call's output-speed timing: started with the stream, fed every chunk. */
  timing: LlmCallTiming;
};

type LlmCallSettlement =
  | { kind: 'completed'; response: CompleteResponse; toolInvocations: ToolInvocation[] }
  | { kind: 'output_limited'; response: CompleteResponse; truncatedToolNames: string[] };

/**
 * Owns one LLM call: request preparation, starting the stream, settling the call's recovery
 * snapshot (commit or rollback), memory ingestion and token usage per outcome, finish
 * classification and the outcome. Stream consumption and segments belong to
 * `LlmResponseStreamCollector`; the call's automatic compaction to `LlmCallCompaction`.
 */
export class LlmPhase {
  private readonly inputPipeline = new AgentInputPipeline();

  async run(
    input: AgentInputPipelineResult,
    context: AgentContext,
    turn: AgentTurn,
    notifier: AgentExternalEventNotifier | null
  ): Promise<LlmPhaseOutcome> {
    const call = this.beginCall(context, turn, notifier);
    const boundary = await this.runRequestBoundary(call, input);
    if ('outcome' in boundary) return boundary.outcome;
    const { request } = boundary;

    const collector = new LlmResponseStreamCollector({
      turnId: turn.turnId, notifier, toolCallsEnabled: call.toolCallsEnabled, toolSearchEnabled: call.toolSearchEnabled,
    });
    let settlement: LlmCallSettlement;
    try {
      await collector.consume(this.startStream(call, request), turn.executionScope, (chunk) => call.timing.observeChunk(chunk));
      settlement = this.settle(call, request, collector);
    } catch (error) {
      if (isAgentInterruptionError(error)) {
        this.settleInterrupted(call, request, collector, error.reason);
        throw error;
      }
      return this.settleFailed(call, request, collector, error);
    }
    return this.finishCall(call, request, collector, settlement);
  }

  private beginCall(context: AgentContext, turn: AgentTurn, notifier: AgentExternalEventNotifier | null): LlmCall {
    const agentId = context.agentId;
    const llm = context.state.llmInstance as BaseLLM | null;
    if (!llm) {
      const errorMessage = `Agent '${agentId}' requires an initialized LLM instance.`;
      notifier?.notifyAgentErrorOutputGeneration({
        code: 'LLM_NOT_INITIALIZED',
        message: errorMessage,
        classification: { scope: 'turn', effect: 'diagnostic', turnId: turn.turnId }
      });
      throw new Error(errorMessage);
    }
    const memoryManager = context.state.memoryManager;
    if (!memoryManager) {
      throw new Error(`Agent '${agentId}' requires a memory manager to assemble LLM requests.`);
    }

    const runtimeSettingsResolver = new CompactionRuntimeSettingsResolver();
    const runtimeSettings = runtimeSettingsResolver.resolve();
    const automaticCompaction = memoryManager.getAutomaticCompactionConfiguration();
    const requestCapacity = resolveLlmRequestCapacity(
      llm.model,
      llm.config,
      runtimeSettings,
      automaticCompaction.kind === 'enabled'
        ? automaticCompaction.policy.safetyMarginTokens
        : undefined,
    );
    const toolSearch = context.toolSearch;
    const toolInstances = context.toolInstances;
    const toolCallsEnabled = Object.keys(toolInstances).length > 0;
    const toolSchemas = toolCallsEnabled
      ? toolSearch.requestToolSchemas(toolInstances, llm.model?.provider ?? null)
      : [];
    const compaction = automaticCompaction.kind === 'enabled'
      ? LlmCallCompaction.create({
          automaticCompaction,
          agentId,
          context,
          memoryManager,
          llm,
          toolSchemas,
          requestCapacity,
          runtimeSettingsResolver,
          runtimeSettings,
          notifier,
        })
      : null;
    const assembler = new LLMRequestAssembler(memoryManager, llm.model);
    const callSequence = turn.nextLlmCallSequence();
    return {
      agentId,
      context,
      turn,
      notifier,
      llm,
      memoryManager,
      callSequence,
      callId: `${turn.turnId}:llm:${callSequence}`,
      requestCapacity,
      toolCallsEnabled,
      toolSearchEnabled: toolSearch.enabled,
      toolSchemas,
      compaction,
      assembler,
      systemPrompt: context.state.processedSystemPrompt ?? llm.config.systemMessage ?? null,
      recoverySettled: false,
      timing: new LlmCallTiming(),
    };
  }

  /**
   * The request boundary (DS-002), in its fixed order: settle the prefix, run the compaction step,
   * then take the waiting inputs, append everything the request carries and render it. Returns the
   * request, or the call's outcome when the compaction step holds or ends the turn.
   */
  private async runRequestBoundary(
    call: LlmCall,
    input: AgentInputPipelineResult,
  ): Promise<{ request: RequestPackage } | { outcome: LlmPhaseOutcome }> {
    const { turn, assembler } = call;
    const scope = turn.executionScope;
    scope.throwIfAborted({ kind: 'llm_request_assembly' });
    assembler.prepareForRequest(call.toolSchemas, call.systemPrompt);
    if (call.compaction) {
      const nextMessages = call.memoryManager.getWorkingContextMessages();
      if (input.llmUserMessage) nextMessages.push(toWorkingContextUserMessage(input.llmUserMessage));
      // The inputs waiting in the intake join this request: the projection counts them.
      for (const event of turn.inputIntake.peek()) {
        nextMessages.push(toWorkingContextUserMessage(buildLLMUserMessage(event.agentInputUserMessage)));
      }
      const outcome = await call.compaction.executeBeforeRequest({
        turnId: turn.turnId, scope, nextMessages, requestTools: call.toolSchemas,
      });
      const ended = this.applyCompactionOutcome(call, outcome);
      if (ended) return { outcome: ended };
    }
    return { request: await this.takeInputsAndAssemble(call, input) };
  }

  /**
   * DS-002 steps 3-4, one section that is not abortable (a Stop takes effect when the stream
   * starts): take the waiting inputs, process each, append everything the request carries. Each
   * taken offer is settled in `finally`: taken once memory recorded its trace, else refused. An
   * input memory did not record is not sent, so a refused offer was never the turn's.
   */
  private async takeInputsAndAssemble(call: LlmCall, input: AgentInputPipelineResult): Promise<RequestPackage> {
    const { turn } = call;
    const claimed = turn.inputIntake.take();
    turn.foregroundCommands.messagesTaken();
    try {
      const inputs: AcceptedRequestInput[] = input.llmUserMessage
        ? [{ message: input.llmUserMessage, rawTraceIds: input.inputRawTraceIds }]
        : [];
      for (const entry of claimed) {
        const taken = await this.inputPipeline.processInTurnInput(entry.event, call.context, turn, call.notifier);
        if (taken.llmUserMessage && taken.inputRawTraceIds) {
          inputs.push({ message: taken.llmUserMessage, rawTraceIds: taken.inputRawTraceIds });
        }
      }
      return await call.assembler.assembleRequest(inputs, { turnId: turn.turnId, requestId: call.callId }, call.toolSchemas);
    } finally {
      for (const entry of claimed) turn.inputIntake.settleClaimed(entry);
    }
  }

  /** DS-004 at a boundary: a failure the turn survives is reported; a held or infeasible one ends the call. */
  private applyCompactionOutcome(call: LlmCall, outcome: PendingCompactionOutcome): LlmPhaseOutcome | null {
    const turnId = call.turn.turnId;
    const report = (code: string, message: string) => call.notifier?.notifyAgentErrorOutputGeneration({
      code, message, classification: { scope: 'turn', effect: 'diagnostic', turnId },
    });
    switch (outcome.kind) {
      case 'compacted':
      case 'not_due':
        return null;
      case 'failed_continue':
        report('LLM_COMPACTION_FAILED', outcome.message);
        return null;
      case 'held':
        report('LLM_REQUEST_PREPARATION_FAILED', outcome.message);
        return { kind: 'compaction_blocked' };
      case 'cannot_fit': {
        const message = compactionCannotFitMessage(outcome);
        report('LLM_COMPACTION_CANNOT_FIT', message);
        return { kind: 'final', isError: true, response: new CompleteResponse({ content: message, usage: null }) };
      }
    }
  }

  /** Starts the provider stream with the shared conversation-request definition (CON-001). */
  private startStream(call: LlmCall, request: RequestPackage): AsyncIterable<ChunkResponse> {
    const scope = call.turn.executionScope;
    scope.throwIfAborted({ kind: 'llm_request_assembly' });
    scope.throwIfAborted({ kind: 'llm_stream_start' });
    call.timing.start();
    return call.llm.streamMessages(
      request.outboundMessages,
      conversationRequestKwargs(request.tools),
      conversationRequestOptions({ signal: scope.signal, turnId: call.turn.turnId }),
    ) as AsyncIterable<ChunkResponse>;
  }

  /** Classifies the finish of a fully consumed stream and settles the call. */
  private settle(call: LlmCall, request: RequestPackage, collector: LlmResponseStreamCollector): LlmCallSettlement {
    call.turn.executionScope.throwIfAborted({ kind: 'llm_stream_finalize' });
    const finish = collector.finish;
    if (finish?.reason === 'content_filter' || finish?.reason === 'context_window_exceeded') {
      throw buildResponseStopError(finish);
    }
    return finish?.reason === 'output_limit'
      ? this.settleOutputLimited(call, request, collector, finish)
      : this.settleCompleted(call, request, collector);
  }

  /**
   * Output-limited: commit the input, keep only the partial text (no reasoning, no native
   * turn), discard every tool call. Nothing after the fence can be interrupted.
   */
  private settleOutputLimited(
    call: LlmCall,
    request: RequestPackage,
    collector: LlmResponseStreamCollector,
    finish: LlmResponseFinish,
  ): LlmCallSettlement {
    call.turn.executionScope.throwIfAborted({ kind: 'post_llm_stream' });
    this.commitRequest(call, request);
    if (collector.text) {
      call.memoryManager.ingestAssistantResponse(
        new CompleteResponse({ content: collector.text, reasoning: null, providerNativeAssistantTurn: null }),
        call.turn.turnId,
        'LlmPhaseOutputLimited'
      );
    }
    const truncatedToolNames = collector.completeOutputLimited(OUTPUT_LIMIT_DISCARDED_TOOL_CALL_ERROR);
    const response = new CompleteResponse({ content: collector.text, usage: collector.usage, finish });
    this.notifyTokenUsage(call, collector.usage);
    return { kind: 'output_limited', response, truncatedToolNames };
  }

  /** A normal finish: ingest the answer or its tool calls, then commit the input. */
  private settleCompleted(call: LlmCall, request: RequestPackage, collector: LlmResponseStreamCollector): LlmCallSettlement {
    const { turn, memoryManager } = call;
    const toolInvocations = collector.completeNormally();
    turn.executionScope.throwIfAborted({ kind: 'post_llm_stream' });
    const response = collector.buildResponse();
    this.notifyTokenUsage(call, collector.usage);

    if (toolInvocations.length) {
      turn.executionScope.throwIfAborted({ kind: 'llm_tool_intents' });
      memoryManager.ingestAssistantToolResponse(response, toolInvocations, turn.turnId, 'LlmPhase');
    } else {
      turn.executionScope.throwIfAborted({ kind: 'llm_assistant_response' });
      memoryManager.ingestAssistantResponse(response, turn.turnId, 'LlmPhase');
    }
    this.commitRequest(call, request);
    return { kind: 'completed', response, toolInvocations };
  }

  /** Keeps whatever text/reasoning was produced and commits the input; the caller rethrows. */
  private settleInterrupted(call: LlmCall, request: RequestPackage, collector: LlmResponseStreamCollector, reason: string): void {
    collector.abandonInterrupted(reason);
    try {
      if (collector.text || collector.reasoning) {
        call.memoryManager.ingestAssistantResponse(
          new CompleteResponse({
            content: collector.text,
            reasoning: collector.reasoning || null,
            usage: null
          }),
          call.turn.turnId,
          'LlmPhaseInterruptedPartial'
        );
      }
    } finally {
      if (!call.recoverySettled) this.commitRequest(call, request);
    }
  }

  /**
   * Rolls the call back (unless already settled) and ends the turn with a clear error; a size
   * refusal instead keeps the inputs' media and requests a hard-cap compaction (DS-005).
   */
  private settleFailed(
    call: LlmCall,
    request: RequestPackage,
    collector: LlmResponseStreamCollector,
    error: unknown,
  ): LlmPhaseOutcome {
    const refusal = call.recoverySettled || error instanceof MissingApiKeyError ? null : classifyContextLengthRefusal(error);
    if (refusal) {
      this.restoreRequest(call, request, 'the provider refused the request as too long', 'LlmPhase.sizeRefused', 'keep');
      collector.abandonFailed(extractProviderErrorEvidence(error).message);
      const compactionRequested = call.compaction?.requestAfterSizeRefusal({
        turnId: call.turn.turnId, refusal, requestEstimate: requestEstimateOf(request),
      }) ?? false;
      return { kind: 'size_refused', ...refusal, compactionRequested };
    }
    // Kept reasoning that no longer matches its history (REQ-003): the media did not cause it, so the inputs keep it.
    // The send is repeated only when some reasoning was removed, which bounds the loop by the data.
    if (!call.recoverySettled && !(error instanceof MissingApiKeyError) && isPrefixBoundReasoningRefusal(error)) {
      this.restoreRequest(call, request, 'the provider refused kept reasoning that no longer matches the history before it', 'LlmPhase.reasoningRefused', 'keep');
      if (call.memoryManager.discardPrefixBoundReasoning()) {
        collector.abandonFailed(extractProviderErrorEvidence(error).message);
        return { kind: 'reasoning_refused' };
      }
    }
    const evidence = error instanceof MissingApiKeyError
      ? { message: error.message, providerCode: error.kind }
      : extractProviderErrorEvidence(error);
    const errorMessage = evidence.message;
    const errorCode = error instanceof MissingApiKeyError
      ? error.kind
      : evidence.providerCode || 'LLM_PROVIDER_ERROR';
    if (!call.recoverySettled) {
      this.restoreRequest(call, request, 'provider or response ingestion failed before a usable response', 'LlmPhase.stream');
    }
    collector.abandonFailed(errorMessage);
    call.notifier?.notifyAgentErrorOutputGeneration({
      code: errorCode,
      message: errorMessage,
      ...(evidence.details ? { details: evidence.details } : {}),
      ...(evidence.providerStatus !== undefined ? { provider_status: evidence.providerStatus } : {}),
      ...(evidence.providerCode ? { provider_code: evidence.providerCode } : {}),
      ...(evidence.providerRequestId ? { provider_request_id: evidence.providerRequestId } : {}),
      classification: { scope: 'turn', effect: 'diagnostic', turnId: call.turn.turnId }
    });
    return {
      kind: 'final',
      isError: true,
      response: new CompleteResponse({ content: errorMessage, usage: null })
    };
  }

  /** Evaluates compaction after the response, runs after-final compaction, returns the outcome. */
  private async finishCall(
    call: LlmCall,
    request: RequestPackage,
    collector: LlmResponseStreamCollector,
    settlement: LlmCallSettlement,
  ): Promise<LlmPhaseOutcome> {
    const { turn } = call;
    turn.executionScope.throwIfAborted({ kind: 'llm_compaction' });
    const compactionDecision = call.compaction?.evaluateAfterResponse({
      usage: collector.usage,
      observedPromptTokens: collector.usage ? resolveLatestPromptTokens(collector.usage) : null,
      requestEstimate: requestEstimateOf(request),
      turnId: turn.turnId,
    }) ?? null;

    if (settlement.kind === 'output_limited') {
      // The turn continues, so the compaction threshold is evaluated but nothing runs after it.
      return {
        kind: 'output_limited',
        response: settlement.response,
        truncatedToolNames: settlement.truncatedToolNames,
        outputTokenLimit: resolveRequestMaxOutputTokens(call.llm.model, call.llm.config),
      };
    }
    if (settlement.toolInvocations.length) {
      return { kind: 'tool_invocations', response: settlement.response, toolInvocations: settlement.toolInvocations };
    }
    if (compactionDecision?.kind === 'requested' && call.compaction) {
      await call.compaction.executeAfterFinalResponse({
        assembler: call.assembler,
        requestTools: request.tools,
        turnId: turn.turnId,
        scope: turn.executionScope,
        context: call.context,
        notifier: call.notifier,
      });
    }
    return { kind: 'final', response: settlement.response };
  }

  private commitRequest(call: LlmCall, request: RequestPackage): void {
    call.memoryManager.commitLlmRequestRecoverySnapshot(request.recoverySnapshot);
    call.recoverySettled = true;
  }

  private restoreRequest(
    call: LlmCall, request: RequestPackage, reason: string, sourceEvent: string, acceptedInputMedia: 'keep' | 'drop' = 'drop',
  ): void {
    call.memoryManager.restoreLlmRequestRecoverySnapshot(request.recoverySnapshot, { reason, sourceEvent, acceptedInputMedia });
    call.recoverySettled = true;
  }

  private notifyTokenUsage(call: LlmCall, tokenUsage: LlmTokenUsageObservation | null): void {
    if (!tokenUsage) return;
    const latestPromptTokens = resolveLatestPromptTokens(tokenUsage);
    call.notifier?.notifyAgentTokenUsageUpdated({
      usage: tokenUsage,
      turn_id: call.turn.turnId,
      llm_call_id: call.callId,
      call_sequence: call.callSequence,
      runtime_kind: 'autobyteus',
      ingestion_kind: 'autobyteus_llm_phase',
      idempotency_key: `${call.agentId}:${call.callId}`,
      latest_prompt_tokens: latestPromptTokens,
      effective_context_window_tokens: call.requestCapacity?.effectiveContextCapacity ?? null,
      context_window_usage_percent: percentOf(latestPromptTokens, call.requestCapacity?.effectiveContextCapacity),
      // The prompt size at which this agent's automatic compaction triggers; null when it is off.
      context_compaction_threshold_tokens: call.compaction?.triggerThresholdTokens ?? null,
      output_throughput: call.timing.throughput(tokenUsage)
    });
  }
}
