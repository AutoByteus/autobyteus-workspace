import path from "node:path";
import { randomUUID } from "node:crypto";
import { extension as mimeExtension, lookup as mimeLookup } from "mime-types";
export const CONTEXT_FILE_DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
/**
 * The multipart file-size limit of a context-file upload route: none (autobyteus-673 SR-004, no size limit; the node's
 * free disk is the bound). Every multipart route passes it explicitly as `request.file({ limits: { fileSize } })` and
 * never omits it: `@fastify/multipart` otherwise caps a file at the app's body limit, 1 MiB (AR-001).
 */
export const CONTEXT_FILE_MULTIPART_FILE_SIZE = Number.POSITIVE_INFINITY;

/** A declared MIME type in its plain `type/subtype` form; anything else (parameters, junk) is not taken. */
const plainMimeType = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i;

/**
 * The type of a context file: any file is accepted (autobyteus-101 REQ-001), so this only records what it is. The
 * extension's type (`mime-types`) comes first; else the type the uploading device declared; else
 * `application/octet-stream`. Never null.
 */
export const contextFileMimeType = (nameOrPath: string, declared?: string | null): string => {
  const fromExtension = mimeLookup(nameOrPath);
  if (fromExtension) return fromExtension;
  const declaredType = declared?.trim() ?? "";
  return plainMimeType.test(declaredType) ? declaredType.toLowerCase() : "application/octet-stream";
};

const sanitizeFilenameStem = (filename: string): string => {
  const stem = path.parse(filename).name
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[-_.]+|[-_.]+$/g, "");
  return stem || "file";
};

const MAX_STORED_EXTENSION_LENGTH = 16;
const sanitizeExtension = (extension: string): string =>
  extension.replace(/[^a-zA-Z0-9]+/g, "").toLowerCase().slice(0, MAX_STORED_EXTENSION_LENGTH);

/**
 * The stored extension: the name's own (`app.log` stays `.log` whatever its declared type, REQ-002); the type's only when
 * the name has none.
 */
const storedExtension = (filename: string, mimetype: string): string => {
  const extension = sanitizeExtension(path.extname(filename).replace(/^\./, ""))
    || sanitizeExtension(String(mimeExtension(mimetype) || ""));
  return extension ? `.${extension}` : "";
};

export const buildStoredFilename = (filename: string, mimetype: string): string => {
  const token = randomUUID().replace(/-/g, "").slice(0, 12);
  const stem = sanitizeFilenameStem(filename).slice(0, 80);
  return `ctx_${token}__${stem}${storedExtension(filename, mimetype)}`;
};
