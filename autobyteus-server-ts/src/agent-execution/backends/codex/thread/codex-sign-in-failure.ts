import { asObject, asString, type JsonObject } from "../codex-app-server-json.js";
import type { CodexLocalDerivedEventInput } from "./codex-app-server-message.js";
import type { CodexThread } from "./codex-thread.js";
import { CodexThreadEventName } from "../events/codex-thread-event-name.js";
import { readCodexAccountSignIn } from "../../../../runtime-management/codex/codex-account-sign-in.js";
import { RUNTIME_NOT_SIGNED_IN, runtimeNotSignedInText } from "../../../domain/runtime-not-signed-in-error.js";
import { RuntimeKind } from "../../../../runtime-management/runtime-kind-enum.js";

const logger = {
  info: (...args: unknown[]) => console.info(...args),
  warn: (...args: unknown[]) => console.warn(...args),
};

const UNAUTHORIZED_HTTP_STATUS = 401;

/**
 * Whether a Codex `error` notification reports an unauthorized request: `codexErrorInfo` is the plain `unauthorized`
 * value, or any object variant whose `httpStatusCode` is 401 (`responseStreamDisconnected`, `httpConnectionFailed`, …).
 * A 401 alone does not prove "not signed in"; `CodexSignInFailure` asks Codex before it says so.
 */
export const isCodexUnauthorizedError = (params: Readonly<JsonObject>): boolean => {
  const info = asObject(params.error)?.codexErrorInfo;
  if (info === "unauthorized") return true;
  const variants = asObject(info);
  return variants !== null && Object.values(variants).some(
    (variant) => asObject(variant)?.httpStatusCode === UNAUTHORIZED_HTTP_STATUS,
  );
};

/** Codex's own text for the 401 (its HTTP detail, else its message): the error's details. */
const codexUnauthorizedDetails = (params: Readonly<JsonObject>): string | null => {
  const error = asObject(params.error);
  return asString(error?.additionalDetails) ?? asString(error?.message);
};

type CodexSignInFailurePhase = "checking" | "passed" | "reported";

type CodexSignInFailureThread = Pick<CodexThread, "client" | "runId" | "activeTurnId" | "interrupt" | "markTurnFailed">;

/**
 * A Codex turn that meets a 401 because Codex is not signed in (autobyteus-22 S-B1). On the turn's first 401 retry
 * notice it asks Codex (`account/read`, on the thread's own app-server). Only an explicit `signedOut` reading for a
 * turn that is still active ends the turn: interrupt it, emit one `RUNTIME_NOT_SIGNED_IN` error, mark it failed. Any
 * other reading, a failed read, or a turn that ended meanwhile leaves Codex's own errors as they are.
 *
 * One state, for the latest turn that met a 401; another turn's first 401 replaces it.
 */
export class CodexSignInFailure {
  private state: Readonly<{ turnId: string; phase: CodexSignInFailurePhase }> | null = null;

  constructor(
    private readonly thread: CodexSignInFailureThread,
    private readonly emit: (event: CodexLocalDerivedEventInput) => void,
  ) {}

  /** A 401 retry notice for the active turn `turnId`. The first one for a turn starts the check; later ones do nothing. */
  observeUnauthorized(turnId: string, params: Readonly<JsonObject>): void {
    if (this.state?.turnId === turnId) return;
    this.state = Object.freeze({ turnId, phase: "checking" });
    void this.check(turnId, codexUnauthorizedDetails(params));
  }

  /** The turn's sign-in check is still running: its 401 retry notices are not shown. */
  isChecking(turnId: string): boolean {
    return this.state?.turnId === turnId && this.state.phase === "checking";
  }

  /** The turn ended as not signed in: Codex's own errors and end for it are not shown. */
  isReported(turnId: string): boolean {
    return this.state?.turnId === turnId && this.state.phase === "reported";
  }

  private async check(turnId: string, details: string | null): Promise<void> {
    let readingState: string;
    try {
      readingState = (await readCodexAccountSignIn(this.thread.client)).state;
    } catch {
      readingState = "unreadable";
    }
    if (this.state?.turnId !== turnId) return;
    if (readingState !== "signedOut" || this.thread.activeTurnId !== turnId) {
      this.state = Object.freeze({ turnId, phase: "passed" });
      logger.info(`Run '${this.thread.runId}': Codex turn '${turnId}' got a 401; sign-in reading '${readingState}', turn ${this.thread.activeTurnId === turnId ? "active" : "ended"}: Codex's own error stands.`);
      return;
    }
    // Recorded before the interrupt, so the handler drops whatever end Codex sends for this turn meanwhile.
    this.state = Object.freeze({ turnId, phase: "reported" });
    logger.info(`Run '${this.thread.runId}': Codex turn '${turnId}' got a 401 and Codex is not signed in: ${RUNTIME_NOT_SIGNED_IN}.`);
    try {
      await this.thread.interrupt(turnId);
    } catch (error) {
      logger.warn(`Run '${this.thread.runId}': interrupting Codex turn '${turnId}' after ${RUNTIME_NOT_SIGNED_IN} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    this.emit({
      method: CodexThreadEventName.ERROR,
      params: {
        code: RUNTIME_NOT_SIGNED_IN,
        message: runtimeNotSignedInText(RuntimeKind.CODEX_APP_SERVER, null),
        ...(details ? { details } : {}),
        error_scope: "turn",
        error_effect: "terminal",
        turn_id: turnId,
      },
    });
    this.thread.markTurnFailed(turnId);
  }
}
