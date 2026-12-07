// Historical, migration-only (autobyteus-737). `<data>/extensions/state.json` as released from autobyteus-516 through
// v1.5.15: a JSON object `{ "<extension id>": { "enabled": true|false } }`, the only fact AutoByteus keeps per extension.
// Owned by `20261206_extension_private_network_tailscale_id`; current runtime must not import it.

/** The released file's entries, every value kept exactly as read (an entry this migration does not move stays as it is). */
export type ReleasedExtensionStates = Record<string, unknown>;

/** The released file read strictly as an object; `null` when it is not one (the migration then leaves it as it is). */
export const readReleasedExtensionStates = (raw: string): ReleasedExtensionStates | null => {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return null; }
  return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as ReleasedExtensionStates : null;
};

/** The released writer's form: the object on one line, then a newline. */
export const writeReleasedExtensionStates = (states: ReleasedExtensionStates): string => `${JSON.stringify(states)}\n`;
