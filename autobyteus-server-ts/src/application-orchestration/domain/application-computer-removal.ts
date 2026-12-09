/** Why all of an application's computers go: it was stopped (reported), or its package was removed (not reported). */
export type ApplicationComputersRemovalReason = "application_stopped" | "application_removed";

/** A computer that could not be removed; `computerId: null`: the application's computers could not be listed. */
export type ApplicationComputerRemovalFailure = Readonly<{ computerId: string | null; error: unknown }>;

/**
 * What application orchestration asks of the host's computers (autobyteus-752 SR-006): Stop and package removal remove
 * an application's computers; the backend's deletion of a binding removes that binding's. Declared here, by the owners
 * that ask it (run control, catalog transition, the host service), and implemented by `application-computers/`, so
 * orchestration never imports that module.
 */
export interface ApplicationComputerRemoval {
  /** Removes all of the application's computers; never throws, returns the ones that could not be removed. */
  removeAll(applicationId: string, reason: ApplicationComputersRemovalReason): Promise<readonly ApplicationComputerRemovalFailure[]>;
  /**
   * Removes the computers one binding's runs created (`run_deleted`, not reported; SR-004), for the backend's deletion
   * of that binding before its lookup rows go; never throws, returns the ones that could not be removed.
   */
  removeBindingComputers(applicationId: string, bindingId: string): Promise<readonly ApplicationComputerRemovalFailure[]>;
}
