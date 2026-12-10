import {
  applyCompactionPolicy,
  resolveCompactionTokenBudget,
  type CompactionTokenBudget,
  type LlmRequestCapacity,
} from '../token-budget.js';
import type { BaseLLM } from '../../llm/base.js';
import type { LlmTokenUsageObservation } from '../../llm/utils/llm-token-usage-observation.js';
import type { AgentContext } from '../context/agent-context.js';
import type { AgentExternalEventNotifier } from '../events/notifiers.js';
import type { TurnExecutionScope } from '../interruption/turn-execution-scope.js';
import type { LLMRequestAssembler } from '../llm-request-assembler.js';
import { CompactionRuntimeReporter } from '../compaction/compaction-runtime-reporter.js';
import type {
  CompactionRuntimeSettings,
  CompactionRuntimeSettingsResolver,
} from '../../memory/compaction/compaction-runtime-settings.js';
import type { ContextLengthRefusal } from '../../llm/errors/context-length-refusal.js';
import { resolveCompactionPlanningBudget, type CompactionRequestEstimate } from '../../memory/compaction/compaction-planning-budget.js';
import { PendingCompactionExecutor, type PendingCompactionOutcome } from '../../memory/compaction/pending-compaction-executor.js';
import { calibrationScale, estimateMessagesTokens, estimateToolSchemaTokens } from '../../memory/compaction/message-budget-strategy.js';
import type { Message } from '../../llm/utils/messages.js';
import { compactionCannotFitMessage } from './turn-failure-messages.js';
import type { EnabledMemoryCompactionConfiguration } from '../../memory/compaction/memory-compaction-configuration.js';
import type { CompactionObservationDecision } from '../../memory/memory-manager.js';
import { LlmPhaseSummaryPort } from './llm-phase-summary-port.js';

type MemoryManagerLike = NonNullable<AgentContext['state']['memoryManager']>;

export function evaluateLlmPhaseCompaction(input: {
  memoryManager: MemoryManagerLike;
  tokenBudget: CompactionTokenBudget | null;
  tokenUsage: LlmTokenUsageObservation | null;
  observedPromptTokens?: number | null;
  /** What the observed request carried (calibration). */
  requestEstimate: CompactionRequestEstimate;
  activeTurnId: string;
  compactionReporter: CompactionRuntimeReporter;
  runtimeSettingsResolver: CompactionRuntimeSettingsResolver;
}): CompactionObservationDecision | null {
  const {
    memoryManager,
    tokenBudget,
    tokenUsage,
    observedPromptTokens,
    requestEstimate,
    activeTurnId,
    compactionReporter,
    runtimeSettingsResolver,
  } = input;
  const runtimeSettings = runtimeSettingsResolver.resolve();
  if (!tokenUsage) {
    compactionReporter.logBudgetSkippedNoUsage(
      { turn_id: activeTurnId, reason: 'missing_usage' },
      runtimeSettings.detailedLogsEnabled,
    );
    return null;
  }
  const promptTokens = observedPromptTokens === undefined
    ? tokenUsage.input_tokens
    : observedPromptTokens;
  if (promptTokens === null) {
    compactionReporter.logBudgetSkippedNoUsage(
      {
        turn_id: activeTurnId,
        reason: 'missing_prompt_tokens',
        quality_flags: tokenUsage.quality_flags,
      },
      runtimeSettings.detailedLogsEnabled,
    );
    return null;
  }
  if (!tokenBudget) return null;

  const planningBudget = resolveCompactionPlanningBudget(tokenBudget, promptTokens, requestEstimate);
  const decision = memoryManager.evaluateCompactionObservation({
    requestedTurnId: activeTurnId,
    planningBudget,
  });
  compactionReporter.logBudgetEvaluated({
    prompt_tokens: promptTokens,
    effective_total_context_tokens: tokenBudget.effectiveContextCapacity,
    context_derived_input_cap_tokens: tokenBudget.contextDerivedInputCapTokens,
    provider_input_cap_tokens: tokenBudget.providerInputCapTokens,
    effective_input_cap_tokens: tokenBudget.effectiveInputCapacity,
    reserved_output_tokens: tokenBudget.reservedOutputTokens,
    safety_margin_tokens: tokenBudget.safetyMarginTokens,
    input_budget_tokens: tokenBudget.inputBudget,
    compaction_ratio: tokenBudget.compactionRatio,
    trigger_threshold_tokens: tokenBudget.triggerThresholdTokens,
    trigger_headroom_tokens: planningBudget.triggerHeadroomTokens,
    quality_retention_cap_tokens: planningBudget.qualityRetentionCapTokens,
    post_compaction_target_tokens: planningBudget.postCompactionTargetTokens,
    budget_key: planningBudget.budgetKey,
    override_active: tokenBudget.overrideActive,
    observed_message_estimate_tokens: planningBudget.observedMessageEstimateTokens,
    request_overhead_tokens: planningBudget.requestOverheadTokens,
    compaction_required: decision.kind === 'requested',
    threshold_episode_decision: decision.kind,
  }, runtimeSettings.detailedLogsEnabled);

  if (decision.kind === 'requested') {
    emitRequested(compactionReporter, activeTurnId, decision.operationId!);
  } else if (decision.kind === 'suppressed' && decision.diagnosticRequired) {
    compactionReporter.reportInadequateReduction({
      turnId: activeTurnId,
      completedOperationId: decision.completedOperationId ?? null,
      observedPromptTokens: planningBudget.observedPromptTokens,
      triggerThresholdTokens: planningBudget.triggerThresholdTokens,
      postCompactionTargetTokens: planningBudget.postCompactionTargetTokens,
      budgetKey: planningBudget.budgetKey,
    });
  }
  return decision;
}

