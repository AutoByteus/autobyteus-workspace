import { SignedList } from "../distribution/signed-list.js";
import type { SignedListSource } from "../distribution/signed-list-source.js";
import { ApplicationPackageArchiveInstaller } from "../application-packages/installers/application-package-archive-installer.js";
import { readApplicationListingEntry } from "../application-packages/listing/application-listing-entry.js";
import { ApplicationListingService } from "../application-packages/listing/application-listing-service.js";
import { readApplicationListingSource } from "../application-packages/listing/application-listing-source.js";
import { ApplicationPackageCommandService } from "../application-packages/services/application-package-command-service.js";

/**
 * The application packages' lifecycle owners (design-spec Ownership Map): the command service, which stages, commits
 * and rolls back every install, update, reload and removal, and the listing service, which decides what the signed
 * application listing offers. As for the Extensions, the signed list's address and key and the fetch are inputs;
 * `composeNodeApplicationPackages` supplies the running node's.
 */
export const composeApplicationPackages = (input: Readonly<{
  dataDir: string;
  registry: ConstructorParameters<typeof ApplicationPackageCommandService>[0]["registry"];
  provider: ConstructorParameters<typeof ApplicationPackageCommandService>[0]["provider"];
  /** The application runtime's catalog transition, and its link trust, which a removal forgets (autobyteus-749). */
  hostManagement: Pick<ConstructorParameters<typeof ApplicationPackageCommandService>[0], "catalogTransition" | "linkTrust">;
  definitionChanges: ConstructorParameters<typeof ApplicationPackageCommandService>[0]["definitionChanges"];
  listingSource: SignedListSource;
  fetch: typeof fetch;
}>) => {
  const packageCommandService = new ApplicationPackageCommandService({
    registry: input.registry,
    provider: input.provider,
    catalogTransition: input.hostManagement.catalogTransition,
    installer: new ApplicationPackageArchiveInstaller({ dataDir: input.dataDir, fetchUrl: input.fetch }),
    definitionChanges: input.definitionChanges,
    linkTrust: input.hostManagement.linkTrust,
  });
  const applicationListingService = new ApplicationListingService({
    list: new SignedList({
      url: input.listingSource.url, publicKeyPem: input.listingSource.publicKeyPem,
      listField: "applications", readEntry: readApplicationListingEntry, logName: "APPLICATIONS_LISTING",
    }, input.fetch),
    registry: input.registry,
    commands: packageCommandService,
  });
  return { packageCommandService, applicationListingService };
};

/** The running node's application packages: the published listing's address and key (or the developer's override, read once here) and the global fetch. */
export const composeNodeApplicationPackages = (
  input: Omit<Parameters<typeof composeApplicationPackages>[0], "listingSource" | "fetch">,
) => composeApplicationPackages({ ...input, listingSource: readApplicationListingSource(), fetch: globalThis.fetch });
