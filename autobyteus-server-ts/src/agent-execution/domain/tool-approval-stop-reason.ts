/**
 * Why a pending tool approval ended without the person's answer: their Stop, the end of the runtime's program, or the end of
 * the run. The call is recorded as a denial with one of these reasons, as a refusal is with the person's; the work journal
 * reads these as an interruption, because nobody refused the call (autobyteus-498 CR-018).
 */
export const ToolApprovalStopReason = Object.freeze({
  INTERRUPTED: "Tool approval interrupted.",
  PROCESS_EXITED: "Tool approval cancelled because the Claude process exited.",
  RUN_CLOSED: "Tool approval cancelled because run was closed.",
});

const STOP_REASONS: ReadonlySet<string> = new Set(Object.values(ToolApprovalStopReason));

export const isToolApprovalStopReason = (reason: string): boolean => STOP_REASONS.has(reason.trim());
