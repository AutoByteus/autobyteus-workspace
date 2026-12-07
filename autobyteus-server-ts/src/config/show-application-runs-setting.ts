import { appConfigProvider } from "./app-config-provider.js";

/**
 * Server setting "Show application runs" (autobyteus-732, record I): `true` lists the runs and folders of installed
 * applications in the run list and Workspaces, labelled with their app.
 */
export const SHOW_APPLICATION_RUNS_SETTING_KEY = "AUTOBYTEUS_SHOW_APPLICATION_RUNS";

const parse = (rawValue: string | undefined): boolean | null => {
  const normalized = rawValue?.trim().toLowerCase();
  return normalized === "true" ? true : normalized === "false" ? false : null;
};

/** Read on each use, so a changed setting applies to the next list. Absent or anything else means off. */
export const readShowApplicationRuns = (
  rawValue: string | undefined = appConfigProvider.config.get(SHOW_APPLICATION_RUNS_SETTING_KEY),
): boolean => parse(rawValue) === true;

export const normalizeShowApplicationRunsForPersistence = (rawValue: string): [true, string] | [false, string] => {
  const parsed = parse(rawValue);
  return parsed === null
    ? [false, "Show application runs must be true or false."]
    : [true, String(parsed)];
};
