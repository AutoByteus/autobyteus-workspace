/** Only the SDK's own sentences. A node may send the same code, with a reason of its own. */
export const SDK_FAILURE_MESSAGES = {
  service_unavailable: "This AutoByteus has no conversation service, or it could not be reached.",
  connection_failed: "The application agent connection transport failed.",
  connection_invalid: "The application agent connection protocol was invalid.",
  input_not_sent: "Application agent input was rejected.",
};
export type SdkFailure = keyof typeof SDK_FAILURE_MESSAGES;

const failures = new WeakMap<Error, SdkFailure>();

export const sdkFailure = <E extends Error>(error: E, kind: SdkFailure): E => {
  failures.set(error, kind);
  return error;
};

export const sdkFailureOf = (error: unknown): SdkFailure | null =>
  error instanceof Error ? failures.get(error) ?? null : null;
