import { COMPACTION_RETRY_HINT, copyCompactionRecovery, sameCompactionRecovery, type CompactionRecoveryBlock, type CompactionRetryRequest, type CompactionExecutionSite } from './compaction/compaction-recovery.js';
import type { MemoryManagerWorkingContextController } from './memory-manager-working-context-controller.js';
import { assertAtMostOneCompactedMemoryRegion } from './working-context-provenance.js';
import {
  AcceptedCompactionBuilder,
  workingContextFingerprint,
} from './compaction/accepted-compaction-builder.js';
import { AcceptedCompactionCommitter } from './compaction/accepted-compaction-committer.js';
import {
  copyCompactionPlanningBudget,
  type CompactionPlanningBudget,
} from './compaction/compaction-planning-budget.js';
import {
  CompactionThresholdGate,
  copyCompactionThresholdEpisode,
  type CompactionPressure,
  type CompactionThresholdEpisode,
} from './compaction/compaction-threshold-gate.js';
import type {
  AcceptedWorkingContextCompaction,
  WorkingContextCompactionProposal,
} from './compaction/working-context-compaction-proposal.js';
import type { MemoryStore } from './store/base-store.js';
import type { WorkingContextSnapshotStore } from './store/working-context-snapshot-store.js';
import type { WorkingContext } from './working-context.js';

export type CompactionOperationId = string;
export type CompactionRequestKind = 'threshold_crossing' | 'hard_input_cap';
export type PendingCompactionAttemptState =
  | { kind: 'initial_attempt_ready' }
  | {
      kind: 'attempt_in_progress';
      authorization: 'automatic_initial' | 'user_retry';
      executionTurnId: string;
      recovery: CompactionRecoveryBlock | null;
    }
  | {
      kind: 'awaiting_user_retry';
      recovery: CompactionRecoveryBlock;
      permit: { userAdmissionId: string } | null;
    };

/** Every attempt plans from the latest observation (`latestBudget`), never from the request's. */
export type PendingCompactionRequest = {
  operationId: CompactionOperationId;
  requestedTurnId: string | null;
  requestKind: CompactionRequestKind;
  attemptState: PendingCompactionAttemptState;
};

/** `cannot_fit`: the planner's deterministic result for these inputs; `retryable`: every other attempt failure. */
export type CompactionFailureClass = 'cannot_fit' | 'retryable';
/** What a failed attempt means for the turn (DS-004); `held` happens only before a parent request. */
export type CompactionFailureOutcome =
  | { kind: 'failed_continue'; nextAttempt: { kind: 'at_prompt_tokens'; tokens: number } | { kind: 'before_next_request' } | null }
  | { kind: 'held' }
  | { kind: 'cannot_fit' };

export type MemoryManagerCompactionState = {
  pendingCompactionRequest: PendingCompactionRequest | null;
  thresholdEpisode: CompactionThresholdEpisode;
};

export type MemoryManagerCompactionBaseline = {
  operationId: CompactionOperationId;
  context: WorkingContext;
  fingerprint: string;
};

export type PendingCompactionGate =
  | { kind: 'none' }
  | {
      kind: PendingCompactionAttemptState['kind'];
      operationId: CompactionOperationId;
      requestKind: CompactionRequestKind;
    };

export type BeginPendingCompactionAttemptResult =
  | {
      authorized: true;
      authorization: 'automatic_initial' | 'user_retry';
      request: PendingCompactionRequest;
    }
  | {
      authorized: false;
      code: 'none_pending' | 'operation_mismatch' | 'attempt_in_progress' | 'user_retry_required' | 'retry_not_bound';
    };

export type CompactionObservationDecision = Readonly<{
  kind: 'none' | 'requested' | 'pending' | 'reset' | 'suppressed' | 'remain_suppressed';
  operationId: string | null;
  requestKind: CompactionRequestKind | null;
  planningBudget: CompactionPlanningBudget;
  completedOperationId?: string;
  diagnosticRequired?: boolean;
}>;

export class MemoryManagerCompactionCoordinator {
  private pendingRequest: PendingCompactionRequest | null = null;
  /** The latest observation, updated by every evaluation (also while an operation is pending). */
  private latestBudget: CompactionPlanningBudget | null = null;
  private thresholdEpisode: CompactionThresholdEpisode = { kind: 'ready' };
  private operationCounter = 0;
  private failureEpoch = 0;
  private readonly thresholdGate = new CompactionThresholdGate();

