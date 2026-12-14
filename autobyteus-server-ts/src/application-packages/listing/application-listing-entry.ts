import {
  APPLICATION_BACKEND_DEFINITION_CONTRACT_VERSION,
  APPLICATION_FRONTEND_SDK_CONTRACT_VERSION,
  APPLICATION_MANIFEST_VERSION,
} from "@autobyteus/application-sdk-contracts";
import { RELEASE_VERSION } from "../../distribution/release-version.js";

/**
 * One entry of `applications-listing.json` (design-spec C-1; promoted to `docs/modules/application_listing.md`): an
 * application and the one released package that installs it. The reader requires the fields AutoByteus uses, checks
 * their types and ignores the rest, so an entry that grew by an optional field still reads (the contract grows only
 * by optional fields).
 */
export type ApplicationListingTranslation = Readonly<{ name?: string; description?: string }>;

export type ApplicationListingEntry = Readonly<{
  /** The listing ID `<publisher id>/<application id>`; the application id equals the package's `applications/<id>/`. */
  id: string;
  name: string;
  description: string;
  /** The publisher's display name. */
  publisher: string;
  /** `x.y.z` of the released package. */
  version: string;
  /** Display hint only. The requirements decide compatibility. */
  minimumAutoByteus: string | null;
  /** A `data:image/…;base64,…` URL. */
  icon: string;
  /** Per application language, for example `zh-CN`. */
  translations: Readonly<Record<string, ApplicationListingTranslation>> | null;
  /** What the application needs from AutoByteus: key → required value. */
  requires: Readonly<Record<string, string>>;
  /** The released package file: an `https:` URL and the lowercase hex SHA-256 of its bytes. */
  packageUrl: string;
  sha256: string;
}>;

export class ApplicationListingEntryError extends Error {}

const LISTING_ID = /^([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/;
const MINIMUM_AUTOBYTEUS = /^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/;
const SHA256 = /^[0-9a-f]{64}$/;
const ICON = /^data:image\/(?:png|svg\+xml|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;
export const APPLICATION_LISTING_ICON_MAX_LENGTH = 65_536;

/** What this AutoByteus supports of each key an entry may require. Unknown keys need a newer node. */
const SUPPORTED_REQUIREMENTS: Readonly<Record<string, string>> = {
  manifestVersion: APPLICATION_MANIFEST_VERSION,
  frontendSdkContractVersion: APPLICATION_FRONTEND_SDK_CONTRACT_VERSION,
  backendDefinitionContractVersion: APPLICATION_BACKEND_DEFINITION_CONTRACT_VERSION,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown, field: string): string => {
  if (typeof value !== "string" || !value.trim()) throw new ApplicationListingEntryError(`its ${field} is missing`);
  return value;
};

const readTranslations = (value: unknown): ApplicationListingEntry["translations"] => {
  if (!isRecord(value)) return null;
  const translations: Record<string, ApplicationListingTranslation> = {};
  for (const [language, candidate] of Object.entries(value)) {
    if (!isRecord(candidate)) continue;
    const name = typeof candidate.name === "string" && candidate.name.trim() ? candidate.name : undefined;
    const description = typeof candidate.description === "string" && candidate.description.trim() ? candidate.description : undefined;
    if (name !== undefined || description !== undefined) translations[language] = { name, description };
  }
  return Object.keys(translations).length > 0 ? translations : null;
};

/** The listing ID's application part: what `applications/<id>/` must be named in the package. */
export const applicationIdOf = (listingId: string): string => LISTING_ID.exec(listingId)?.[2] ?? "";

/** Reads one listed entry; throws `ApplicationListingEntryError` naming the problem, and the list skips the entry. */
export const readApplicationListingEntry = (value: unknown): ApplicationListingEntry => {
  if (!isRecord(value)) throw new ApplicationListingEntryError("it is not an object");
  const id = text(value.id, "id");
  if (!LISTING_ID.test(id)) throw new ApplicationListingEntryError("its id is not <publisher>/<application>");
  const version = text(value.version, "version");
  if (!RELEASE_VERSION.test(version)) throw new ApplicationListingEntryError("its version is not x.y.z");
  const icon = text(value.icon, "icon");
  if (icon.length > APPLICATION_LISTING_ICON_MAX_LENGTH || !ICON.test(icon)) throw new ApplicationListingEntryError("its icon is not a small base64 image data URL");
  if (!isRecord(value.requires) || Object.values(value.requires).some((required) => typeof required !== "string")) {
    throw new ApplicationListingEntryError("its requires is missing or not a map of text");
  }
  const packageUrl = text(value.packageUrl, "packageUrl");
  if (!packageUrl.startsWith("https://")) throw new ApplicationListingEntryError("its packageUrl is not an https URL");
  const sha256 = text(value.sha256, "sha256");
  if (!SHA256.test(sha256)) throw new ApplicationListingEntryError("its sha256 is not 64 lowercase hex characters");
  return {
    id,
    name: text(value.name, "name"),
    description: text(value.description, "description"),
    publisher: text(value.publisher, "publisher"),
    version,
    minimumAutoByteus: typeof value.minimumAutoByteus === "string" && MINIMUM_AUTOBYTEUS.test(value.minimumAutoByteus)
      ? value.minimumAutoByteus : null,
    icon,
    translations: readTranslations(value.translations),
    requires: value.requires as Record<string, string>,
    packageUrl,
    sha256,
  };
};

export type ListingRunnability = "RUNNABLE" | "NEEDS_NEWER_AUTOBYTEUS" | "MADE_FOR_OLDER_AUTOBYTEUS";

/** Exact matches run. An unknown requirement or a newer contract takes priority over an older one. */
export const runnabilityHere = (entry: ApplicationListingEntry): ListingRunnability => {
  let older = false;
  for (const [key, required] of Object.entries(entry.requires)) {
    if (!Object.hasOwn(SUPPORTED_REQUIREMENTS, key)) return "NEEDS_NEWER_AUTOBYTEUS";
    const supported = SUPPORTED_REQUIREMENTS[key];
    if (required === supported) continue;
    if (/^\d+$/.test(required) && /^\d+$/.test(supported) && Number(required) < Number(supported)) {
      older = true;
    } else {
      return "NEEDS_NEWER_AUTOBYTEUS";
    }
  }
  return older ? "MADE_FOR_OLDER_AUTOBYTEUS" : "RUNNABLE";
};

export const isRunnableHere = (entry: ApplicationListingEntry): boolean => runnabilityHere(entry) === "RUNNABLE";
