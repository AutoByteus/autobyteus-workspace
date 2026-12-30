/**
 * Drops the one instance a service keeps per process, so its next `getInstance()` builds a new one, as in a new
 * process. Production never does this, so the services have no method for it.
 */
export const forgetProcessInstance = (...owners: readonly object[]): void => {
  for (const owner of owners) {
    if (!("instance" in owner)) throw new Error("This service keeps no process instance under the name 'instance'.");
    owner.instance = null;
  }
};
