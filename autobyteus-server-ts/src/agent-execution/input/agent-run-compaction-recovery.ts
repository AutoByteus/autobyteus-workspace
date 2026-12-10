import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { CompactionRetryRequest } from "autobyteus-ts/memory/compaction/compaction-recovery.js";
import type { CompactionRecoveryBlockDto } from "@autobyteus/agent-presentation-contracts";
import type { AgentRunBackend } from "../backends/agent-run-backend.js";

const same = (a: CompactionRecoveryBlockDto | null, b: CompactionRecoveryBlockDto | null) =>
  a?.operationId === b?.operationId && a?.failureEpoch === b?.failureEpoch;
type AdmissionClaim = { request: CompactionRetryRequest };

/** AgentRun-owned retry-admission bookkeeping; the native snapshot is the gate authority. */
export class AgentRunCompactionRecovery {
  private observed: CompactionRecoveryBlockDto | null = null;
  private admissionCut = 0;
  private claim: AdmissionClaim | null = null;
  constructor(private readonly options: {
    runInstanceId: string; backend: AgentRunBackend; highWaterMark(): number;
    serialize<T>(action: () => T | Promise<T>): Promise<T>;
    changed(): void;
  }) {}

  reconcile(): CompactionRecoveryBlockDto | null {
    const block = this.options.backend.compactionRecovery.kind === "supported"
      ? this.options.backend.compactionRecovery.getSnapshot() : null;
    if (!same(block, this.observed)) {
      this.observed = block;
      this.admissionCut = this.options.highWaterMark();
      this.claim = null;
    } else this.observed = block;
    return block;
  }

  claimAdmission(message: AgentInputUserMessage, sequence: number): AdmissionClaim | null {
    const block = this.observed; // captured before immediate admit under the same dispatch lock
    if (!block || block.state !== "awaiting_user" || this.claim || sequence <= this.admissionCut
      || message.senderType !== SenderType.USER) return null;
    this.claim = { request: { block: { operationId: block.operationId, failureEpoch: block.failureEpoch },
      userAdmissionId: `${this.options.runInstanceId}:${sequence}` } };
    return this.claim;
  }

  async authorize(claim: AdmissionClaim): Promise<void> {
    const capability = this.options.backend.compactionRecovery;
    if (capability.kind !== "supported") return;
    try {
      await capability.authorize(claim.request);
      await this.options.serialize(() => { this.reconcile(); this.options.changed(); });
    } catch {
      // Unknown acknowledgment is not a forwarding/retry instruction. Keep the claim gated.
      await this.options.serialize(() => { this.reconcile(); this.options.changed(); });
    }
  }

  /** No start or append dispatch while a block holds the turn: the queued input waits for the retry. */
  canDispatch(): boolean {
    return !this.reconcile();
  }
}
