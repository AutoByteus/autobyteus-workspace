import { createHash } from "node:crypto";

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

/**
 * One agent definition's folder name under `semantic/` and `episodic/` of every memory home (DEC-016), the only rule
 * for it: the URI-encoded definition ID when it is at most 255 bytes, the file name limit; otherwise its first 120 bytes
 * (cut between characters, never inside a `%XX`), `#`, and the first 16 hex characters of the ID's SHA-256.
 * `encodeURIComponent` output is ASCII, so its length is its byte count, and it always escapes `#`, so a shortened name
 * never equals a full one. It also escapes `/` and `\`, so a name is one path segment.
 * Application-bundled team-local IDs hold the bundle's path in hex and need the short form.
 */
export const definitionFolderName = (agentDefinitionId: string): string => {
  const id = agentDefinitionId.trim();
  if (!id) throw new Error("agentDefinitionId is required.");
  const encoded = encodeURIComponent(id);
  const name = encoded.length <= MAX_FULL_DEFINITION_FOLDER_NAME_BYTES
    ? encoded
    : `${encodedPrefix(id, SHORTENED_DEFINITION_FOLDER_PREFIX_BYTES)}#${createHash("sha256").update(id).digest("hex").slice(0, SHORTENED_DEFINITION_FOLDER_HASH_LENGTH)}`;
  if (name === "." || name === "..") throw new Error("agentDefinitionId is invalid.");
  return name;
};

/**
 * The definition ID a folder name of the rule above says, or null when it says none: a shortened name (the only kind
 * holding `#`) cannot be read back, and neither can a name the rule never made.
 */
export const definitionIdOfFolderName = (folderName: string): string | null => {
  if (folderName.includes("#")) return null;
  try {
    return decodeURIComponent(folderName);
  } catch {
    return null;
  }
};