const emitRequested = (reporter: CompactionRuntimeReporter, turnId: string, operationId: string): void => {
  reporter.emitStatus({
    phase: 'requested',
    turn_id: turnId,
    compaction_operation_id: operationId,
    requested_turn_id: turnId,
    execution_turn_id: null,
    selected_block_count: null,
    compacted_block_count: null,
    raw_trace_count: null,
  });
};

/**
 * Automatic compaction for one LLM call: the reporter, the compaction token budget (with the
 * policy applied) and the pending-compaction executor with the agent's summary port. It runs the
 * request boundary's compaction step (`LlmPhase` owns the boundary's order), evaluates the
 * threshold after a response and runs after-final compaction. Created only when automatic
 * compaction is enabled.
 */
export class LlmCallCompaction {
  private constructor(
    readonly executor: PendingCompactionExecutor,
    private readonly memoryManager: MemoryManagerLike,
    private readonly reporter: CompactionRuntimeReporter,
    private readonly tokenBudget: CompactionTokenBudget | null,
    private readonly runtimeSettingsResolver: CompactionRuntimeSettingsResolver,
  ) {}

  static create(input: {
    automaticCompaction: EnabledMemoryCompactionConfiguration;
    agentId: string;
    context: AgentContext;
    memoryManager: MemoryManagerLike;
    llm: BaseLLM;
    toolSchemas: ReadonlyArray<Record<string, unknown>>;
    requestCapacity: LlmRequestCapacity | null;
    runtimeSettingsResolver: CompactionRuntimeSettingsResolver;
    runtimeSettings: CompactionRuntimeSettings;
    notifier: AgentExternalEventNotifier | null;
  }): LlmCallCompaction {
    const { automaticCompaction, agentId, context, memoryManager, llm, toolSchemas, requestCapacity, notifier } = input;
    const tokenBudget = requestCapacity
      ? resolveCompactionTokenBudget(requestCapacity, llm.model, llm.config, automaticCompaction.policy, input.runtimeSettings)
      : null;
    if (tokenBudget) {
      applyCompactionPolicy(automaticCompaction.policy, tokenBudget);
    }
    const reporter = new CompactionRuntimeReporter(agentId, context.statusManager?.notifier ?? null);
    const executor = new PendingCompactionExecutor(memoryManager, {
      reporter,
      summaryPort: new LlmPhaseSummaryPort({ agentId, llm, tools: toolSchemas, requestCapacity, notifier }),
      maxItemChars: automaticCompaction.policy.maxItemChars,
      onRecoveryStateChanged: (previous) => context.state.compactionRecovery?.publish(previous),
    });
    return new LlmCallCompaction(executor, memoryManager, reporter, tokenBudget, input.runtimeSettingsResolver);
  }

  /** The prompt size at which automatic compaction triggers; `null` without a request capacity. */
  get triggerThresholdTokens(): number | null {
    return this.tokenBudget?.triggerThresholdTokens ?? null;
  }

  /** Evaluates the compaction threshold from the response's observed prompt tokens. */
  evaluateAfterResponse(input: {
    usage: LlmTokenUsageObservation | null;
    observedPromptTokens: number | null;
    requestEstimate: CompactionRequestEstimate;
    turnId: string;
  }): CompactionObservationDecision | null {
    return evaluateLlmPhaseCompaction({
      memoryManager: this.memoryManager,
      tokenBudget: this.tokenBudget,
      tokenUsage: input.usage,
      observedPromptTokens: input.observedPromptTokens,
      requestEstimate: input.requestEstimate,
      activeTurnId: input.turnId,
      compactionReporter: this.reporter,
      runtimeSettingsResolver: this.runtimeSettingsResolver,
    });
  }

