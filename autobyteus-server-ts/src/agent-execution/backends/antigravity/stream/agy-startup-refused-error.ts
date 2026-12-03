import { agyString } from "./agy-stream-message.js";

/**
 * AGY refused to start: its first event was a `result`, not `init` (autobyteus-718). agy 1.5.22 answers this way, then exits 1,
 * for a `--conversation` it does not have: `{"event":"result","result":{"status":"ERROR","error":"conversation \"<id>\" not
 * found",…}}`. The error carries the CLI's own status and reason, so the person sees why; the backend factory, which knows the
 * restored conversation, decides whether the refusal means a lost runtime session.
 */
export class AgyStartupRefusedError extends Error {
  constructor(readonly status: string | null, readonly reason: string) {
    super(`AGY_STARTUP_REFUSED: ${reason}`);
    this.name = "AgyStartupRefusedError";
  }

  /** The refusal a pre-`init` `result` event states. */
  static fromResult(result: Record<string, unknown>): AgyStartupRefusedError {
    const status = agyString(result.status);
    return new AgyStartupRefusedError(status, agyString(result.error) ?? `Antigravity CLI ended with ${status ?? "a result"} before it started.`);
  }
}
