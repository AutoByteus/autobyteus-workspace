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
 * application listing offers. The listing's URL and key are read once, here, at startup.
 */
export const composeApplicationPackages = (input: Readonly<{
  dataDir: string;
  registry: ConstructorParameters<typeof ApplicationPackageCommandService>[0]["registry"];
  provider: ConstructorParameters<typeof ApplicationPackageCommandService>[0]["provider"];
  catalogTransition: ConstructorParameters<typeof ApplicationPackageCommandService>[0]["catalogTransition"];
  definitionChanges: ConstructorParameters<typeof ApplicationPackageCommandService>[0]["definitionChanges"];
  listingSource?: SignedListSource;
  fetch?: typeof fetch;
}>) => {
  const fetchUrl = input.fetch ?? globalThis.fetch;
  const packageCommandService = new ApplicationPackageCommandService({
    registry: input.registry,
    provider: input.provider,
    catalogTransition: input.catalogTransition,
    installer: new ApplicationPackageArchiveInstaller({ dataDir: input.dataDir, fetchUrl }),
    definitionChanges: input.definitionChanges,
  });
  const applicationListingService = new ApplicationListingService({
    list: new SignedList({
      ...(input.listingSource ?? readApplicationListingSource()),
      listField: "applications", readEntry: readApplicationListingEntry, logName: "APPLICATIONS_LISTING",
    }, fetchUrl),
    registry: input.registry,
    commands: packageCommandService,
  });
  return { packageCommandService, applicationListingService };
};
