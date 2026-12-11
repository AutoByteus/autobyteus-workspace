/** Live only. No recovery permission is reconstructed from saved history. */
export type CompactionRecoveryIdentity = Readonly<{ operationId: string; failureEpoch: number }>;
/** A turn held because its next request cannot fit and a retry can help; the user's message retries. */
export type CompactionRecoveryBlock = CompactionRecoveryIdentity & Readonly<{
  heldTurnId: string;
  state: 'awaiting_user' | 'authorized' | 'recovering';
  code: string;
  message: string;
}>;
export type CompactionRetryRequest = Readonly<{
  block: CompactionRecoveryIdentity;
  userAdmissionId: string;
}>;
export type CompactionExecutionSite = 'before_parent_request' | 'after_final_response';
/** The held turn's hint: true, because a block exists only when a retry can work. */
export const COMPACTION_RETRY_HINT = 'Compaction failed — send a message to retry';
export const sameCompactionRecovery = (a: CompactionRecoveryIdentity, b: CompactionRecoveryIdentity): boolean =>
  a.operationId === b.operationId && a.failureEpoch === b.failureEpoch;
export const copyCompactionRecovery = (block: CompactionRecoveryBlock): CompactionRecoveryBlock => ({ ...block });
