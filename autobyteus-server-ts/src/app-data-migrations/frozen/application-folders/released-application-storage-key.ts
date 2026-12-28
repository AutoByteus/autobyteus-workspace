import crypto from "node:crypto";

/*
 * Frozen copy (autobyteus-732): the released rule that named an application's storage folder,
 * `applications/<key>/`, from `application-storage/utils/application-storage-paths.ts` and the canonical application
 * ID parser of `application-bundles/utils/application-bundle-identity.ts` as released before short folders. Current code
 * no longer computes these names; only the folder migration needs them, to know a folder's old name.
 */

const MAX_APPLICATION_STORAGE_SEGMENT_LENGTH = 200;
const STORAGE_ID_HINT_MAX_LENGTH = 48;
const APPLICATION_ID_PREFIX = "bundle-app__";
const PART_DELIMITER = "__";

/** The released canonical application ID parser: `bundle-app__<hex package id>__<hex local id>`. */
export const parseReleasedCanonicalApplicationId = (
  value: string,
): { packageId: string; localApplicationId: string } | null => {
  const normalized = value.trim();
  if (!normalized.startsWith(APPLICATION_ID_PREFIX)) return null;
  const parts = normalized.slice(APPLICATION_ID_PREFIX.length).split(PART_DELIMITER);
  if (parts.length !== 2 || parts.some((part) => !part)) return null;
  try {
    const [packageId, localApplicationId] = parts.map((part) => Buffer.from(part, "hex").toString("utf-8"));
    return { packageId: packageId!, localApplicationId: localApplicationId! };
  } catch {
    return null;
  }
};

const normalizeApplicationId = (applicationId: string): string => {
  const normalized = encodeURIComponent(applicationId.trim());
  if (!normalized) throw new Error("applicationId is required.");
  return normalized;
};

const normalizeStorageHint = (value: string): string => {
  const encoded = encodeURIComponent(value.trim())
    .replaceAll("%", "_")
    .replaceAll(/_+/g, "_")
    .replaceAll(/^_+|_+$/g, "");
  if (!encoded) return "app";
  return encoded.slice(0, STORAGE_ID_HINT_MAX_LENGTH);
};

/** The released folder name of an application: its encoded ID, or a hashed form above 200 characters. */
export const releasedApplicationStorageKey = (applicationId: string): string => {
  const normalized = normalizeApplicationId(applicationId);
  if (normalized.length <= MAX_APPLICATION_STORAGE_SEGMENT_LENGTH) return normalized;
  const parsedCanonicalId = parseReleasedCanonicalApplicationId(applicationId);
  const hintSource = parsedCanonicalId?.localApplicationId ?? applicationId;
  const keyPrefix = parsedCanonicalId ? "bundle-app" : "app";
  const digest = crypto.createHash("sha256").update(normalized).digest("hex");
  return `${keyPrefix}__${normalizeStorageHint(hintSource)}__${digest}`;
};
