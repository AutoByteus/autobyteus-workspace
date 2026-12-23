/** The refusals an application package action reports (design-spec C-4); the transport maps the code to its own status. */
export type ApplicationPackageErrorCode =
  | "APPLICATION_LISTING_NOT_VERIFIED"
  | "APPLICATION_NOT_LISTED"
  | "APPLICATION_NEEDS_NEWER_AUTOBYTEUS"
  | "APPLICATION_ALREADY_INSTALLED"
  | "APPLICATION_NOT_INSTALLED"
  | "APPLICATION_BUSY"
  | "APPLICATION_FILE_NOT_CHECKED"
  | "APPLICATION_PACKAGE_REFUSED";

export class ApplicationPackageError extends Error {
  constructor(
    readonly code: ApplicationPackageErrorCode,
    message: string,
    /** For `APPLICATION_ALREADY_INSTALLED` from a package file: the application the file would replace. */
    readonly application: Readonly<{ packageId: string; name: string }> | null = null,
  ) {
    super(message);
  }
}

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));
