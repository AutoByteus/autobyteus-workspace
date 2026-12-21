import type { AgentRun } from "../../../agent-execution/domain/agent-run.js";
import type { AgentRunInputRejectionCode } from "../../../agent-execution/input/agent-run-input-contract.js";
import { keyProblemOfError, keyProblemText, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { PreparedLocalExecutionTermination } from "../domain/prepared-local-execution-termination.js";

export type MemberInputStart =
  | Readonly<{ started: true; run: AgentRun }>
  | Readonly<{ started: false; code: AgentRunInputRejectionCode; message: string; keyProblem?: KeyProblem }>;

/**
 * A per-agent activation fence (AR-001): while an operation holds it, no activation of the agent
 * starts (activations wait for `held`). A pending activation is awaited once before the fence is
 * taken: a failed attempt kept for its retry never clears, so waiting on it again would spin; the
 * operation then reads the agent's state and decides itself.
 */
export class AgentActivationFence {
  private current: Promise<void> | null = null;

  get held(): Promise<void> | null { return this.current; }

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

/** Finish only an admitted quiet end. A member still receiving work keeps its current process. */
export async function finishQuietEnd(pending: Promise<PreparedLocalExecutionTermination | null>): Promise<boolean> {
  const prepared = await pending;
  if (!prepared) return false;
  const result = await prepared.commit().finish();
  if (!result.accepted) throw new Error(result.message ?? "The member did not stop.");
  return true;
}
