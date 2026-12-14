import { compareReleaseVersions } from "../../distribution/release-version.js";
import type { SignedList, SignedListStatus } from "../../distribution/signed-list.js";
import { ApplicationPackageError } from "../application-package-error.js";
import type { ApplicationPackageCommandService } from "../services/application-package-command-service.js";
import type { ApplicationPackageRegistryService } from "../services/application-package-registry-service.js";
import type { ListingPackageRecord } from "../types.js";
import { buildListingApplicationPackageId } from "../utils/application-package-root-summary.js";
import { runnabilityHere, type ApplicationListingEntry } from "./application-listing-entry.js";

/** One listed application of the Applications page: a listed entry, or an installed listing application the verified listing does not hold. */
export type ApplicationListingItem = Readonly<{
  listingId: string;
  name: string;
  /** Null for an installed application the verified listing does not hold (the record keeps only its name and version). */
  description: string | null;
  publisher: string | null;
  /** The listing's version; null when the verified listing does not hold the application. */
  version: string | null;
  icon: string | null;
  translations: ApplicationListingEntry["translations"];
  needsNewerAutoByteus: boolean;
  madeForOlderAutoByteus: boolean;
  minimumAutoByteus: string | null;
  installedPackageId: string | null;
  installedVersion: string | null;
  updateAvailable: boolean;
  busy: boolean;
}>;

export type ApplicationListingView = Readonly<{
  status: SignedListStatus;
  items: readonly ApplicationListingItem[];
}>;

/** Only a newer release may update; only the installed release may repair in place. */
const versionAction = (entry: ApplicationListingEntry, record: ListingPackageRecord) => {
  const change = compareReleaseVersions(entry.version, record.version);
  return change > 0 ? "update" : change === 0 ? "reinstall" : null;
};

const noLongerListed = (record: ListingPackageRecord) =>
  new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", `${record.name} ${record.version} is no longer listed.`, record.name);

const NOT_VERIFIED_REASON: Record<Exclude<SignedListStatus, "verified">, string> = {
  unreachable: "The application listing cannot be reached. Check the internet connection and try again.",
  unverified: "The application listing could not be verified, so nothing is installed from it.",
};

/**
 * The application listing's policy: what the owner sees, and the listing questions before an install, update or reinstall (a
 * verified listing, a runnable entry and the version rule above). The command service is the final authority on
 * installed and busy state, under its lock; it decides how a package is staged, checked and
 * committed. This service reads records and `isBusy` to build the view, and never touches folders, the catalog
 * transition or install state.
 */
export class ApplicationListingService {
  constructor(private readonly dependencies: Readonly<{
    list: Pick<SignedList<ApplicationListingEntry>, "fetch" | "current">;
    registry: Pick<ApplicationPackageRegistryService, "listListingPackageRecords">;
    commands: Pick<ApplicationPackageCommandService, "installListedPackage" | "updateListedPackage" | "isBusy">;
  }>) {}

  /** The listing and the applications installed from it; `refresh` fetches the listing first (at most 10 s), else the copy in memory. */
  async view(refresh: boolean): Promise<ApplicationListingView> {
    const list = refresh ? await this.dependencies.list.fetch() : this.dependencies.list.current();
    const records = new Map((await this.dependencies.registry.listListingPackageRecords()).map((record) => [record.listingId, record]));
    // Only a listing that verified now offers entries; otherwise the installed applications are all there is.
    const entries = list.status === "verified" ? list.entries : [];
    const items: ApplicationListingItem[] = entries.map((entry) => this.itemOfEntry(entry, records.get(entry.id) ?? null));
    const listed = new Set(entries.map((entry) => entry.id));
    for (const record of [...records.values()].filter((installed) => !listed.has(installed.listingId)).sort((a, b) => a.name.localeCompare(b.name))) {
      items.push(this.itemOfRecord(record));
    }
    return { status: list.status, items };
  }

  async install(listingId: string): Promise<ApplicationListingView> {
    const entry = await this.requireRunnableEntry(listingId, "install");
    await this.dependencies.commands.installListedPackage(entry);
    return this.view(false);
  }

