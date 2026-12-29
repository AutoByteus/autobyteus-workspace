import fs from "node:fs";
import path from "node:path";
import {
  APPLICATION_FRONTEND_SDK_CONTRACT_VERSION,
  APPLICATION_MANIFEST_VERSION,
  type ApplicationManifest,
  type ApplicationExecutionResourceSlotDeclaration,
  type ApplicationBundleExecutionResourceRef,
  type ApplicationExecutionResourceKind,
  type ApplicationAgentToolDeclaration,
  type ApplicationConfigurationFieldDeclaration,
  type ApplicationTranslations,
  parseApplicationAgentToolDeclarations,
  parseApplicationConfigurationFields,
  parseApplicationRequiredExtensions,
  parseApplicationTranslations,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationRefusal } from "../domain/application-catalog-snapshot.js";
import { contractVersionRefusal } from "./application-contract-refusal.js";

export const APPLICATION_MANIFEST_FILE_NAME = "application.json";

const SLOT_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;
const EXECUTION_RESOURCE_KINDS = new Set<ApplicationExecutionResourceKind>(["AGENT", "AGENT_TEAM"]);
type ParsedManifest = {
  id: string;
  name: string;
  description: string | null;
  translations: ApplicationTranslations | null;
  iconRelativePath: string | null;
  entryHtmlRelativePath: string;
  backendBundleManifestRelativePath: string;
  executionResourceSlots: ApplicationExecutionResourceSlotDeclaration[];
  agentTools: readonly ApplicationAgentToolDeclaration[];
  configurationFields: readonly ApplicationConfigurationFieldDeclaration[];
  requiredExtensions: readonly string[];
};

export class ApplicationManifestParseError extends Error {
  /** Set only for a contract version that is not this node's (autobyteus-816); any other parse error is INVALID. */
  readonly refusal: ApplicationRefusal | undefined;

  constructor(message: string, refusal?: ApplicationRefusal) {
    super(message);
    this.name = "ApplicationManifestParseError";
    this.refusal = refusal;
  }
}

const normalizeRequiredString = (value: unknown, fieldName: string): string => {
  if (typeof value !== "string") {
    throw new ApplicationManifestParseError(`${fieldName} must be a string.`);
  }
  const normalized = value.trim();
  if (!normalized) {
    throw new ApplicationManifestParseError(`${fieldName} is required.`);
  }
  return normalized;
};

const normalizeOptionalString = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};

const hasOwnField = (
  record: Record<string, unknown>,
  candidateFieldName: string,
): boolean => Object.prototype.hasOwnProperty.call(record, candidateFieldName);

const rejectUnknownFields = (
  record: Record<string, unknown>,
  allowedFields: readonly string[],
  fieldName: string,
): void => {
  const allowed = new Set(allowedFields);
  const unknown = Object.keys(record).find((key) => !allowed.has(key));
  if (unknown) {
    throw new ApplicationManifestParseError(`${fieldName} contains unsupported key '${unknown}'.`);
  }
};

const rejectLegacyField = (
  record: Record<string, unknown>,
  fieldName: string,
  legacyFieldName: string,
  replacementFieldName: string,
): void => {
  if (hasOwnField(record, legacyFieldName)) {
    throw new ApplicationManifestParseError(
      `${fieldName}.${legacyFieldName} is no longer supported. Use ${fieldName}.${replacementFieldName}.`,
    );
  }
};

const normalizeBundleRelativePath = (
  bundleRootPath: string,
  rawPath: unknown,
  fieldName: string,
  options: {
    requiredPrefix: string;
  },
): string => {
  const relativePath = normalizeRequiredString(rawPath, fieldName).replace(/\\/g, "/");
  if (relativePath.startsWith("/") || path.isAbsolute(relativePath)) {
    throw new ApplicationManifestParseError(`${fieldName} must be a relative path inside the application bundle.`);
  }

  const resolved = path.resolve(bundleRootPath, relativePath);
  const normalizedBundleRoot = path.resolve(bundleRootPath);
  if (resolved !== normalizedBundleRoot && !resolved.startsWith(`${normalizedBundleRoot}${path.sep}`)) {
    throw new ApplicationManifestParseError(`${fieldName} must stay inside the application bundle.`);
  }

  const normalizedRelative = path.relative(normalizedBundleRoot, resolved).replace(/\\/g, "/");
  if (!normalizedRelative || normalizedRelative.startsWith("..")) {
    throw new ApplicationManifestParseError(`${fieldName} must stay inside the application bundle.`);
  }
  if (!normalizedRelative.startsWith(options.requiredPrefix)) {
    throw new ApplicationManifestParseError(`${fieldName} must point under ${options.requiredPrefix}.`);
  }
  return normalizedRelative;
};

