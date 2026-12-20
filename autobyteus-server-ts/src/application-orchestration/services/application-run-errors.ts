import { applicationErrorText, keyProblemOfError } from "autobyteus-ts/secrets/key-problem.js";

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
