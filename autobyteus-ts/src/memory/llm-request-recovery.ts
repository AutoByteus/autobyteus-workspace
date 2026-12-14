import type { MemoryManagerCompactionState } from './memory-manager-compaction-coordinator.js';
import {
  copyPendingCompactionRequest,
} from './memory-manager-compaction-coordinator.js';
import { copyCompactionThresholdEpisode } from './compaction/compaction-threshold-gate.js';
import { WorkingContext } from './working-context.js';
import {
  locateAcceptedInputs,
  withoutAcceptedInputMedia,
  type AcceptedInputLocation,
  type AcceptedInputsStart,
} from './accepted-input-media.js';
import { LLM_REQUEST_RECOVERY_TRACE_TYPE } from './llm-request-recovery-trace.js';

export type LlmRequestRecoverySnapshot = {
  snapshotId: string;
  turnId: string;
  requestId: string;
  /** The context the request was rendered from, with its accepted inputs (REQ-013). */
  workingContext: WorkingContext;
  acceptedInputs: readonly AcceptedInputLocation[];
  compactionState: MemoryManagerCompactionState;
};

export type LlmRequestRecoveryInput = {
  turnId: string;
  requestId: string;
  /** Where the context ended before the request's accepted inputs were appended; null without inputs. */
  acceptedInputsStart?: AcceptedInputsStart | null;
};

export type LlmRequestRestoreOptions = {
  sourceEvent?: string | null;
  reason: string;
  /**
   * `drop` (default): the accepted inputs stay as text without their media, which may be why the
   * call failed. `keep`: a classified size refusal, not caused by the media.
   */
  acceptedInputMedia?: 'keep' | 'drop';
};

type LlmRequestRecoveryHost = {
  getWorkingContext: () => WorkingContext;
  setWorkingContext: (workingContext: WorkingContext) => void;
  getCompactionState: () => MemoryManagerCompactionState;
  setCompactionState: (state: MemoryManagerCompactionState) => void;
  persistWorkingContextSnapshot: () => void;
  appendRawTrace: (input: {
    turnId: string;
    traceType: string;
    content: string;
    sourceEvent: string;
    correlationId: string;
  }) => void;
};

export class LlmRequestRecoveryBoundary {
  private snapshotCounter = 0;
  private readonly activeSnapshots = new Set<string>();

  constructor(private readonly host: LlmRequestRecoveryHost) {}

  capture(input: LlmRequestRecoveryInput): LlmRequestRecoverySnapshot {
    if (!input.turnId.trim() || !input.requestId.trim()) {
      throw new Error('LLM request recovery snapshots require non-empty turnId and requestId.');
    }
    this.snapshotCounter += 1;
    const workingContext = this.host.getWorkingContext().copy();
    const snapshot: LlmRequestRecoverySnapshot = {
      snapshotId: `llm_recovery_${Date.now().toString(36)}_${this.snapshotCounter}`,
      turnId: input.turnId,
      requestId: input.requestId,
      workingContext,
      acceptedInputs: input.acceptedInputsStart
        ? locateAcceptedInputs(workingContext.buildMessages(), input.acceptedInputsStart)
        : [],
      compactionState: copyCompactionState(this.host.getCompactionState()),
    };
    this.activeSnapshots.add(snapshot.snapshotId);
    return snapshot;
  }

  restore(snapshot: LlmRequestRecoverySnapshot, options: LlmRequestRestoreOptions): void {
    this.requireActive(snapshot);
    if (options.acceptedInputMedia !== 'keep' && snapshot.acceptedInputs.length) {
      const messages = snapshot.workingContext.buildMessages();
      for (const { messageIndex, constituentIndexes } of snapshot.acceptedInputs) {
        snapshot.workingContext.replaceMessage(
          messageIndex, withoutAcceptedInputMedia(messages[messageIndex]!, constituentIndexes));
      }
    }
    this.host.setWorkingContext(snapshot.workingContext);
    this.host.setCompactionState(copyCompactionState(snapshot.compactionState));
    this.activeSnapshots.delete(snapshot.snapshotId);
    this.host.persistWorkingContextSnapshot();
    this.host.appendRawTrace({
      turnId: snapshot.turnId,
      traceType: LLM_REQUEST_RECOVERY_TRACE_TYPE,
      content: `LLM request '${snapshot.requestId}' rolled back: ${options.reason}`,
      sourceEvent: options.sourceEvent?.trim() || 'LlmPhase.requestRecovery',
      correlationId: snapshot.snapshotId,
    });
  }

  commit(snapshot: LlmRequestRecoverySnapshot): void {
    this.requireActive(snapshot);
    this.activeSnapshots.delete(snapshot.snapshotId);
  }

  private requireActive(snapshot: LlmRequestRecoverySnapshot): void {
    if (!this.activeSnapshots.has(snapshot.snapshotId)) {
      throw new Error(`Unknown or already-settled LLM request recovery snapshot '${snapshot.snapshotId}'.`);
    }
  }
}

const copyCompactionState = (
  state: MemoryManagerCompactionState,
): MemoryManagerCompactionState => ({
  pendingCompactionRequest: state.pendingCompactionRequest
    ? copyPendingCompactionRequest(state.pendingCompactionRequest)
    : null,
  thresholdEpisode: copyCompactionThresholdEpisode(state.thresholdEpisode),
});
