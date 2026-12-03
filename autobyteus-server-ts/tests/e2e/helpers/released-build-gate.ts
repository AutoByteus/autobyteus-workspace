import { realpathSync } from "node:fs";

/**
 * A gate setting that names a built file, as its real path; "" when the setting is unset, blank or names nothing.
 * The setting is read before it is resolved: `realpathSync("")` answers the current folder, which opened
 * message-sender-upgrade's gate for every whole E2E run with the variable unset (autobyteus-697 I-4, FU-623-03).
 * Real paths, because a build's app.js starts only when its `import.meta.url` equals `process.argv[1]` (on macOS
 * `/tmp` is `/private/tmp`).
 */
export const builtFileSetting = (setting: string | undefined): string => {
  const named = setting?.trim();
  if (!named) return "";
  try { return realpathSync(named); } catch { return ""; }
};
