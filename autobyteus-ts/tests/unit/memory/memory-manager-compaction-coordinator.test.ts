import { describe, expect, it } from 'vitest';
import { resolveCompactionPlanningBudget } from '../../../src/memory/compaction/compaction-planning-budget.js';
import { MemoryManagerCompactionCoordinator } from '../../../src/memory/memory-manager-compaction-coordinator.js';
import { WorkingContext } from '../../../src/memory/working-context.js';

const planningBudget = (observedPromptTokens = 249_416) =>
  resolveCompactionPlanningBudget(
    { inputBudget: 615_744, triggerThresholdTokens: 123_148 },
    observedPromptTokens, { messageEstimateTokens: 0, requestOverheadTokens: 0 },
  );

const coordinator = () => new MemoryManagerCompactionCoordinator({
  store: {} as any,
  snapshotStore: null,
  agentId: 'agent-1',
  contextController: { getContext: () => new WorkingContext(), installOwned: () => undefined } as any,
});

describe('MemoryManagerCompactionCoordinator attempt authorization', () => {
  it('creates one immutable trigger-time plan and permits the automatic initial attempt for any origin', () => {
    const subject = coordinator();
    const decision = subject.evaluateObservation({
      requestedTurnId: 'turn-agent',
      planningBudget: planningBudget(),
      pressure: 'proactive',
    });
    expect(decision).toMatchObject({
      kind: 'requested',
      requestKind: 'threshold_crossing',
      planningBudget: { postCompactionTargetTokens: 110_833 },
    });
    const operationId = decision.operationId!;
    expect(subject.beginPendingAttempt({
      operationId,
      turnId: 'turn-agent',

    })).toMatchObject({
      authorized: true,
      authorization: 'automatic_initial',
      request: { attemptState: { kind: 'attempt_in_progress' } },
    });
    expect(subject.beginPendingAttempt({
      operationId,
      turnId: 'turn-agent',

    })).toEqual({ authorized: false, code: 'attempt_in_progress' });
  });

  it('a failure whose next request fits continues: operation cleared, next attempt only after QR-002 growth (AC-006)', () => {
    const subject = coordinator();
    const operationId = subject.evaluateObservation({ requestedTurnId: 'A', planningBudget: planningBudget(130_000), pressure: 'proactive' }).operationId!;
    subject.beginPendingAttempt({ operationId, turnId: 'A' });
    expect(subject.settleFailedAttempt({ operationId, executionTurnId: 'A', site: 'before_parent_request',
      failureClass: 'retryable', code: 'generation_failure', projectedNextRequestTokens: 600_000 })).toEqual({ kind: 'failed_continue', nextAttempt: { kind: 'at_prompt_tokens', tokens: 142_315 } });
    expect(subject.hasPending()).toBe(false);
    expect(subject.getRecovery()).toBeNull();
    expect(subject.captureState().thresholdEpisode).toEqual({ kind: 'failed_awaiting_growth',
      budgetKey: planningBudget().budgetKey, retryAtObservedPromptTokens: 142_315 });
    // ceil(0.10 × 123,148) = 12,315 tokens of growth before the next automatic attempt.
    expect(subject.evaluateObservation({ requestedTurnId: 'A', planningBudget: planningBudget(142_314), pressure: 'proactive' }).kind).toBe('none');
    expect(subject.evaluateObservation({ requestedTurnId: 'A', planningBudget: planningBudget(142_315), pressure: 'proactive' }))
      .toMatchObject({ kind: 'requested', requestKind: 'threshold_crossing' });
  });

  it('the hard cap requests at once even while waiting for growth', () => {
    const subject = coordinator();
    const operationId = subject.evaluateObservation({ requestedTurnId: 'A', planningBudget: planningBudget(130_000), pressure: 'proactive' }).operationId!;
    subject.beginPendingAttempt({ operationId, turnId: 'A' });
    subject.settleFailedAttempt({ operationId, executionTurnId: 'A', site: 'before_parent_request',
      failureClass: 'retryable', code: 'x', projectedNextRequestTokens: 0 });
    expect(subject.evaluateObservation({ requestedTurnId: 'A', planningBudget: planningBudget(615_744), pressure: 'hard_input_cap' }))
      .toMatchObject({ kind: 'requested', requestKind: 'hard_input_cap' });
  });

  it('a retryable failure whose next request cannot fit holds the turn; only its user retry runs it (AC-007)', () => {
    const subject = coordinator();
    const operationId = subject.requestHardCap({ requestedTurnId: 'A', planningBudget: planningBudget(615_744) });
    const begin = (turnId: string) => subject.beginPendingAttempt({ operationId, turnId });
    expect(begin('A').authorized).toBe(true);
    expect(subject.settleFailedAttempt({ operationId, executionTurnId: 'A', site: 'before_parent_request',
      failureClass: 'retryable', code: 'generation_failure', projectedNextRequestTokens: 615_744 })).toEqual({ kind: 'held' });
    const block = subject.getRecovery()!;
    expect(block).toMatchObject({ operationId, heldTurnId: 'A', state: 'awaiting_user', code: 'generation_failure',
      message: 'Compaction failed — send a message to retry' });
    expect(begin('A')).toMatchObject({ authorized: false, code: 'user_retry_required' });
    expect(subject.authorizeRetry({ block: { ...block, failureEpoch: 999 }, userAdmissionId: 'B' })).toBe('stale');
    expect(subject.authorizeRetry({ block, userAdmissionId: 'B' })).toBe('accepted');
    expect(subject.authorizeRetry({ block, userAdmissionId: 'C' })).toBe('stale');
    expect(subject.isRetryAuthorizedForTurn('B')).toBe(false);
    expect(subject.isRetryAuthorizedForTurn('A')).toBe(true);
    expect(begin('B')).toMatchObject({ authorized: false, code: 'retry_not_bound' });
    expect(begin('A')).toMatchObject({ authorized: true, authorization: 'user_retry' });
    expect(subject.settleFailedAttempt({ operationId, executionTurnId: 'A', site: 'before_parent_request',
      failureClass: 'retryable', code: 'again', projectedNextRequestTokens: 615_744 })).toEqual({ kind: 'held' });
    expect(subject.getRecovery()!.failureEpoch).toBeGreaterThan(block.failureEpoch);
    expect(subject.authorizeRetry({ block, userAdmissionId: 'late' })).toBe('stale');
  });

  it('the user retry plans from the latest observation, not the failed attempt (REQ-007)', () => {
    const subject = coordinator();
    const operationId = subject.requestHardCap({ requestedTurnId: 'A', planningBudget: planningBudget(615_744) });
    subject.beginPendingAttempt({ operationId, turnId: 'A' });
    subject.settleFailedAttempt({ operationId, executionTurnId: 'A', site: 'before_parent_request',
      failureClass: 'retryable', code: 'x', projectedNextRequestTokens: 615_744 });
    subject.requestHardCap({ requestedTurnId: 'A', planningBudget: planningBudget(620_000) });
    expect(subject.getLatestBudget()).toMatchObject({ observedPromptTokens: 620_000 });
    expect(subject.captureState().pendingCompactionRequest).not.toHaveProperty('planningBudget');
  });

  it.each(['before_parent_request', 'after_final_response'] as const)('cannot_fit at %s clears the operation with no block', (site) => {
    const subject = coordinator();
    const operationId = subject.requestHardCap({ requestedTurnId: 'A', planningBudget: planningBudget(615_744) });
    subject.beginPendingAttempt({ operationId, turnId: 'A' });
    expect(subject.settleFailedAttempt({ operationId, executionTurnId: 'A', site,
      failureClass: 'cannot_fit', code: 'cannot_fit', projectedNextRequestTokens: site === 'after_final_response' ? null : 615_744 })).toEqual({ kind: 'cannot_fit' });
    expect(subject.hasPending()).toBe(false);
    expect(subject.getRecovery()).toBeNull();
    expect(subject.captureState().thresholdEpisode).toEqual({ kind: 'ready' });
  });

  it('after a final answer a retryable failure never holds (DS-004)', () => {
    const subject = coordinator();
    const operationId = subject.requestHardCap({ requestedTurnId: 'A', planningBudget: planningBudget(615_744) });
    subject.beginPendingAttempt({ operationId, turnId: 'A' });
    expect(subject.settleFailedAttempt({ operationId, executionTurnId: 'A', site: 'after_final_response',
      failureClass: 'retryable', code: 'x', projectedNextRequestTokens: null })).toEqual({ kind: 'failed_continue', nextAttempt: { kind: 'before_next_request' } });
    expect(subject.getRecovery()).toBeNull();
    expect(subject.captureState().thresholdEpisode).toMatchObject({ kind: 'failed_awaiting_growth' });
  });

  it('a stopped attempt is abandoned, not failed: the operation stays pending for the next boundary', () => {
    const subject = coordinator();
    const operationId = subject.requestHardCap({ requestedTurnId: 'A', planningBudget: planningBudget(615_744) });
    subject.beginPendingAttempt({ operationId, turnId: 'A' });
    subject.abandonAttempt(operationId);
    expect(subject.getRecovery()).toBeNull();
    expect(subject.getPendingGate()).toMatchObject({ kind: 'initial_attempt_ready', operationId });
    expect(subject.beginPendingAttempt({ operationId, turnId: 'B' })).toMatchObject({ authorized: true, authorization: 'automatic_initial' });
  });

  it('keeps the latest observation while an operation is pending and raises it to the hard cap', () => {
    const subject = coordinator();
    const operationId = subject.evaluateObservation({ requestedTurnId: 'A', planningBudget: planningBudget(130_000), pressure: 'proactive' }).operationId!;
    expect(subject.evaluateObservation({ requestedTurnId: 'A', planningBudget: planningBudget(615_744), pressure: 'hard_input_cap' }))
      .toMatchObject({ kind: 'pending', operationId, requestKind: 'hard_input_cap' });
    expect(subject.getLatestBudget()).toMatchObject({ observedPromptTokens: 615_744 });
  });

  it('a settled held turn drops its block and operation; another turn leaves it', () => {
    const subject = coordinator();
    const operationId = subject.requestHardCap({ requestedTurnId: 'A', planningBudget: planningBudget(615_744) });
    subject.beginPendingAttempt({ operationId, turnId: 'A' });
    subject.settleFailedAttempt({ operationId, executionTurnId: 'A', site: 'before_parent_request',
      failureClass: 'retryable', code: 'x', projectedNextRequestTokens: 615_744 });
    subject.retireTurn('B');
    expect(subject.getRecovery()).not.toBeNull();
    subject.retireTurn('A');
    expect(subject.getRecovery()).toBeNull();
    expect(subject.hasPending()).toBe(false);
    expect(subject.captureState().thresholdEpisode).toEqual({ kind: 'ready' });
  });

  it('copies pending attempt state without aliasing', () => {
    const subject = coordinator();
    subject.requestHardCap({ requestedTurnId: 'A', planningBudget: planningBudget() });
    const state = subject.captureState();
    (state.pendingCompactionRequest!.attemptState as any).kind = 'awaiting_user_retry';
    expect(subject.getPendingGate()).toMatchObject({ kind: 'initial_attempt_ready' });
    expect(Object.isFrozen(subject.getLatestBudget())).toBe(true);
  });
});
