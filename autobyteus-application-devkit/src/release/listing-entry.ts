import fs from 'node:fs/promises';
import path from 'node:path';
import { parseApplicationTranslations, type ApplicationTranslations } from '@autobyteus/application-sdk-contracts';

/** The listing reader's icon limit (`application_listing.md`, C-1). */
const MAX_ICON_LENGTH = 65_536;
const ICON_MIME_TYPES: Readonly<Record<string, string>> = {
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

/** A listing entry (C-1) with only the frozen fields `release` can fill; publisher and URL are placeholders. */
export type ReleaseListingEntry = {
  id: string;
  name: string;
  description: string;
  publisher: string;
  version: string;
  icon?: string;
  translations?: ApplicationTranslations;
  requires: Record<string, string>;
  packageUrl: string;
  sha256: string;
};

type JsonObject = Record<string, unknown>;

const readJsonObject = async (filePath: string): Promise<JsonObject> => {
  const value = JSON.parse(await fs.readFile(filePath, 'utf8')) as unknown;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${filePath} must contain a JSON object.`);
  return value as JsonObject;
};

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '');

const readIcon = async (applicationRoot: string, iconPath: unknown): Promise<{ icon?: string; note?: string }> => {
  const requirement = 'The listing requires an icon (a png, svg, webp or jpeg of at most 65,536 characters as a data URL): add one to the entry before you submit it.';
  if (typeof iconPath !== 'string' || !iconPath) return { note: `application.json names no icon. ${requirement}` };
  const mimeType = ICON_MIME_TYPES[path.extname(iconPath).toLowerCase()];
  if (!mimeType) return { note: `The icon ${iconPath} is not a png, svg, webp or jpeg. ${requirement}` };
  const icon = `data:${mimeType};base64,${(await fs.readFile(path.join(applicationRoot, iconPath))).toString('base64')}`;
  if (icon.length > MAX_ICON_LENGTH) {
    return { note: `The icon ${iconPath} is ${icon.length} characters as a data URL. ${requirement}` };
  }
  return { icon };
};

/**
 * The listing entry for a package file, read from the packed package (what AutoByteus will read): name, description,
 * translations and icon from the packed `application.json`, `requires` from its manifest version, its frontend SDK
 * contract and the backend bundle's definition contract. Notes say what the publisher must still fill in.
 */
export const buildListingEntry = async (input: {
  packageRoot: string;
  version: string;
  fileName: string;
  sha256: string;
}): Promise<{ entry: ReleaseListingEntry; notes: string[] }> => {
  const applicationsRoot = path.join(input.packageRoot, 'applications');
  const [applicationId] = (await fs.readdir(applicationsRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  if (!applicationId) throw new Error(`No application folder in ${applicationsRoot}.`);
  const applicationRoot = path.join(applicationsRoot, applicationId);
  const manifest = await readJsonObject(path.join(applicationRoot, 'application.json'));
  const backendBundle = await readJsonObject(path.join(applicationRoot, 'backend', 'bundle.json'));
  const ui = (manifest.ui ?? {}) as JsonObject;
  const sdkCompatibility = (backendBundle.sdkCompatibility ?? {}) as JsonObject;
  const translations = parseApplicationTranslations(manifest.translations);
  const { icon, note } = await readIcon(applicationRoot, manifest.icon);
  return {
    entry: {
      id: `<publisher>/${applicationId}`,
      name: textOf(manifest.name),
      description: textOf(manifest.description),
      publisher: '<publisher>',
      version: input.version,
      ...(icon ? { icon } : {}),
      ...(translations ? { translations } : {}),
      requires: {
        manifestVersion: textOf(manifest.manifestVersion),
        frontendSdkContractVersion: textOf(ui.frontendSdkContractVersion),
        backendDefinitionContractVersion: textOf(sdkCompatibility.backendDefinitionContractVersion),
      },
      packageUrl: `https://<where you upload ${input.fileName}>`,
      sha256: input.sha256,
    },
    notes: note ? [note] : [],
  };
};