  constructor(private readonly options: {
    store: MemoryStore;
    snapshotStore: WorkingContextSnapshotStore | null;
    agentId: string | null;
    contextController: MemoryManagerWorkingContextController;
  }) {}

  evaluateObservation(input: {
    requestedTurnId: string;
    planningBudget: CompactionPlanningBudget;
    pressure: CompactionPressure;
  }): CompactionObservationDecision {
    this.latestBudget = copyCompactionPlanningBudget(input.planningBudget);
    if (this.pendingRequest) {
      if (input.pressure === 'hard_input_cap') this.pendingRequest.requestKind = 'hard_input_cap';
      return {
        kind: 'pending',
        operationId: this.pendingRequest.operationId,
        requestKind: this.pendingRequest.requestKind,
        planningBudget: copyCompactionPlanningBudget(input.planningBudget),
      };
    }

    const result = this.thresholdGate.evaluate({
      episode: this.thresholdEpisode,
      planningBudget: input.planningBudget,
      pressure: input.pressure,
    });
    this.thresholdEpisode = copyCompactionThresholdEpisode(result.episode);
    const completedOperationId = 'completedOperationId' in result.episode
      ? result.episode.completedOperationId
      : undefined;
    if (result.action === 'request') {
      const operationId = this.request({
        requestedTurnId: input.requestedTurnId,
        requestKind: result.requestKind!,
      });
      return {
        kind: 'requested',
        operationId,
        requestKind: result.requestKind!,
        planningBudget: copyCompactionPlanningBudget(input.planningBudget),
      };
    }

    return {
      kind: result.action === 'suppress'
        ? 'suppressed'
        : result.action === 'remain_suppressed'
          ? 'remain_suppressed'
          : result.action,
      operationId: null,
      requestKind: null,
      planningBudget: copyCompactionPlanningBudget(input.planningBudget),
      ...(completedOperationId ? { completedOperationId } : {}),
      ...(result.diagnosticRequired ? { diagnosticRequired: true } : {}),
    };
  }

  /**
   * The next request would not fit the input budget (`planningBudget` observes or projects its
   * size): request a hard-cap compaction now, or raise the pending one to it.
   */
  requestHardCap(input: { requestedTurnId: string; planningBudget: CompactionPlanningBudget }): CompactionOperationId {
    this.latestBudget = copyCompactionPlanningBudget(input.planningBudget);
    if (this.pendingRequest) this.pendingRequest.requestKind = 'hard_input_cap';
    return this.request({ requestedTurnId: input.requestedTurnId, requestKind: 'hard_input_cap' });
  }

  getLatestBudget(): CompactionPlanningBudget | null {
    return this.latestBudget ? copyCompactionPlanningBudget(this.latestBudget) : null;
  }

  private request(input: { requestedTurnId: string; requestKind: CompactionRequestKind }): CompactionOperationId {
    if (this.pendingRequest) return this.pendingRequest.operationId;
    this.operationCounter += 1;
    this.pendingRequest = {
      operationId: `compaction_operation_${Date.now().toString(36)}_${this.operationCounter}`,
      requestedTurnId: input.requestedTurnId.trim() || null,
      requestKind: input.requestKind,
      attemptState: { kind: 'initial_attempt_ready' },
    };
    return this.pendingRequest.operationId;
  }

  hasPending(): boolean {
    return this.pendingRequest !== null;
  }

  getPendingGate(): PendingCompactionGate {
    if (!this.pendingRequest) return { kind: 'none' };
    return {
      kind: this.pendingRequest.attemptState.kind,
      operationId: this.pendingRequest.operationId,
      requestKind: this.pendingRequest.requestKind,
    };
  }

  beginPendingAttempt(input: {
    operationId: string;
    turnId: string;
  }): BeginPendingCompactionAttemptResult {
    const turnId = input.turnId.trim();
    if (!turnId) throw new Error('Compaction execution requires a non-empty turn ID.');
    const pending = this.pendingRequest;
    if (!pending) return { authorized: false, code: 'none_pending' };
    if (pending.operationId !== input.operationId) {
      return { authorized: false, code: 'operation_mismatch' };
    }
    const state = pending.attemptState;
    if (state.kind === 'attempt_in_progress') {
      return { authorized: false, code: 'attempt_in_progress' };
    }
    if (state.kind === 'awaiting_user_retry') {
      if (!state.permit) return { authorized: false, code: 'user_retry_required' };
      if (state.recovery.heldTurnId !== turnId) return { authorized: false, code: 'retry_not_bound' };
    }
    const authorization = state.kind === 'initial_attempt_ready'
      ? 'automatic_initial'
      : 'user_retry';
    pending.attemptState = {
      kind: 'attempt_in_progress',
      authorization,
      executionTurnId: turnId,
      recovery: state.kind === 'awaiting_user_retry' ? { ...state.recovery, state: 'recovering' } : null,
    };
    return {
      authorized: true,
      authorization,
      request: copyPendingCompactionRequest(pending),
    };
  }

