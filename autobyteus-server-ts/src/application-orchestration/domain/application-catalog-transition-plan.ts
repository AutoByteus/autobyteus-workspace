import type {
  ApplicationBundleCatalogCandidate,
} from "../../application-bundles/services/application-bundle-service.js";

export type ApplicationCatalogTransitionPlan = Readonly<{
  oldApplicationIds: readonly string[];
  currentApplicationIds: readonly string[];
  /** Old valid applications that are not valid in the candidate (gone, or now invalid). */
  removedApplicationIds: readonly string[];
  addedApplicationIds: readonly string[];
  /**
   * Gone applications: old applications, valid or unlisted, that the candidate has neither as a valid application nor
   * as an invalid-manifest diagnostic (GLOSSARY "Gone application"). An application whose manifest only became invalid
   * is not gone.
   */
  goneApplicationIds: readonly string[];
}>;

export const buildApplicationCatalogTransitionPlan = (input: Readonly<{
  oldApplicationIds: Iterable<string>;
  /**
   * The other known applications of the same package (or application), which the live catalog does not list as valid:
   * its invalid-manifest diagnostics, and for a removal the stored ones too.
   */
  oldUnlistedApplicationIds: Iterable<string>;
  candidate: ApplicationBundleCatalogCandidate;
}>): ApplicationCatalogTransitionPlan => {
  const oldApplicationIds = [...new Set(input.oldApplicationIds)].sort();
  const currentApplicationIds = [...new Set(
    input.candidate.applications.map((application) => application.id),
  )].sort();
  const oldSet = new Set(oldApplicationIds);
  const currentSet = new Set(currentApplicationIds);
  const candidateInvalidSet = new Set(input.candidate.diagnostics.map((diagnostic) => diagnostic.applicationId));
  const everyOldApplicationId = [...new Set([...oldApplicationIds, ...input.oldUnlistedApplicationIds])].sort();
  return Object.freeze({
    oldApplicationIds: Object.freeze(oldApplicationIds),
    currentApplicationIds: Object.freeze(currentApplicationIds),
    removedApplicationIds: Object.freeze(oldApplicationIds.filter((id) => !currentSet.has(id))),
    addedApplicationIds: Object.freeze(currentApplicationIds.filter((id) => !oldSet.has(id))),
    goneApplicationIds: Object.freeze(
      everyOldApplicationId.filter((id) => !currentSet.has(id) && !candidateInvalidSet.has(id)),
    ),
  });
};
