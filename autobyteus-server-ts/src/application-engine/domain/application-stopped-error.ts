export const APPLICATION_STOPPED = "APPLICATION_STOPPED" as const;

/**
 * The user stopped this application (record C, autobyteus-732): nothing but Enter starts it. Raised by the launcher's
 * `ensureReady`; the tool lane, page routes and artifact delivery map this one error.
 */
export class ApplicationStoppedError extends Error {
  readonly code = APPLICATION_STOPPED;

  constructor(readonly applicationId: string, readonly applicationName: string) {
    super(`${applicationName} is stopped. Open it in AutoByteus to use its tools.`);
    this.name = "ApplicationStoppedError";
  }
}
