import { CollaborationAgentActivationError } from "../domain/configured-agent-execution.js";
import type { AgentRunInputRejectionCode } from "../../../agent-execution/input/agent-run-input-contract.js";
import { keyProblemOfError, keyProblemText, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { PreparedLocalExecutionTermination } from "../domain/prepared-local-execution-termination.js";

/**
 * A per-agent activation fence (AR-001): while an operation holds it, no activation of the agent
 * starts (activations wait for `held`). A pending activation is awaited once before the fence is
 * taken: a failed attempt kept for its retry never clears, so waiting on it again would spin; the
 * operation then reads the agent's state and decides itself.
 */
export class AgentActivationFence {
  private current: Promise<void> | null = null;
  private inputs: Promise<void> | null = null;

  get held(): Promise<void> | null { return this.current; }
  /** Set while an operation holds back the agent's inputs too, also those for its live run. */
  get inputsHeld(): Promise<void> | null { return this.inputs; }

  /** `run` for an operation that ends the live run: an input that comes meanwhile waits for it, then starts the agent. */
  runHoldingInputs<T>(pendingActivation: () => Promise<unknown> | null, operation: () => Promise<T>): Promise<T> {
    const result = this.run(pendingActivation, operation);
    const held = result.then(() => undefined, () => undefined);
    this.inputs = held;
    void held.then(() => { if (this.inputs === held) this.inputs = null; });
    return result;
  }

  async run<T>(pendingActivation: () => Promise<unknown> | null, operation: () => Promise<T> | T): Promise<T> {
    let awaitedActivation = false;
    for (;;) {
      if (this.current) { await this.current; continue; }
      const pending = pendingActivation();
      if (pending && !awaitedActivation) {
        awaitedActivation = true;
        await pending.then(() => undefined, () => undefined);
        continue;
      }
      break;
    }
    let release!: () => void;
    this.current = new Promise<void>((resolve) => { release = resolve; });
    try { return await operation(); }
    finally { this.current = null; release(); }
  }
}

/** Why a member could not be started for an input. */
export type MemberInputFailure = Readonly<{ started: false; code: AgentRunInputRejectionCode; message: string; keyProblem?: KeyProblem }>;

export const activationCleanupError = (agentRunId: string, cause: Error): CollaborationAgentActivationError =>
  new CollaborationAgentActivationError("AGENT_RUN_ACTIVATION_CLEANUP_FAILED",
    `Agent run '${agentRunId}' cleanup could not be confirmed.`, { cause, indeterminate: true });

/**
 * The cause of an activation failure: its own code when it carries one, its message, and the
 * `<code>: <message>` description callers receive (the code is not repeated if the message starts with it).
 */
export const describeActivationFailure = (error: unknown): Readonly<{ code: string | null; message: string; description: string; keyProblem?: KeyProblem }> => {
  const keyProblem = keyProblemOfError(error);
  const message = keyProblem ? keyProblemText(keyProblem) : error instanceof Error ? error.message : String(error);
  const raw = error instanceof Error && "code" in error ? (error as { code?: unknown }).code : undefined;
  const code = typeof raw === "string" && raw.trim() ? raw : null;
  if (keyProblem) return { code, message, description: message, keyProblem };
  return { code, message, description: code && !message.startsWith(code) ? `${code}: ${message}` : message };
};

export const completedLocalTermination = (
  finish: () => void,
): PreparedLocalExecutionTermination => Object.freeze({
  cancel: () => undefined,
  commit: () => Object.freeze({ finish: async () => {
    finish();
    return { accepted: true as const };
  } }),
});

/**
 * Wraps a prepared run termination for a handle: `cancel` once before `commit`, `commit` once, and `onFinished` runs when the
 * run's own finish was accepted (the handle then forgets the run).
 */
export const wrapPreparedLocalTermination = (
  prepared: import("../../../agent-execution/domain/prepared-agent-run-termination.js").PreparedAgentRunTermination,
  input: Readonly<{ agentRunId: string; onFinished: () => void }>,
): PreparedLocalExecutionTermination => {
  let state: "prepared" | "cancelled" | "committed" = "prepared";
  let committed: ReturnType<PreparedLocalExecutionTermination["commit"]> | null = null;
  return Object.freeze({
    cancel: () => {
      if (state !== "prepared") return;
      state = "cancelled";
      prepared.cancel();
    },
    commit: () => {
      if (state === "cancelled") throw new Error(`AgentRun '${input.agentRunId}' termination was cancelled.`);
      if (committed) return committed;
      state = "committed";
      const local = prepared.commit();
      committed = Object.freeze({ finish: async () => {
        const result = await local.finish();
        if (result.accepted) input.onFinished();
        return result;
      } });
      return committed;
    },
  });
};
