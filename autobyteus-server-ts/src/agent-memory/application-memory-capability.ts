/**
 * The `application_memory` capability: an application's agents keep their memory in the application's own folder. It is
 * held back until the released memory of applications has been moved there; while it is off, every run's memory home is
 * the platform's, so nothing is written beside memory that is still to move. Pending until the startup owner
 * (`startup/app-data-capability-readiness.ts`) applies the migration runner's answer.
 */
let applicationMemoryReady = false;

export const configureApplicationMemoryCapability = (ready: boolean): void => {
  applicationMemoryReady = ready;
};

export const isApplicationMemoryReady = (): boolean => applicationMemoryReady;
