import type { ApplicationTranslations } from "@autobyteus/application-sdk-contracts";
import type { ApplicationPackageSourceKind } from "../../application-packages/types.js";
import type { ApplicationRefusal } from "./application-catalog-snapshot.js";

/**
 * An installed application the node refused (autobyteus-816, Data Contract B): one per catalog diagnostic, joined with
 * the registry entry of its package. As for runnable apps, LOCAL_PATH identifiers encode the folder path;
 * the project folder identifies a matching source manifest, not the package root. Only the diagnostic text is restricted to the owner.
 */
export type UnavailableApplication = {
  applicationId: string;
  localApplicationId: string;
  projectFolder: string | null;
  packageId: string;
  /** The listing record's name, else the manifest's name, else the local application id. */
  name: string;
  /** The manifest's texts in other languages, when valid. */
  translations: ApplicationTranslations | null;
  /** The listing record's version; null for file, folder and built-in installs. */
  installedVersion: string | null;
  sourceKind: ApplicationPackageSourceKind;
  removable: boolean;
  /** LISTING only. */
  listingId: string | null;
  /** FILE only. */
  fileName: string | null;
  refusal: ApplicationRefusal;
  /** The node's message; it may name node paths, so the API gives it to the owner only. */
  detail: string;
};
