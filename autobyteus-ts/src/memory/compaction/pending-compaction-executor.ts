import type { CompactionExecutionSite, CompactionRecoveryBlock } from './compaction-recovery.js';
import { CompactionRuntimeReporter, type CompactionStatusPayload } from '../../agent/compaction/compaction-runtime-reporter.js';
import type { MemoryManager } from '../memory-manager.js';
import { CompactionContentBuilder } from './compaction-content-builder.js';
import { validateCompactionSummaryBody } from './compaction-summary-parser.js';
import { CompactionSummarizer } from './compaction-summarizer.js';
import type { ConversationSummaryPort } from './conversation-summary-port.js';
import { CompactionCannotFitError, WorkingContextMessageWindowPlanner } from './working-context-message-window-planner.js';
import { WorkingContextCompactionOutputValidator } from './working-context-compaction-output-validator.js';
import { estimateMessagesTokens } from './message-budget-strategy.js';
import { Message, MessageRole } from '../../llm/utils/messages.js';

export type PendingCompactionExecutionInput = {
  site: CompactionExecutionSite;
  turnId: string;
  signal: AbortSignal;
  /** The projected size of the request that follows (`before_parent_request`); `null` after a final answer. */
  projectedNextRequestTokens: number | null;
};

/**
 * One request boundary's compaction step. `failed_continue`: the attempt failed and the turn goes
 * on; `held`: it failed and the next request cannot fit, so the turn waits for the user's retry;
 * `cannot_fit`: nothing compaction can do makes the request fit. A Stop is not an outcome: the
 * attempt is abandoned (the operation stays pending) and the abort propagates.
 */
export type PendingCompactionOutcome =
  | { kind: 'compacted' }
  | { kind: 'not_due' }
  | { kind: 'failed_continue'; message: string }
  | { kind: 'held'; message: string }
  | { kind: 'cannot_fit'; requiredTokens: number; inputBudgetTokens: number; oversizedMessage: string | null };

export type PendingCompactionExecutorOptions = {
  /** The agent's request capability; the summary always uses the agent's own model. */
  summaryPort: ConversationSummaryPort;
  maxItemChars?: number;
  onRecoveryStateChanged?: (previous: CompactionRecoveryBlock | null) => void;
  planner?: WorkingContextMessageWindowPlanner;
  outputValidator?: WorkingContextCompactionOutputValidator;
  summarizer?: CompactionSummarizer;
  reporter?: CompactionRuntimeReporter | null;
};

export class PendingCompactionExecutor {
  private readonly planner: WorkingContextMessageWindowPlanner;
  private readonly validator: WorkingContextCompactionOutputValidator;
  private readonly summarizer: CompactionSummarizer;
  constructor(private readonly memoryManager: MemoryManager,
    private readonly options: PendingCompactionExecutorOptions) {
    this.planner = options.planner ?? new WorkingContextMessageWindowPlanner();
    this.validator = options.outputValidator ?? new WorkingContextCompactionOutputValidator();
    this.summarizer = options.summarizer ?? new CompactionSummarizer(options.summaryPort);
  }