  /**
   * The failure policy (DS-004). Before a parent request: `cannot_fit` ends the turn; a retryable
   * failure holds the turn only when its next request cannot fit (`projectedNextRequestTokens` ≥
   * the input budget), else the turn continues and the next automatic attempt waits for growth.
   * After a final answer the answer stands: never a block.
   */
  settleFailedAttempt(input: {
    operationId: string; executionTurnId: string; site: CompactionExecutionSite;
    failureClass: CompactionFailureClass; code: string; projectedNextRequestTokens: number | null;
  }): CompactionFailureOutcome {
    const pending = this.pendingRequest;
    if (!pending) return { kind: 'failed_continue', nextAttempt: null }; // The settled turn already dropped this operation.
    if (pending.operationId !== input.operationId) {
      throw new Error('Compaction failure does not match the pending operation.');
    }
    if (pending.attemptState.kind !== 'attempt_in_progress'
      || pending.attemptState.executionTurnId !== input.executionTurnId) return { kind: 'failed_continue', nextAttempt: null };
    const latest = this.latestBudget;
    if (input.failureClass === 'cannot_fit') {
      this.dropOperation();
      return { kind: 'cannot_fit' };
    }
    const projected = input.projectedNextRequestTokens;
    if (input.site === 'before_parent_request' && projected !== null && latest && projected >= latest.inputBudgetTokens) {
      pending.attemptState = { kind: 'awaiting_user_retry', permit: null,
        recovery: this.newRecovery(pending.operationId, input.executionTurnId, input.code) };
      return { kind: 'held' };
    }
    this.pendingRequest = null;
    if (!latest) {
      this.thresholdEpisode = { kind: 'ready' };
      return { kind: 'failed_continue', nextAttempt: null };
    }
    const tokens = this.thresholdGate.retryAtObservedPromptTokens(latest);
    this.thresholdEpisode = {
      kind: 'failed_awaiting_growth', budgetKey: latest.budgetKey, retryAtObservedPromptTokens: tokens,
    };
    return {
      kind: 'failed_continue',
      nextAttempt: tokens > latest.observedPromptTokens ? { kind: 'at_prompt_tokens', tokens } : { kind: 'before_next_request' },
    };
  }

  /** A stopped attempt is not a failure: the operation stays pending for the next boundary. */
  abandonAttempt(operationId: string): void {
    const pending = this.pendingRequest;
    if (pending?.operationId === operationId && pending.attemptState.kind === 'attempt_in_progress') {
      pending.attemptState = { kind: 'initial_attempt_ready' };
    }
  }

  getRecovery(): CompactionRecoveryBlock | null {
    const state = this.pendingRequest?.attemptState;
    return state && state.kind !== 'initial_attempt_ready' && state.recovery
      ? copyCompactionRecovery(state.recovery) : null;
  }

  authorizeRetry(input: CompactionRetryRequest): 'accepted' | 'stale' {
    const state = this.pendingRequest?.attemptState;
    if (!input.userAdmissionId.trim() || state?.kind !== 'awaiting_user_retry'
      || state.permit || !sameCompactionRecovery(state.recovery, input.block)) return 'stale';
    state.permit = { userAdmissionId: input.userAdmissionId };
    state.recovery = { ...state.recovery, state: 'authorized' };
    return 'accepted';
  }

  isRetryAuthorizedForTurn(turnId: string): boolean {
    const state = this.pendingRequest?.attemptState;
    return state?.kind === 'awaiting_user_retry' && state.permit !== null && state.recovery.heldTurnId === turnId;
  }

  /**
   * The turn settled. A block that held it ends with it: the operation is
   * dropped, so the next observation or boundary requests again from fresh numbers.
   */
  retireTurn(turnId: string): void {
    const state = this.pendingRequest?.attemptState;
    if (state?.kind === 'awaiting_user_retry' && state.recovery.heldTurnId === turnId) this.dropOperation();
  }

  private dropOperation(): void {
    this.pendingRequest = null;
    this.thresholdEpisode = { kind: 'ready' };
  }

  private newRecovery(operationId: string, turnId: string, code: string): CompactionRecoveryBlock {
    return { operationId, failureEpoch: ++this.failureEpoch, state: 'awaiting_user', code,
      message: COMPACTION_RETRY_HINT, heldTurnId: turnId };
  }