  /**
   * The request boundary's compaction step (DS-002 step 2): a request whose projected size
   * reaches the input budget requests a hard-cap compaction first; then a pending operation runs.
   * A Stop propagates as the turn's interruption at once, even while a summary request has not
   * answered (the operation stays pending).
   */
  async executeBeforeRequest(input: {
    turnId: string;
    scope: TurnExecutionScope;
    nextMessages: readonly Message[];
    requestTools: ReadonlyArray<Record<string, unknown>>;
  }): Promise<PendingCompactionOutcome> {
    const projectedNextRequestTokens = this.projectNextRequest(input);
    try {
      return await input.scope.runAbortable({ kind: 'llm_compaction' }, () => this.executor.execute({
        site: 'before_parent_request', turnId: input.turnId, signal: input.scope.signal, projectedNextRequestTokens,
      }));
    } catch (error) {
      input.scope.throwIfAborted({ kind: 'llm_compaction' });
      throw error;
    }
  }

  /** The next request's size, calibrated by the latest observation (scale 1 before the first one). */
  private projectNextRequest(input: {
    turnId: string;
    nextMessages: readonly Message[];
    requestTools: ReadonlyArray<Record<string, unknown>>;
  }): number | null {
    if (!this.tokenBudget) return null;
    const messageEstimateTokens = estimateMessagesTokens(input.nextMessages);
    const requestOverheadTokens = estimateToolSchemaTokens(input.requestTools);
    const projected = this.projectWithLatestCalibration({ messageEstimateTokens, requestOverheadTokens });
    if (projected >= this.tokenBudget.inputBudget) {
      const wasPending = this.memoryManager.hasPendingCompaction();
      const operationId = this.memoryManager.requestHardCapCompaction({
        requestedTurnId: input.turnId,
        planningBudget: resolveCompactionPlanningBudget(this.tokenBudget, projected, { messageEstimateTokens, requestOverheadTokens }),
      });
      if (!wasPending) emitRequested(this.reporter, input.turnId, operationId);
    }
    return projected;
  }

  /**
   * Records a provider's size refusal as an observation and requests a hard-cap compaction for
   * the resend (DS-005). The observed size is the refusal's count, else its limit + 1, else the
   * context window + 1, and never less than the latest calibration projects for that request.
   */
  requestAfterSizeRefusal(input: {
    turnId: string;
    refusal: ContextLengthRefusal;
    requestEstimate: CompactionRequestEstimate;
  }): void {
    if (!this.tokenBudget) return;
    const { promptTokens, limitTokens } = input.refusal;
    const reported = promptTokens
      ?? (limitTokens !== null ? limitTokens + 1 : (this.tokenBudget.effectiveContextCapacity ?? this.tokenBudget.inputBudget) + 1);
    const projected = this.projectWithLatestCalibration(input.requestEstimate);
    const wasPending = this.memoryManager.hasPendingCompaction();
    const operationId = this.memoryManager.requestHardCapCompaction({
      requestedTurnId: input.turnId,
      planningBudget: resolveCompactionPlanningBudget(this.tokenBudget, Math.max(reported, projected), input.requestEstimate),
    });
    if (!wasPending) emitRequested(this.reporter, input.turnId, operationId);
  }

  /** A request's size by the latest observation's calibration (scale 1 before the first one). */
  private projectWithLatestCalibration(estimate: CompactionRequestEstimate): number {
    const latest = this.memoryManager.latestCompactionBudget();
    return estimate.requestOverheadTokens + Math.ceil((latest ? calibrationScale(latest) : 1) * estimate.messageEstimateTokens);
  }

  /**
   * Runs authorized after-final compaction once the stream is fully consumed and no tool
   * call is pending. The request prefix is bound first, so the cached summary request replays
   * the settled history under the current prefix. A failure is reported; the answer stands
   * (never a held turn, DS-004).
   */
  async executeAfterFinalResponse(input: {
    assembler: LLMRequestAssembler;
    requestTools: ReadonlyArray<Record<string, unknown>>;
    turnId: string;
    scope: TurnExecutionScope;
    context: AgentContext;
    notifier: AgentExternalEventNotifier | null;
  }): Promise<void> {
    const { assembler, requestTools, turnId, scope, context, notifier } = input;
    let failure: { message: string; details: string } | null = null;
    try {
      assembler.bindRequestPrefix(requestTools);
      const outcome = await this.executor.execute({
        site: 'after_final_response', turnId, signal: scope.signal, projectedNextRequestTokens: null,
      });
      if (outcome.kind === 'cannot_fit') {
        const message = compactionCannotFitMessage(outcome);
        failure = { message, details: message };
      } else if (outcome.kind === 'failed_continue' || outcome.kind === 'held') {
        failure = { message: outcome.message, details: outcome.message };
      }
    } catch (error) {
      scope.throwIfAborted({ kind: 'llm_compaction' });
      context.state.compactionRecovery?.publish();
      failure = { message: error instanceof Error ? error.message : String(error), details: String(error) };
    }
    // The parent answer was already consumed. Preserve its response/hooks/completion once.
    if (failure) {
      notifier?.notifyAgentErrorOutputGeneration({
        code: 'LLM_IMMEDIATE_COMPACTION_FAILED',
        ...failure,
        classification: { scope: 'turn', effect: 'diagnostic', turnId }
      });
    }
  }
}