/**
 * The entry's agent or team must be the application's own (`source: "bundle"`): an application always uses its own
 * agent or team, so an entry without one, or naming a shared definition, is refused.
 */
const normalizeBundleExecutionResourceRef = (
  value: unknown,
  fieldName: string,
): ApplicationBundleExecutionResourceRef => {
  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
  if (!record || record.source !== "bundle") {
    throw new ApplicationManifestParseError(
      `${fieldName} must name the application's own agent or team (source "bundle").`,
    );
  }
  rejectUnknownFields(record, ["source", "kind", "localId"], fieldName);
  const kind = normalizeRequiredString(record.kind, `${fieldName}.kind`) as ApplicationExecutionResourceKind;
  if (!EXECUTION_RESOURCE_KINDS.has(kind)) {
    throw new ApplicationManifestParseError(`${fieldName}.kind must be 'AGENT' or 'AGENT_TEAM'.`);
  }
  return { source: "bundle", kind, localId: normalizeRequiredString(record.localId, `${fieldName}.localId`) };
};

const normalizeExecutionResourceSlots = (value: unknown): ApplicationExecutionResourceSlotDeclaration[] => {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new ApplicationManifestParseError("executionResourceSlots must be an array when provided.");
  }

  const seenSlotKeys = new Set<string>();
  return value.map((entry, index) => {
    const fieldName = `executionResourceSlots[${index}]`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new ApplicationManifestParseError(`${fieldName} must be an object.`);
    }
    // Only `slotKey` and `defaultExecutionResourceRef` have a meaning. Published packages are frozen and may still
    // carry older keys (`name`, `required`, `supportedLaunchConfig`, ...): they are ignored, not refused.
    const record = entry as Record<string, unknown>;
    const slotKey = normalizeRequiredString(record.slotKey, `${fieldName}.slotKey`);
    if (!SLOT_KEY_PATTERN.test(slotKey)) {
      throw new ApplicationManifestParseError(
        `${fieldName}.slotKey must match ${SLOT_KEY_PATTERN.source}.`,
      );
    }
    if (seenSlotKeys.has(slotKey)) {
      throw new ApplicationManifestParseError(`executionResourceSlots contains duplicate slotKey '${slotKey}'.`);
    }
    seenSlotKeys.add(slotKey);

    return {
      slotKey,
      defaultExecutionResourceRef: normalizeBundleExecutionResourceRef(
        record.defaultExecutionResourceRef,
        `${fieldName}.defaultExecutionResourceRef`,
      ),
    } satisfies ApplicationExecutionResourceSlotDeclaration;
  });
};

