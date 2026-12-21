/**
 * The per-case bound of an architecture test that reads a whole source tree synchronously (a package's `src` or
 * `tests`, the web app, the repository). Its work grows with the repository and slows with the machine's load, past
 * vitest's default 5 s, so the bound belongs to the work; it is not a timing assertion. Measured: the slowest such case
 * 4.3 s alone and 4.8 s in the full unit run (autobyteus-144, 2026-12-21); the repository scan 3–11 s alone
 * (autobyteus-137); one case 1.7 s alone and 18 s in a loaded round (autobyteus-142).
 */
export const WHOLE_TREE_SCAN_TIMEOUT_MS = 60_000;
