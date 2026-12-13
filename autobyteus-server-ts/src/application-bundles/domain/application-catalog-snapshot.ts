import type { ApplicationBundle } from "./models.js";

/**
 * Why the node refused an installed application (autobyteus-816, Data Contract A). A contract version lower than this
 * node's is MADE_FOR_OLDER_AUTOBYTEUS, a higher one NEEDS_NEWER_AUTOBYTEUS; anything else is INVALID.
 */
export type ApplicationRefusal = "MADE_FOR_OLDER_AUTOBYTEUS" | "NEEDS_NEWER_AUTOBYTEUS" | "INVALID";

export type ApplicationCatalogDiagnostic = {
  applicationId: string;
  localApplicationId: string;
  packageId: string;
  packageRootPath: string;
  applicationRootPath: string;
  message: string;
  refusal: ApplicationRefusal;
  /** The manifest's `name` when `application.json` reads as JSON with a non-empty string name, else null. */
  name: string | null;
  discoveredAt: string;
};

export type ApplicationCatalogSnapshot = {
  applications: ApplicationBundle[];
  diagnostics: ApplicationCatalogDiagnostic[];
  refreshedAt: string;
};