export const parseApplicationManifest = (
  bundleRootPath: string,
  manifestPath: string,
): ParsedManifest => {
  let rawContent = "";
  try {
    rawContent = fs.readFileSync(manifestPath, "utf-8");
  } catch (error) {
    throw new ApplicationManifestParseError(`Failed to read application manifest '${manifestPath}': ${String(error)}`);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawContent);
  } catch {
    throw new ApplicationManifestParseError(`Application manifest '${manifestPath}' is not valid JSON.`);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ApplicationManifestParseError("Application manifest must be a JSON object.");
  }

  const manifest = payload as ApplicationManifest & Record<string, unknown>;
  rejectLegacyField(manifest, "application manifest", "resourceSlots", "executionResourceSlots");
  rejectUnknownFields(manifest, ["manifestVersion", "id", "name", "description", "translations", "icon", "ui", "backend", "executionResourceSlots", "agentTools", "configurationFields", "requiredExtensions"], "Application manifest");
  if (!manifest.ui || typeof manifest.ui !== "object" || Array.isArray(manifest.ui)) {
    throw new ApplicationManifestParseError("ui must be an object.");
  }
  const ui = manifest.ui as Record<string, unknown>;
  rejectUnknownFields(ui, ["entryHtml", "frontendSdkContractVersion"], "ui");
  if (!manifest.backend || typeof manifest.backend !== "object" || Array.isArray(manifest.backend)) {
    throw new ApplicationManifestParseError("backend must be an object.");
  }
  const backend = manifest.backend as Record<string, unknown>;
  rejectUnknownFields(backend, ["bundleManifest"], "backend");
  const manifestVersion = normalizeRequiredString(manifest.manifestVersion, "manifestVersion");
  if (manifestVersion !== APPLICATION_MANIFEST_VERSION) {
    throw new ApplicationManifestParseError(
      `Unsupported application manifestVersion '${manifestVersion}'. Expected '${APPLICATION_MANIFEST_VERSION}'.`,
      contractVersionRefusal(manifestVersion, APPLICATION_MANIFEST_VERSION),
    );
  }

  const frontendSdkContractVersion = normalizeRequiredString(
    ui.frontendSdkContractVersion,
    "ui.frontendSdkContractVersion",
  );
  if (frontendSdkContractVersion !== APPLICATION_FRONTEND_SDK_CONTRACT_VERSION) {
    throw new ApplicationManifestParseError(
      `Unsupported ui.frontendSdkContractVersion '${frontendSdkContractVersion}'.`,
      contractVersionRefusal(frontendSdkContractVersion, APPLICATION_FRONTEND_SDK_CONTRACT_VERSION),
    );
  }

  return {
    id: normalizeRequiredString(manifest.id, "id"),
    name: normalizeRequiredString(manifest.name, "name"),
    description: normalizeOptionalString(manifest.description),
    translations: parseApplicationTranslations(manifest.translations),
    iconRelativePath:
      manifest.icon === undefined || manifest.icon === null
        ? null
        : normalizeBundleRelativePath(bundleRootPath, manifest.icon, "icon", {
            requiredPrefix: "ui/",
          }),
    entryHtmlRelativePath: normalizeBundleRelativePath(
      bundleRootPath,
      ui.entryHtml,
      "ui.entryHtml",
      { requiredPrefix: "ui/" },
    ),
    backendBundleManifestRelativePath: normalizeBundleRelativePath(
      bundleRootPath,
      backend.bundleManifest,
      "backend.bundleManifest",
      { requiredPrefix: "backend/" },
    ),
    executionResourceSlots: normalizeExecutionResourceSlots(manifest.executionResourceSlots),
    agentTools: parseApplicationAgentToolDeclarations(manifest.agentTools),
    configurationFields: parseApplicationConfigurationFields(manifest.configurationFields),
    requiredExtensions: parseApplicationRequiredExtensions(manifest.requiredExtensions),
  };
};

export const getApplicationManifestPath = (bundleRootPath: string): string =>
  path.join(bundleRootPath, APPLICATION_MANIFEST_FILE_NAME);

/** The manifest's translations when they are valid, whatever else is wrong with the application; null otherwise. */
const readableTranslationsOf = (value: unknown): ApplicationTranslations | null => {
  try {
    return parseApplicationTranslations(value);
  } catch {
    return null;
  }
};

/**
 * The texts a refused application gives itself (autobyteus-816): its `application.json`'s non-empty string `name` and
 * its valid `translations` when the file reads as JSON, whatever else it holds; null for each otherwise. It never throws.
 */
export const readApplicationManifestTexts = (
  bundleRootPath: string,
): { name: string | null; translations: ApplicationTranslations | null } => {
  let manifest: Partial<Record<string, unknown>> | null = null;
  try {
    manifest = JSON.parse(fs.readFileSync(getApplicationManifestPath(bundleRootPath), "utf-8"));
  } catch {
    // Unreadable: it has no texts.
  }
  return {
    name: normalizeOptionalString(manifest?.name),
    translations: readableTranslationsOf(manifest?.translations),
  };
};
