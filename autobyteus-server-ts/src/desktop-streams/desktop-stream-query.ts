import { isDesktopMode, type DesktopMode } from "./rfb-viewer-input-filter.js";

/** A desktop stream's parsed query: its mode and the route's subject values (for example `computerId`). */
export type DesktopStreamQuery = Readonly<{ mode: DesktopMode; subject: Readonly<Record<string, string>> }>;

/** The keys a route allows besides `mode`: each subject key exactly once, each optional key at most once. */
export type DesktopStreamQueryKeys = Readonly<{ subject: readonly string[]; optional: readonly string[] }>;

/**
 * A desktop stream's query: exactly one `mode` (`view` or `control`), exactly one non-empty value for each subject
 * key, and at most one of each optional key (the gate's access token). Anything else, including a host, port, target
 * or URL, refuses the request (`null`).
 */
export const parseDesktopStreamQuery = (requestUrl: string, keys: DesktopStreamQueryKeys): DesktopStreamQuery | null => {
  let params: URLSearchParams;
  try {
    params = new URL(requestUrl, "http://autobyteus.local").searchParams;
  } catch {
    return null;
  }
  const allowed = new Set(["mode", ...keys.subject, ...keys.optional]);
  if ([...params.keys()].some((key) => !allowed.has(key))) return null;
  if (keys.optional.some((key) => params.getAll(key).length > 1)) return null;
  const modes = params.getAll("mode");
  if (modes.length !== 1 || !isDesktopMode(modes[0]!)) return null;
  const subject: Record<string, string> = {};
  for (const key of keys.subject) {
    const values = params.getAll(key);
    if (values.length !== 1 || !values[0]) return null;
    subject[key] = values[0];
  }
  return Object.freeze({ mode: modes[0], subject: Object.freeze(subject) });
};
