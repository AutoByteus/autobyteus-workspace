/**
 * Case IDs of the mobile-shell probe (`mobile-shell-probe.mjs`) and the `*-cases.mjs` modules it imports. The probe keys
 * each result by its ID, so a second case with the same ID would overwrite the first and hide its result
 * (autobyteus-434 DR-001); the probe refuses duplicates before any stack starts.
 *
 * Two forms:
 * - `MSP-<n>`: the existing cases (kept as they are);
 * - `MSP-<ticket>-<n>`: every new case (autobyteus-546 A11). The ticket number makes two parallel tickets' IDs differ by
 *   construction, so they cannot meet when their branches merge; the check below still catches a mistake.
 * Cases are found by `runCase('ID'` and the stopped-delegator module's `journey('ID'` (it runs each through runCase; the
 * base merge of 1e8b6e5d0a met two modules on MSP-53…55, which a literal-only check did not see, autobyteus-461).
 */
export const CASE_ID_PATTERN = /(?:runCase|journey)\('([A-Z]+-\d+(?:-\d+)?)'/g;

/**
 * The `*-cases.mjs` modules a probe source imports, as the relative specifiers it imports them by (`./a-cases.mjs`,
 * `../orgs/b-cases.mjs`: the case modules sit in their feature groups' folders, autobyteus-823). Resolve each against the
 * probe's folder.
 */
export const caseModulesOf = (probeSource) =>
  [...probeSource.matchAll(/from '(\.{1,2}\/[^']*-cases\.mjs)'/g)].map((match) => match[1]);

/** The IDs found in more than one place: `[id, [file, …]]`, for sources given as `{ name, text }`. */
export const duplicateCaseIds = (sources) => {
  const seen = new Map();
  for (const { name, text } of sources) {
    for (const [, id] of text.matchAll(CASE_ID_PATTERN)) seen.set(id, [...(seen.get(id) ?? []), name]);
  }
  return [...seen].filter(([, files]) => files.length > 1);
};