  /**
   * Update asks one listing question of its own: the listed version must be higher than the installed one. Whether the
   * application is installed at all, and whether it is busy, is the command service's decision, under its lock.
   */
  async update(listingId: string): Promise<ApplicationListingView> {
    const entry = await this.requireRunnableEntry(listingId, "update");
    const record = await this.recordOf(listingId);
    if (record && versionAction(entry, record) !== "update") {
      throw new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", `${entry.name} ${record.version} is already up to date.`, entry.name);
    }
    await this.dependencies.commands.updateListedPackage(entry);
    return this.view(false);
  }

  /** Repair in place. Removing even a damaged package would erase its secrets. */
  async reinstall(listingId: string): Promise<ApplicationListingView> {
    const entry = await this.requireRunnableEntry(listingId, "reinstall");
    const record = await this.recordOf(listingId);
    if (!record) {
      throw new ApplicationPackageError("APPLICATION_NOT_INSTALLED", `${entry.name} is not installed.`, entry.name);
    }
    const action = versionAction(entry, record);
    if (action === "update") {
      throw new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", `${entry.name} ${entry.version} is available. Use Update.`, entry.name);
    }
    if (action !== "reinstall") throw noLongerListed(record);
    await this.dependencies.commands.updateListedPackage(entry);
    return this.view(false);
  }

  private async recordOf(listingId: string): Promise<ListingPackageRecord | undefined> {
    return (await this.dependencies.registry.listListingPackageRecords()).find((record) => record.listingId === listingId);
  }

  /** Every write requires a fresh verified listing and a runnable entry. */
  private async requireRunnableEntry(listingId: string, action: "install" | "update" | "reinstall"): Promise<ApplicationListingEntry> {
    const list = await this.dependencies.list.fetch();
    if (list.status !== "verified") {
      throw new ApplicationPackageError("APPLICATION_LISTING_NOT_VERIFIED", NOT_VERIFIED_REASON[list.status]);
    }
    const entry = list.entries.find((candidate) => candidate.id === listingId);
    if (!entry) {
      if (action === "reinstall") {
        const record = await this.recordOf(listingId);
        if (record) throw noLongerListed(record);
      }
      throw new ApplicationPackageError("APPLICATION_NOT_LISTED", `'${listingId}' is not in the application listing.`);
    }
    const status = runnabilityHere(entry);
    if (status === "MADE_FOR_OLDER_AUTOBYTEUS") {
      throw new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", `${entry.name} ${entry.version} was made for an older AutoByteus.`, entry.name);
    }
    if (status === "NEEDS_NEWER_AUTOBYTEUS") {
      throw new ApplicationPackageError("APPLICATION_NEEDS_NEWER_AUTOBYTEUS", `${entry.name} needs a newer AutoByteus.`, entry.name);
    }
    return entry;
  }

  private itemOfEntry(entry: ApplicationListingEntry, record: ListingPackageRecord | null): ApplicationListingItem {
    const status = runnabilityHere(entry);
    return {
      listingId: entry.id,
      name: entry.name,
      description: entry.description,
      publisher: entry.publisher,
      version: entry.version,
      icon: entry.icon,
      translations: entry.translations,
      needsNewerAutoByteus: status === "NEEDS_NEWER_AUTOBYTEUS",
      madeForOlderAutoByteus: status === "MADE_FOR_OLDER_AUTOBYTEUS",
      minimumAutoByteus: status === "NEEDS_NEWER_AUTOBYTEUS" ? entry.minimumAutoByteus : null,
      installedPackageId: record?.packageId ?? null,
      installedVersion: record?.version ?? null,
      updateAvailable: status === "RUNNABLE" && record !== null && versionAction(entry, record) === "update",
      busy: this.dependencies.commands.isBusy(buildListingApplicationPackageId(entry.id)),
    };
  }

  private itemOfRecord(record: ListingPackageRecord): ApplicationListingItem {
    return {
      listingId: record.listingId,
      name: record.name,
      description: null,
      publisher: null,
      version: null,
      icon: null,
      translations: null,
      needsNewerAutoByteus: false,
      madeForOlderAutoByteus: false,
      minimumAutoByteus: null,
      installedPackageId: record.packageId,
      installedVersion: record.version,
      updateAvailable: false,
      busy: this.dependencies.commands.isBusy(record.packageId),
    };
  }
}
