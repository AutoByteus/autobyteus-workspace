import type { ApplicationRefusal } from "../domain/application-catalog-snapshot.js";

const WHOLE_NUMBER = /^\d+$/;

/**
 * The refusal of a contract version that is not this node's (autobyteus-816, Data Contract A): a lower declared
 * version was made for an older AutoByteus, a higher one needs a newer AutoByteus. A version that is not a whole
 * number cannot be compared, so the application is INVALID.
 */
export const contractVersionRefusal = (declared: string, host: string): ApplicationRefusal => {
  if (!WHOLE_NUMBER.test(declared) || !WHOLE_NUMBER.test(host)) return "INVALID";
  const declaredNumber = Number(declared);
  const hostNumber = Number(host);
  if (declaredNumber < hostNumber) return "MADE_FOR_OLDER_AUTOBYTEUS";
  if (declaredNumber > hostNumber) return "NEEDS_NEWER_AUTOBYTEUS";
  return "INVALID";
};
