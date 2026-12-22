import { containsTerm } from "../index/memory-text-normalizer.js";
import { maskSecrets } from "./secret-masker.js";

const SNIPPET_LINES = 3;
const SNIPPET_LINE_CHARACTERS = 200;

/**
 * The lines a match shows, in both memories: from the first line that holds a search term (else from the first line),
 * at most 3 non-blank lines of 200 characters each, secrets masked.
 */
export const snippetOf = (lines: readonly string[], terms: readonly string[]): string => {
  const trimmed = lines.map((line) => line.trim());
  const firstHit = Math.max(0, trimmed.findIndex((line) => terms.some((term) => containsTerm(line, term))));
  // Masked before a line is cut to its display length, so a cut never leaves part of a secret (C-06).
  return trimmed.slice(firstHit).filter((line) => line.length > 0).slice(0, SNIPPET_LINES)
    .map((line) => maskSecrets(line).slice(0, SNIPPET_LINE_CHARACTERS)).join("\n");
};
