import { createHash } from "node:crypto";

/*
 * Frozen copy (autobyteus-978): a definition's folder name under `semantic/` and `episodic/`, from
 * `agent-memory/store/definition-folder-name.ts` as released with application memory. The migration names the folders
 * of data written before it by this rule.
 */

/** An encoded definition ID up to this length is the folder name itself: the 255-byte file name limit (autobyteus-576 DEC-001). */
const MAX_FULL_DEFINITION_FOLDER_NAME_BYTES = 255;
/** A longer one keeps this many leading bytes, then `#` and a hash of the ID. */
const SHORTENED_DEFINITION_FOLDER_PREFIX_BYTES = 120;
const SHORTENED_DEFINITION_FOLDER_HASH_LENGTH = 16;

/**
 * At most the first `maxBytes` of `encodeURIComponent(id)`, cut between characters: never inside a `%XX` escape nor
 * between the escapes of one multi-byte character, so the prefix always decodes (N-13).
 */
const encodedPrefix = (id: string, maxBytes: number): string => {
  let prefix = "";
  for (const character of id) {
    const encoded = encodeURIComponent(character);
    if (prefix.length + encoded.length > maxBytes) break;
    prefix += encoded;
  }
  return prefix;
};

/** The definition ID URI-encoded; above 255 bytes its first 120 bytes, `#` and 16 hex characters of its SHA-256. */
export const releasedDefinitionFolderName = (agentDefinitionId: string): string => {
  const id = agentDefinitionId.trim();
  if (!id) throw new Error("agentDefinitionId is required.");
  const encoded = encodeURIComponent(id);
  const name = encoded.length <= MAX_FULL_DEFINITION_FOLDER_NAME_BYTES
    ? encoded
    : `${encodedPrefix(id, SHORTENED_DEFINITION_FOLDER_PREFIX_BYTES)}#${createHash("sha256").update(id).digest("hex").slice(0, SHORTENED_DEFINITION_FOLDER_HASH_LENGTH)}`;
  if (name === "." || name === "..") throw new Error("agentDefinitionId is invalid.");
  return name;
};
