import { applicationErrorText, keyProblemOfError } from "autobyteus-ts/secrets/key-problem.js";
import type { ApplicationExecutionInputDisposition } from "../../application-platform/execution/application-execution-scope-contracts.js";

const errorText = (error: unknown): string => error instanceof Error ? error.message : String(error);

/** Only this text, not the exception or its cause, belongs in an application's stored or published failure. */
export const applicationFailureText = (error: unknown): string =>
  applicationErrorText(errorText(error), keyProblemOfError(error));

/** Keep ordinary errors (in particular, SDK error codes) intact. */
export const throwApplicationRunError = (error: unknown): never => {
  const problem = keyProblemOfError(error);
  if (!problem) throw error;
  throw new Error(applicationErrorText(errorText(error), problem));
};

/** Initial and later inputs, for agents and Team members, share this boundary. */
export const requireAcceptedInput = async (runId: string, post: Promise<ApplicationExecutionInputDisposition>): Promise<void> => {
  const result = await post.catch(throwApplicationRunError);
  if (result.kind === "NOT_AVAILABLE") throw new Error(`Application runtime '${runId}' is not available.`);
  if (result.kind === "REJECTED") {
    throw new Error(applicationErrorText(result.message, result.keyProblem) ?? "Application runtime rejected the input.");
  }
};
