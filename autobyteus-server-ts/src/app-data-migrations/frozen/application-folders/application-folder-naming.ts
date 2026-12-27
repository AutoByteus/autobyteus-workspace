import { parseReleasedCanonicalApplicationId } from "./released-application-storage-key.js";

/*
 * Frozen copy (autobyteus-732, autobyteus-978): how record A names an application's folder, from
 * `application-storage/stores/application-folder-store.ts`, for the migrations that add rows to it.
 */

/** A short folder name: the app's local ID when it is one, lower-cased; else `app`. */
const SAFE_FOLDER_NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/;

export const preferredFolderName = (applicationId: string): string => {
  const localId = (parseReleasedCanonicalApplicationId(applicationId)?.localApplicationId ?? applicationId).trim().toLowerCase();
  return SAFE_FOLDER_NAME.test(localId) ? localId : "app";
};

/** The preferred name, then `-2`, `-3`, … until one is free. */
export const freeFolderName = (preferred: string, isTaken: (name: string) => boolean): string => {
  let name = preferred;
  for (let suffix = 2; isTaken(name); suffix += 1) name = `${preferred}-${suffix}`;
  return name;
};