  captureState(): MemoryManagerCompactionState {
    return {
      pendingCompactionRequest: this.pendingRequest
        ? copyPendingCompactionRequest(this.pendingRequest)
        : null,
      thresholdEpisode: copyCompactionThresholdEpisode(this.thresholdEpisode),
    };
  }

  restoreState(state: MemoryManagerCompactionState): void {
    this.pendingRequest = state.pendingCompactionRequest
      ? copyPendingCompactionRequest(state.pendingCompactionRequest)
      : null;
    this.thresholdEpisode = copyCompactionThresholdEpisode(state.thresholdEpisode);
  }

  captureBaseline(): MemoryManagerCompactionBaseline {
    const pending = this.requirePendingInternal();
    if (pending.attemptState.kind !== 'attempt_in_progress') {
      throw new Error('Compaction baseline requires an authorized in-progress attempt.');
    }
    const context = this.options.contextController.getContext();
    assertAtMostOneCompactedMemoryRegion(context.buildMessages());
    return {
      operationId: pending.operationId,
      context,
      fingerprint: workingContextFingerprint(context),
    };
  }

  prepare(
    baseline: MemoryManagerCompactionBaseline,
    proposal: WorkingContextCompactionProposal,
  ): AcceptedWorkingContextCompaction {
    const pending = this.requirePendingInternal();
    if (pending.operationId !== baseline.operationId) {
      throw new Error('Compaction baseline does not match the pending operation.');
    }
    if (
      workingContextFingerprint(this.options.contextController.getContext()) !== baseline.fingerprint
      || workingContextFingerprint(baseline.context) !== baseline.fingerprint
    ) {
      throw new Error('WorkingContext changed while compaction was being proposed.');
    }
    return new AcceptedCompactionBuilder().build({
      compactionId: pending.operationId,
      baseline: baseline.context,
      proposal,
    });
  }

  commit(accepted: AcceptedWorkingContextCompaction, signal: AbortSignal): void {
    signal.throwIfAborted();
    const pending = this.requirePendingInternal();
    if (pending.operationId !== accepted.compactionId) {
      throw new Error('Accepted compaction does not match the pending operation.');
    }
    if (pending.attemptState.kind !== 'attempt_in_progress') {
      throw new Error('Accepted compaction requires an in-progress attempt.');
    }
    if (!this.options.agentId) {
      throw new Error('MemoryManager compaction commit requires agent identity.');
    }
    if (workingContextFingerprint(this.options.contextController.getContext()) !== accepted.baselineFingerprint) {
      throw new Error('WorkingContext changed after compaction acceptance.');
    }
    if (!this.options.snapshotStore) throw new Error('Compaction requires a working-context snapshot store.');
    const attemptBudget = accepted.budgetAssessment.planningBudget;
    const nextEpisode: CompactionThresholdEpisode = {
      kind: 'awaiting_below_observation', budgetKey: attemptBudget.budgetKey,
      completedOperationId: accepted.compactionId,
    };
    const committer = new AcceptedCompactionCommitter(this.options.store, this.options.snapshotStore, this.options.agentId);
    const committed = committer.commit(accepted, signal);
    // Durable commit has succeeded. No allocation, validation, I/O or caller callbacks here.
    this.options.contextController.installOwned(committed.context);
    this.pendingRequest = null;
    this.thresholdEpisode = nextEpisode;
    try { committer.prune(committed); }
    catch {
      try { console.warn('Compaction committed; raw archive cleanup failed. Active duplicates retained.', { operationId: accepted.compactionId }); }
      catch { /* A diagnostic must not reclassify durable success. */ }
    }
  }

  private requirePendingInternal(): PendingCompactionRequest {
    if (!this.pendingRequest) throw new Error('No memory compaction operation is pending.');
    return this.pendingRequest;
  }

}

export const copyPendingCompactionRequest = (
  request: PendingCompactionRequest,
): PendingCompactionRequest => ({
  ...request,
  attemptState: request.attemptState.kind === 'initial_attempt_ready' ? { ...request.attemptState }
    : request.attemptState.kind === 'attempt_in_progress'
      ? { ...request.attemptState, recovery: request.attemptState.recovery ? copyCompactionRecovery(request.attemptState.recovery) : null }
      : { ...request.attemptState, recovery: copyCompactionRecovery(request.attemptState.recovery),
        permit: request.attemptState.permit ? { ...request.attemptState.permit } : null },
});
