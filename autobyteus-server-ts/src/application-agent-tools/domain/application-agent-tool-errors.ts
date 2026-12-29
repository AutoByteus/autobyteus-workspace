import type { DeclaredAgentToolPayloadError } from "../../declared-agent-tools/declared-agent-tool-payload.js";

export type ApplicationAgentToolErrorCode =
  | "APPLICATION_TOOL_INVALID_INPUT"
  | "APPLICATION_TOOL_UNAVAILABLE"
  | "APPLICATION_TOOL_STALE_ROUTE"
  | "APPLICATION_TOOL_EXECUTION_FAILED"
  | "APPLICATION_TOOL_INVALID_RESULT"
  /** The user stopped the application (autobyteus-732); the message names it and says to open it. */
  | "APPLICATION_STOPPED";

export class ApplicationAgentToolError extends Error {
  constructor(
    readonly code: ApplicationAgentToolErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ApplicationAgentToolError";
  }
}

export const applicationAgentToolSafeFailure = (
  error: unknown,
): ApplicationAgentToolError => error instanceof ApplicationAgentToolError
  ? error
  : new ApplicationAgentToolError(
      "APPLICATION_TOOL_EXECUTION_FAILED",
      "Application tool execution failed.",
      { cause: error },
    );

/** A refused payload of a call, as the application tool error that the caller reads. */
export const applicationAgentToolPayloadFailure = (
  error: DeclaredAgentToolPayloadError,
): ApplicationAgentToolError => error.kind === "input"
  ? new ApplicationAgentToolError(
      "APPLICATION_TOOL_INVALID_INPUT",
      "Application tool arguments do not satisfy the declared input schema.",
      { cause: error },
    )
  : new ApplicationAgentToolError(
      "APPLICATION_TOOL_INVALID_RESULT",
      "Application tool returned an invalid result.",
      { cause: error },
    );
