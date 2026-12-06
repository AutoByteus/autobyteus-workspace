export const APPLICATION_STORAGE_NOT_MIGRATED = "APPLICATION_STORAGE_NOT_MIGRATED";
export const APPLICATION_STORAGE_NOT_MIGRATED_TEXT = "Applications are being prepared. Restart AutoByteus if this stays.";

/**
 * Applications are held back: their folders may still have their released long names (autobyteus-732, migration
 * `20261204_application_short_folders`, capability `application_storage`). The folder store throws this one error
 * before it reads or writes a folder record, and each consumer states it: the platform holds (no storage preparation,
 * no recovery, no app start), application routes answer 503 with the code, catalog transitions refuse, and the
 * Applications page shows the text.
 */
export class ApplicationStorageNotMigratedError extends Error {
  readonly code = APPLICATION_STORAGE_NOT_MIGRATED;

  constructor() {
    super(APPLICATION_STORAGE_NOT_MIGRATED_TEXT);
    this.name = "ApplicationStorageNotMigratedError";
  }
}

/**
 * The `application_storage` capability. Pending until the startup owner (`startup/app-data-capability-readiness.ts`)
 * applies the migration runner's answer, which happens before the application platform is built.
 */
let applicationStorageReady = false;

export const configureApplicationStorageCapability = (ready: boolean): void => {
  applicationStorageReady = ready;
};

export const isApplicationStorageReady = (): boolean => applicationStorageReady;

/** Called by the folder store before every read or write of a folder record. */
export const requireApplicationStorageReady = (): void => {
  if (!applicationStorageReady) throw new ApplicationStorageNotMigratedError();
};