  async execute(input: PendingCompactionExecutionInput): Promise<PendingCompactionOutcome> {
    const gate = this.memoryManager.getPendingCompactionGate();
    if (gate.kind === 'none') return { kind: 'not_due' };
    const previousRecovery = this.memoryManager.getCompactionRecovery();
    const begin = this.memoryManager.beginPendingCompactionAttempt({
      operationId: gate.operationId, turnId: input.turnId,
    });
    if (!begin.authorized) {
      // A held operation runs again only on the user's retry.
      if (begin.code === 'user_retry_required') return { kind: 'held', message: 'Memory compaction is waiting for a retry.' };
      throw new Error(`Memory compaction execution was not authorized (${begin.code}).`);
    }
    const pending = begin.request;
    let status: Omit<CompactionStatusPayload, 'phase'> = {
      turn_id: input.turnId, compaction_operation_id: pending.operationId,
      requested_turn_id: pending.requestedTurnId, execution_turn_id: input.turnId,
    };
    let terminal = false;
    const finish = (payload: CompactionStatusPayload) => {
      if (terminal) return;
      terminal = true;
      this.emit(payload);
    };
    // A Stop is not a failure: the attempt is released at once (its summary request may never answer),
    // and the next boundary runs the operation again.
    const onAbort = () => {
      this.memoryManager.abandonCompactionAttempt(pending.operationId);
      finish({ ...status, phase: 'stopped' });
    };
    input.signal.addEventListener('abort', onAbort, { once: true });
    let outcome: PendingCompactionOutcome;
    try {
      if (input.signal.aborted) onAbort();
      this.publishRecovery();
      input.signal.throwIfAborted();
      const budget = this.memoryManager.latestCompactionBudget();
      if (!budget) throw new Error('Memory compaction has no observed planning budget.');
      const baseline = this.memoryManager.captureCompactionBaseline();
      const source = baseline.context.copy();
      const plan = this.planner.plan({ messages: source.buildMessages(), planningBudget: budget });
      status = { ...status, selected_block_count: plan.compactableUnits.length,
        raw_trace_count: plan.rawTraceIdsToArchive.length };
      this.emit({ ...status, phase: 'started' });
      const content = new CompactionContentBuilder().build(plan.compactableUnits, { maxItemChars: this.options.maxItemChars });
      input.signal.throwIfAborted();
      const result = await this.summarizer.summarize({
        baselineMessages: source.buildMessages(), transcriptContent: content,
        operationId: pending.operationId, executionTurnId: input.turnId, budget, signal: input.signal,
        observe: (event) => {
          const metadata = event.execution;
          if (metadata) status = { ...status, compaction_model_identifier: metadata.modelIdentifier,
            summarizer_provider: metadata.provider, compaction_invocation_id: metadata.invocationId,
            completion_status: metadata.completionStatus, completion_reason: metadata.completionReason };
          if (event.outcome === 'failed') this.options.reporter?.logSummaryAttemptFailed({
            compaction_operation_id: pending.operationId, mode: event.mode, attempt: event.attempt, code: event.code ?? null,
            ...(event.reason ? { reason: event.reason } : {}),
          });
        },
      });
      input.signal.throwIfAborted();
      const summary = validateCompactionSummaryBody(result);
      status = { ...status, summary_char_count: summary.length,
        summary_token_count: estimateMessagesTokens([new Message(MessageRole.USER, { content: summary })]),
      };
      const accepted = this.memoryManager.prepareCompaction(baseline, {
        selectedNewRawTraceIds: plan.rawTraceIdsToArchive, retainedMessages: plan.retainedMessages,
        summary, budgetAssessment: plan.budgetAssessment,
      });
      this.validator.assertValid(baseline.context, source, accepted, plan);
      this.memoryManager.commitAcceptedCompaction(accepted, input.signal);
      // Latch durable success before observers can synchronously abort the owner.
      finish({ ...status, phase: 'completed', compacted_block_count: status.selected_block_count });
      outcome = { kind: 'compacted' };
    } catch (error) {
      if (input.signal.aborted) {
        this.publishRecovery(previousRecovery);
        throw error;
      }
      outcome = this.settleFailure(input, pending.operationId, error);
      finish({ ...status, phase: 'failed', error_message: 'message' in outcome ? outcome.message : cannotFitMessage(error) });
    } finally {
      input.signal.removeEventListener('abort', onAbort);
    }
    this.publishRecovery(previousRecovery);
    return outcome;
  }

  private settleFailure(input: PendingCompactionExecutionInput, operationId: string, error: unknown): PendingCompactionOutcome {
    const cannotFit = error instanceof CompactionCannotFitError;
    const code = (error as { code?: string }).code ?? 'execution_failure';
    const settled = this.memoryManager.settleFailedCompactionAttempt({
      operationId, executionTurnId: input.turnId, site: input.site,
      failureClass: cannotFit ? 'cannot_fit' : 'retryable', code,
      projectedNextRequestTokens: input.projectedNextRequestTokens,
    });
    if (cannotFit) {
      return { kind: 'cannot_fit', requiredTokens: error.requiredTokens, inputBudgetTokens: error.inputBudgetTokens,
        oversizedMessage: error.oversizedMessage };
    }
    const detail = error instanceof Error ? error.message : String(error);
    if (settled.kind !== 'failed_continue') {
      return { kind: 'held', message: `Memory compaction failed [${code}]: ${detail}` };
    }
    const next = settled.nextAttempt;
    const retry = next?.kind === 'at_prompt_tokens'
      ? ` It will try again when the prompt reaches about ${next.tokens.toLocaleString('en-US')} tokens.`
      : next ? ' It will try again before the next request.' : '';
    return {
      kind: 'failed_continue',
      message: `Compaction failed, so the agent continues with its full history.${retry} [${code}] ${detail}`,
    };
  }

  private publishRecovery(previous: CompactionRecoveryBlock | null = null): void {
    try { this.options.onRecoveryStateChanged?.(previous); } catch { /* Projection is not commit authority. */ }
  }

  private emit(payload: CompactionStatusPayload): void {
    try { this.options.reporter?.emitStatus(payload); } catch { /* Observability cannot alter attempt state. */ }
  }
}

const cannotFitMessage = (error: unknown): string =>
  `Memory compaction cannot fit [cannot_fit]: ${error instanceof Error ? error.message : String(error)}`;
